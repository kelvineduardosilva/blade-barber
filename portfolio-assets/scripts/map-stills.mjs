import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { config, output } from './config.mjs'
import { writeJson } from './capture-engine.mjs'

// Retake the existing desktop views if the embedded map tiles lag behind virtual time.
const device = 'desktop'
const { width, height, stillScale } = config.devices[device]
const manifest = join(output, '.work', 'stills-desktop.json')
const result = JSON.parse(await readFile(manifest, 'utf8'))
const browser = await chromium.launch({ channel: config.browser, args: ['--force-color-profile=srgb'] })
try {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: stillScale, locale: config.locale, timezoneId: config.timezone,
    reducedMotion: 'no-preference',
  })
  const page = await context.newPage()
  await page.goto(new URL('#localizacao', config.url).href, { waitUntil: 'domcontentloaded' })
  const section = page.locator('#localizacao .shell')
  const iframe = page.locator('iframe.map')
  await section.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const title = await section.evaluate(el => el.getBoundingClientRect().top + scrollY - 116)
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), title)
  const map = iframe.contentFrame()
  await map.getByText('Abrir no Maps', { exact: true }).first().waitFor({ timeout: 15000 })
  for (const id of ['48-location', '49-footer', '52-closing']) {
    const scene = result.scenes.find(scene => scene.id === id)
    if (id !== '48-location') await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
    let palette = 0
    for (let attempt = 0; attempt < 22 && palette < 4; attempt++) {
      // The map center changes from a flat placeholder to varied cartography.
      const box = await iframe.boundingBox()
      const clip = { x: box.x + box.width * .28, y: Math.max(70, box.y + box.height * .32),
        width: box.width * .38, height: box.height * .3 }
      const sample = await page.screenshot({ clip, scale: 'css' })
      const value = await sharp(sample).stats()
      palette = Math.max(...value.channels.map(channel => channel.stdev))
      if (palette < 4) await new Promise(resolve => setTimeout(resolve, 400))
    }
    assert.ok(palette >= 4, 'O iframe não desenhou os blocos do mapa; os PNGs existentes foram preservados')
    const png = await page.screenshot()
    const metadata = await sharp(png).metadata()
    assert.deepEqual([metadata.width, metadata.height], [width * stillScale, height * stillScale])
    await writeFile(join(output, scene.file), png)
    scene.scroll = Math.round(await page.evaluate(() => scrollY))
    if (id === '48-location') scene.title = 'Ribeirão Preto e Google Maps'
    console.log(`${id}: mapa desenhado no viewport desktop`)
  }
  await writeJson(manifest, result)
} finally {
  await browser.close()
}
