import { mkdir, readFile, readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import sharp from 'sharp'
import { config, output } from './config.mjs'
import { runTool } from './media.mjs'

const review = join(output, '.work', 'review')
await mkdir(review, { recursive: true })
sharp.concurrency(1)
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

async function sheets(prefix, items, { width, height, columns, rows }) {
  const count = columns * rows
  for (let start = 0; start < items.length; start += count) {
    const overlays = []
    const batch = items.slice(start, start + count)
    for (const [i, file] of batch.entries()) {
      const left = (i % columns) * (width + 8) + 4
      const top = Math.floor(i / columns) * (height + 23) + 4
      const input = await sharp(file).flatten({ background: '#292421' })
        .resize({ width, height, fit: 'contain', background: '#201c1a' }).png().toBuffer()
      overlays.push({ input, left, top })
      const label = basename(file).replace(/^blade-(desktop|mobile|showcase)-/, '').replace(/\.[^.]+$/, '')
      overlays.push({ left, top: top + height, input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"
        width="${width}" height="18"><text x="3" y="13" font-size="12" font-family="Arial" fill="#eee">${escape(label)}</text></svg>`) })
    }
    await sharp({ create: { width: columns * (width + 8), height: Math.ceil(batch.length / columns) * (height + 23),
      channels: 3, background: '#171412' } }).composite(overlays).jpeg({ quality: 87 })
      .toFile(join(review, `${prefix}-${String(start / count + 1).padStart(2, '0')}.jpg`))
  }
}

const desktop = { width: 284, height: 160, columns: 5, rows: 4 }
const mobile = { width: 162, height: 351, columns: 8, rows: 3 }
const mock = { width: 280, height: 145, columns: 5, rows: 4 }
const mode = process.argv[2] ?? 'all'
if (mode === 'all' || mode === 'images') {
  for (const [device, sizes] of [['desktop', desktop], ['mobile', mobile]]) {
    const { scenes } = JSON.parse(await readFile(join(output, '.work', `stills-${device}.json`), 'utf8'))
    await sheets(device, scenes.map(scene => join(output, scene.file)), sizes)
  }
}
if (mode === 'all' || mode === 'mockups') {
  const folder = join(output, 'mockups', 'combined')
  const files = (await readdir(folder)).filter(file => file.endsWith('.png')).sort()
  await sheets('mockups', files.map(file => join(folder, file)), mock)
}
if (mode === 'all' || mode === 'movies' || ['desktop', 'mobile', 'loop'].includes(mode)) {
  for (const [id, relative, sizes] of [
    ['desktop', `videos/${config.project}-desktop.mp4`, desktop],
    ['mobile', `videos/${config.project}-mobile.mp4`, mobile],
    ['loop', `animations/${config.project}-showcase-animated.mp4`, mock],
  ]) {
    if (['desktop', 'mobile', 'loop'].includes(mode) && id !== mode) continue
    const folder = join(review, id + '-timeline')
    await mkdir(folder, { recursive: true })
    await runTool('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', join(output, relative),
      '-vf', `fps=1,scale=${sizes.width}:-2`, '-q:v', '3', join(folder, 'amostra-%03d.jpg')])
    const frames = (await readdir(folder)).filter(file => file.endsWith('.jpg')).sort()
    await sheets(id + '-timeline', frames.map(file => join(folder, file)), sizes)
  }
}
