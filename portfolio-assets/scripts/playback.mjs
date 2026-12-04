import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { config, output } from './config.mjs'
import { writeJson } from './capture-engine.mjs'

const work = join(output, '.work', 'playback')
await mkdir(work, { recursive: true })
const files = {
  desktop: `videos/${config.project}-desktop.mp4`,
  mobile: `videos/${config.project}-mobile.mp4`,
  loop: `animations/${config.project}-showcase-animated.mp4`,
  alpha: `animations/${config.project}-showcase-animated-transparent.webm`,
}
const selected = process.argv.slice(2)
const sample = Number(process.env.PORTFOLIO_PLAYBACK_SAMPLE || 0)
const browser = await chromium.launch({ channel: config.browser, args: ['--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 820 } })
  for (const id of selected.length ? selected : Object.keys(files)) {
    const path = files[id]
    if (!path) throw new Error(`Vídeo desconhecido: ${id}`)
    const html = join(work, id + '.html')
    await writeFile(html, `<!doctype html><meta charset="utf-8"><title>Validação BLADE</title>
      <style>body { margin: 0; background: #222831; } video { display:block; width:100vw; height:100vh; object-fit:contain; }</style>
      <video src="../../${path}" preload="auto" playsinline muted></video>`)
    await page.goto(pathToFileURL(html).href)
    console.log(`${id}: iniciando ${sample ? `amostra ${sample} s` : 'reprodução integral'} no Chrome`)
    const result = await page.evaluate(async ({ rate, sample }) => {
      const video = document.querySelector('video')
      const events = []
      for (const name of ['waiting', 'stalled', 'ended', 'error']) {
        video.addEventListener(name, () => events.push({ type: name, seconds: video.currentTime }))
      }
      const finished = new Promise((resolve, reject) => {
        video.addEventListener('ended', resolve, { once: true })
        video.addEventListener('error', () => reject(new Error(video.error?.message || 'Falha de reprodução')), { once: true })
        if (sample) {
          video.addEventListener('timeupdate', () => {
            if (video.currentTime >= sample) { video.pause(); resolve() }
          })
        }
        setTimeout(() => reject(new Error('Tempo de reprodução excedido.')), 210000)
      })
      video.playbackRate = rate
      await video.play()
      await finished
      const quality = video.getVideoPlaybackQuality()
      return { duration: video.duration, lastTime: video.currentTime, width: video.videoWidth, height: video.videoHeight,
        rate, ended: video.ended, totalVideoFrames: quality.totalVideoFrames, droppedVideoFrames: quality.droppedVideoFrames, events }
    }, { rate: Number(process.env.PORTFOLIO_PLAYBACK_RATE || 2.5), sample })
    await writeJson(join(work, id + (sample ? '-sample' : '') + '.json'), { path, browser: browser.version(), ...result })
    console.log(`${id}: reprodução chegou a ${result.lastTime.toFixed(2)} s`)
  }
} finally {
  await browser.close()
}
