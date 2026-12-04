import assert from 'node:assert/strict'
import { readFile, readdir, stat, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { config, output } from './config.mjs'
import { runTool } from './media.mjs'
import { writeJson } from './capture-engine.mjs'

const work = join(output, '.work')
const load = path => readFile(join(output, path), 'utf8').then(JSON.parse)
const mode = process.argv[2] || 'all'
const paths = {
  desktop: `videos/${config.project}-desktop.mp4`,
  mobile: `videos/${config.project}-mobile.mp4`,
  loop: `animations/${config.project}-showcase-animated.mp4`,
  alpha: `animations/${config.project}-showcase-animated-transparent.webm`,
}
sharp.concurrency(2)

async function inspectVideo(id, path, expected) {
  const filename = join(output, path)
  const { stdout } = await runTool('ffprobe', ['-v', 'error', '-show_format', '-show_streams',
    '-count_frames', '-of', 'json', filename], { quiet: true })
  const { format, streams } = JSON.parse(stdout)
  assert.equal(streams.length, 1, path)
  const stream = streams[0]
  const { width, height, codec_name: codec, pix_fmt: pixelFormat, r_frame_rate: fps } = stream
  const frames = Number(stream.nb_read_frames)
  assert.deepEqual([width, height, frames], expected, path)
  assert.equal(fps, `${config.fps}/1`, path)
  assert.equal(codec, id === 'alpha' ? 'vp9' : 'h264', path)
  assert.equal(stream.codec_type, 'video', path)
  if (id === 'alpha') assert.equal(stream.tags?.alpha_mode ?? stream.tags?.ALPHA_MODE, '1', path)
  else assert.equal(pixelFormat, 'yuv420p', path)
  const { stdout: timestamps } = await runTool('ffprobe', ['-v', 'error',
    '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', filename], { quiet: true })
  const pts = JSON.parse(timestamps).frames.map(frame => Number(frame.best_effort_timestamp_time))
  let timingError = 0
  for (const [index, time] of pts.entries()) timingError = Math.max(timingError, Math.abs(time - index / config.fps))
  if (timingError > .001) throw new Error(`Cadência irregular em ${path}: ${timingError}s`)
  const { stderr } = await runTool('ffmpeg', ['-hide_banner', '-loglevel', 'info', '-xerror',
    '-i', filename, '-vf', 'blackdetect=d=0.1:pix_th=0.055:pic_th=0.995', '-an', '-f', 'null', '-'], { quiet: true })
  const black = stderr.split('\n').filter(line => line.includes('black_start:'))
  assert.equal(black.length, 0, `Frame de tela preta: ${black.join(' ')}`)
  return { path, codec, pixelFormat, width, height, fps, frames, duration: Number(format.duration),
    bytes: Number(format.size), timingError, audio: false, black, fullyDecoded: true, alpha: id === 'alpha' }
}

async function inspectImages() {
  const devices = {}
  for (const id of ['desktop', 'mobile']) {
    const capture = await load(`.work/stills-${id}.json`)
    for (const scene of capture.scenes) {
      const filename = join(output, scene.file)
      const info = await sharp(filename).metadata()
      assert.deepEqual([info.width, info.height, info.format], [capture.width, capture.height, 'png'], scene.file)
      scene.bytes = (await stat(filename)).size
    }
    devices[id] = capture
  }
  const templates = await load('templates/showcase-layout.json')
  const mockups = []
  for (const [folder, device, size] of [
    ['combined', 'showcase', templates.viewport],
    ['desktop-only', 'monitor', templates.desktop.origin],
    ['mobile-only', 'smartphone', templates.mobile.origin],
  ]) {
    const files = await readdir(join(output, 'mockups', folder))
    for (const item of templates.captures) {
      const name = `${config.project}-${device}-${item.id}.png`
      assert.ok(files.includes(name), name)
      const path = `mockups/${folder}/${name}`
      const filename = join(output, path)
      const info = await sharp(filename).metadata()
      assert.deepEqual([info.width, info.height, info.hasAlpha], [size.width, size.height, true], path)
      const { channels } = await sharp(filename).stats()
      assert.deepEqual([channels[3].min, channels[3].max], [0, 255], path)
      mockups.push({ id: item.id, path, width: info.width, height: info.height, alpha: true, bytes: (await stat(filename)).size })
    }
  }
  return { devices, mockups, layout: templates }
}

async function inspectLoopPixels() {
  const layout = await load('templates/showcase-layout.json')
  const { width, height } = layout.viewport
  const transition = Math.round(layout.animation.transitionSeconds * config.fps)
  const expectedMask = new Uint8Array(width * height)
  for (const box of Object.values(layout.screens)) {
    for (let row = box.top; row < box.top + box.height; row++) {
      expectedMask.fill(1, row * width + box.left, row * width + box.left + box.width)
    }
  }
  const frames = []
  for (const [index, id] of layout.animation.states.entries()) {
    const first = join(output, 'mockups/combined', `${config.project}-showcase-${id}.png`)
    const mid = join(work, 'showcase', `transition-${index}-${Math.ceil(transition / 2)}.png`)
    const [before, during] = await Promise.all([sharp(first).ensureAlpha().raw().toBuffer(), sharp(mid).ensureAlpha().raw().toBuffer()])
    let inside = 0
    for (let px = 0; px < width * height; px++) {
      const offset = px * 4
      const changed = before[offset] !== during[offset] || before[offset + 1] !== during[offset + 1]
        || before[offset + 2] !== during[offset + 2] || before[offset + 3] !== during[offset + 3]
      if (changed) {
        assert.ok(expectedMask[px] === 1 && before[offset + 3] === during[offset + 3], `Alteração fora das telas: ${id}`)
        inside++
      }
    }
    assert.ok(inside > 250, `Transição sem alteração visível: ${id}`)
    frames.push({ id, changedPixels: inside, changedOutsideScreens: 0 })
  }
  const first = join(output, 'mockups/combined', `${config.project}-showcase-${layout.animation.states[0]}.png`)
  const last = join(work, 'showcase', `transition-${layout.animation.states.length - 1}-${transition}.png`)
  assert.ok((await sharp(first).raw().toBuffer()).equals(await sharp(last).raw().toBuffer()), 'O ciclo não fecha na imagem inicial')
  const alphaPath = join(work, 'review', 'alpha-plane.png')
  await mkdir(join(work, 'review'), { recursive: true })
  await runTool('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-c:v', 'libvpx-vp9',
    '-i', join(output, paths.alpha), '-vf', 'alphaextract', '-frames:v', '1', alphaPath])
  const alpha = await sharp(alphaPath).greyscale().raw().toBuffer()
  const center = layout.screens.monitor
  assert.ok(alpha[0] <= 1, 'O fundo WebM deveria ser transparente')
  assert.ok(alpha[(center.top + 30) * width + center.left + 30] >= 254, 'A tela do monitor deveria ser opaca')
  return { frames, loopCloses: true, webm: { backgroundAlpha: alpha[0], screenAlpha: alpha[(center.top + 30) * width + center.left + 30] } }
}

