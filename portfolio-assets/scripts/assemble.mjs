import { join } from 'node:path'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { config, output } from './config.mjs'
import { runTool } from './media.mjs'

export async function assemble(result) {
  const mode = result.mode
  const device = result.device
  const out = join(output, mode === 'video' ? 'videos' : '.work')
  const concat = join(output, '.work', `${mode}-${device}.ffconcat`)
  const target = join(out, `${config.project}-${device}${mode === 'pilot' ? '-pilot' : ''}.mp4`)
  await mkdir(out, { recursive: true })
  const rows = result.chapters.flatMap(chapter => [
    `file '${chapter.file.replaceAll('\\', '/').replaceAll("'", "'\\''")}'`,
    `duration ${(chapter.frames / result.fps).toFixed(9)}`,
  ])
  await writeFile(concat, ['ffconcat version 1.0', ...rows].join('\n') + '\n')
  await runTool('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0',
    '-i', concat, '-map', '0:v:0', '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', target + '.partial'])
  await rename(target + '.partial', target)
}

const device = process.argv[2]
if (/assemble\.mjs$/.test(process.argv[1] || '') && device) {
  await assemble(JSON.parse(await readFile(join(output, '.work', `video-${device}.json`), 'utf8')))
}
