import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { config, output } from './config.mjs'
import { startTool } from './media.mjs'
import { writeJson } from './capture-engine.mjs'

sharp.concurrency(2)
const { project, fps, crf } = config
const templates = join(output, 'templates')
const work = join(output, '.work', 'showcase')
const viewport = { width: 2160, height: 1120 }
const screens = {
  monitor: { left: 80, top: 90, width: 1536, height: 864, radius: 7 },
  smartphone: { left: 1678, top: 157, width: 390, height: 844, radius: 26 },
}
const animation = { holdSeconds: Number(process.env.PORTFOLIO_HOLD || 3), transitionSeconds: Number(process.env.PORTFOLIO_FADE || .6) }
const loopStates = [
  '01-hero', '02-hero-transition', '08-hero-result', '10-about', '12-services', '17-gallery-lightbox',
  '19-professionals', '23-booking', '24-service-selection', '27-professional-selection', '28-calendar',
  '32-time-selection', '34-identification', '35-booking-review', '37-booking-confirmation',
  '40-details', '42-spaces', '47-booking-banner', '48-location', '49-footer',
]
const blank = (size = viewport) => ({ create: { ...size, channels: 4, background: '#00000000' } })
const maskSvg = box => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}">
  <rect width="${box.width}" height="${box.height}" rx="${box.radius}" fill="white"/>