if (mode === 'all' || mode === 'images') {
  await writeJson(join(work, 'validation-images.json'), await inspectImages())
  console.log('PNG, dimensões e transparência verificados')
}
if (mode === 'all' || ['desktop', 'mobile'].includes(mode)) {
  for (const id of mode === 'all' ? ['desktop', 'mobile'] : [mode]) {
    const capture = await load(`.work/video-${id}.json`)
    const media = await inspectVideo(id, paths[id], [capture.width, capture.height, capture.chapters.reduce((sum, chapter) => sum + chapter.frames, 0)])
    await writeJson(join(work, `validation-video-${id}.json`), media)
    console.log(`${id}: ${media.frames} quadros decodificados`)
  }
}
if (mode === 'all' || mode === 'loop') {
  const layout = await load('templates/showcase-layout.json')
  const { width, height } = layout.viewport
  const frames = layout.animation.states.length * (Math.round(layout.animation.holdSeconds * config.fps) +
    Math.round(layout.animation.transitionSeconds * config.fps))
  const clips = []
  for (const id of ['loop', 'alpha']) clips.push(await inspectVideo(id, paths[id], [width, height, frames]))
  await writeJson(join(work, 'validation-loop.json'), { clips, pixels: await inspectLoopPixels() })
  console.log('Loop MP4 e WebM integralmente decodificados; molduras fixas e canal alfa verificados')
}