</svg>`)
const mockupName = (kind, id) => `${project}-${kind}-${id}.png`
const combinedPath = id => join(output, 'mockups', 'combined', mockupName('showcase', id))
const raw = { ...viewport, channels: 4 }
const refresh = new Set((process.env.PORTFOLIO_SHOWCASE_STILLS || '').split(',').filter(Boolean))

async function screenImage(file, screen, mask) {
  const source = await sharp(file).metadata()
  if (source.width * screen.height !== source.height * screen.width) throw new Error(`Proporção incompatível: ${file}`)
  const resized = await sharp(file).resize(screen.width, screen.height).ensureAlpha().toBuffer()
  return sharp(resized).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()
}

async function deviceLayer(kind, screen) {
  const file = join(templates, `${kind}-frame.png`)
  const info = await sharp(file).metadata()
  if (info.width !== viewport.width || info.height !== viewport.height || !info.hasAlpha) {
    throw new Error(`Moldura incompatível: ${file}`)
  }
  const original = await readFile(file)
  const trim = await sharp(original).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true })
  const margin = 8
  const left = Math.max(0, -trim.info.trimOffsetLeft - margin)
  const top = Math.max(0, -trim.info.trimOffsetTop - margin)
  const crop = {
    left, top,
    width: Math.min(viewport.width - left, trim.info.width + 2 * margin),
    height: Math.min(viewport.height - top, trim.info.height + 2 * margin),
  }
  // Store empty device and mask at the native size of their independent layers.
  await sharp(original).extract(crop).png().toFile(join(templates, `${kind}-frame-individual.png`))
  const mask = await sharp(maskSvg(screen)).png().toBuffer()
  await writeFile(join(templates, `${kind}-screen-mask.png`), mask)
  return { original, crop, mask, ...screen }
}

async function compose() {
  const sources = await Promise.all(['desktop', 'mobile'].map(async device =>
    JSON.parse(await readFile(join(output, '.work', `stills-${device}.json`), 'utf8')).scenes))
  const mobile = new Map(sources[1].map(scene => [scene.id, scene]))
  const pairs = sources[0].filter(scene => mobile.has(scene.id)).map(scene => ({
    id: scene.id, title: scene.title, desktop: scene.file, mobile: mobile.get(scene.id).file,
  }))
  const layers = []
  for (const [kind, screen] of Object.entries(screens)) layers.push(await deviceLayer(kind, screen))
  const [monitor, smartphone] = layers
  const frame = await sharp(blank()).composite(layers.map(layer => ({ input: layer.original }))).png().toBuffer()
  await Promise.all(['combined', 'desktop-only', 'mobile-only'].map(folder => mkdir(join(output, 'mockups', folder), { recursive: true })))
  for (const pair of pairs) {
    if (refresh.size && !refresh.has(pair.id)) continue
    const overlays = []
    for (const [folder, kind, layer, source] of [
      ['desktop-only', 'monitor', monitor, pair.desktop], ['mobile-only', 'smartphone', smartphone, pair.mobile],
    ]) {
      const { crop, mask, left, top, original } = layer
      const screen = { input: await screenImage(join(output, source), layer, mask), left, top }
      overlays.push(screen)
      const composed = await sharp(original).composite([screen]).png({ compressionLevel: 5 }).toBuffer()
      await sharp(composed).extract(crop).png().toFile(join(output, 'mockups', folder, mockupName(kind, pair.id)))
    }
    const combined = combinedPath(pair.id)
    await sharp(frame).composite(overlays).png({ compressionLevel: 5 }).toFile(combined + '.partial.png')
    await rename(combined + '.partial.png', combined)
  }
  for (const id of loopStates) if (!pairs.some(pair => pair.id === id)) throw new Error(`Captura pareada ausente: ${id}`)
  await writeJson(join(templates, 'showcase-layout.json'), {
    viewport, screens, animation: { ...animation, fps, states: loopStates },
    desktop: { origin: monitor.crop, screenLeft: monitor.left - monitor.crop.left, screenTop: monitor.top - monitor.crop.top },
    mobile: { origin: smartphone.crop, screenLeft: smartphone.left - smartphone.crop.left, screenTop: smartphone.top - smartphone.crop.top },
    captures: pairs,
  })
  const count = refresh.size ? pairs.filter(pair => refresh.has(pair.id)).length : pairs.length
  console.log(`${count} composições e ${count * 2} dispositivos independentes em PNG`)
}

async function makeTransitions() {
  const framesPerFade = Math.round(animation.transitionSeconds * fps)
  await mkdir(work, { recursive: true })
  const inputs = loopStates.map(combinedPath)
  const readPixels = filename => sharp(filename).ensureAlpha().raw().toBuffer()
  let from = await readPixels(inputs[0])
  for (const [index, file] of inputs.entries()) {
    const next = (index + 1) % inputs.length
    const to = await readPixels(inputs[next])
    if (refresh.size && !refresh.has(loopStates[index]) && !refresh.has(loopStates[next])) {
      from = to
      continue
    }
    const blend = Buffer.from(from)
    for (let frame = 1; frame <= framesPerFade; frame++) {
      const name = join(work, `transition-${index}-${frame}.png`)
      const t = (1 - Math.cos(Math.PI * frame / framesPerFade)) / 2
      for (const box of Object.values(screens)) {
        for (let row = box.top; row < box.top + box.height; row++) {
          const start = (row * viewport.width + box.left) * 4
          const end = start + box.width * 4
          for (let i = start; i < end; i++) blend[i] = Math.round(from[i] + (to[i] - from[i]) * t)
        }
      }
      await sharp(blend, { raw }).png({ compressionLevel: 1 }).toFile(name + '.partial.png')
      await rename(name + '.partial.png', name)
    }
    console.log(`Fade ${index + 1}/${inputs.length}`)
    from = to
  }
  return { framesPerFade, frames: inputs.length * (Math.round(animation.holdSeconds * fps) + framesPerFade) }
}

async function encodeLoop(variants) {
  let sequence
  const sequencePath = join(work, 'sequence.json')
  if (process.env.PORTFOLIO_RESUME === '1') {
    try {
      sequence = JSON.parse(await readFile(sequencePath, 'utf8'))
      if (!sequence.framesPerFade) sequence = undefined
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      sequence = undefined
    }
  }
  if (!sequence) {
    sequence = await makeTransitions()
    await writeJson(sequencePath, sequence)
  }
  const dir = join(output, 'animations')
  await mkdir(dir, { recursive: true })
  const input = ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps),
    '-c:v', 'png', '-i', 'pipe:0']
  const common = ['-an', '-frames:v', String(sequence.frames), '-threads', '4']
  const framesPerHold = Math.round(animation.holdSeconds * fps)
  async function encode(args) {
    const encoder = startTool('ffmpeg', [...input, ...args], { pipe: true })
    try {
      for (const [index, id] of loopStates.entries()) {
        const holdImage = await readFile(combinedPath(id))
        for (let frame = 0; frame < framesPerHold; frame++) await encoder.write(holdImage)
        for (let frame = 1; frame <= sequence.framesPerFade; frame++) {
          await encoder.write(await readFile(join(work, `transition-${index}-${frame}.png`)))
        }
      }
      await encoder.finish()
    } catch (error) {
      encoder.cancel()
      throw error
    }
  }
  if (variants.includes('mp4')) {
    await encode(['-f', 'lavfi', '-i', `color=c=0x1b1614:s=${viewport.width}x${viewport.height}:r=${fps}`,
      ...common, '-filter_complex_threads', '2', '-filter_complex',
      `[0:v]fps=${fps},format=rgba[ui];[1:v][ui]overlay=shortest=1,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-movflags', '+faststart',
      join(dir, `${project}-showcase-animated.mp4`)])
  }
  if (variants.includes('webm')) {
    await encode([...common, '-filter_threads', '2', '-vf', `fps=${fps},format=yuva420p`,
      '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '7', '-auto-alt-ref', '0', '-row-mt', '1',
      '-lag-in-frames', '0', '-b:v', '0', '-crf', '20',
      join(dir, `${project}-showcase-animated-transparent.webm`)])
  }
  console.log(`Loop com ${sequence.frames} quadros e ${sequence.frames / fps} segundos`)
}

const task = process.argv[2] || 'all'
if (!['all', 'stills', 'animation', 'mp4', 'webm', 'refresh'].includes(task)) throw new Error('Modo inválido')
if (['all', 'stills', 'refresh'].includes(task)) await compose()
if (task === 'refresh') await makeTransitions()
else if (task !== 'stills') await encodeLoop(['mp4', 'webm'].includes(task) ? [task] : ['mp4', 'webm'])
