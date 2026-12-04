import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { config, output } from './config.mjs'
import { startTool } from './media.mjs'

export async function writeJson(path, value) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path + '.partial', JSON.stringify(value, null, 2) + '\n')
  await rename(path + '.partial', path)
}

export async function openCapture(device, mode) {
  const { width, height, stillScale, videoScale, mobile } = config.devices[device]
  const movie = mode === 'video' || mode === 'pilot'
  const still = mode === 'stills'
  const scale = movie ? videoScale : (still ? stillScale : 1)
  const browser = await chromium.launch({
    channel: config.browser,
    args: ['--disable-background-networking', '--force-color-profile=srgb'],
  })
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: scale, isMobile: mobile, hasTouch: mobile,
    locale: config.locale, timezoneId: config.timezone, reducedMotion: 'no-preference',
    ignoreHTTPSErrors: process.env.PORTFOLIO_MAP_IGNORE_TLS === '1',
  })
  // Allow the application and the actual Maps iframe. Cancel external actions before transmission.
  const origin = new URL(config.url).origin
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    const maps = /(^|\.)(google\.com|gstatic\.com|googleapis\.com|googleusercontent\.com)$/.test(url.hostname)
    return url.origin === origin || (maps && !route.request().isNavigationRequest()) ||
      (maps && url.pathname.startsWith('/maps') && route.request().frame().parentFrame())
      ? route.continue() : route.abort()
  })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const cdp = await context.newCDPSession(page)
  if (scale > 1) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: scale })
    if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  }
  const errors = [], maps = [], scenes = [], checks = [], chapters = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => {
    const error = request.failure()?.errorText
    if (request.url().startsWith(origin) && error !== 'net::ERR_ABORTED') errors.push(`${error}: ${request.url()}`)
    if (request.url().includes('google.com/maps?')) maps.push(error)
  })
  const start = +new Date(config.epoch)
  await page.clock.install({ time: start })
  await page.clock.pauseAt(start + 1000)
  const aux = join(output, '.work')
  const onlyStills = new Set((process.env.PORTFOLIO_STILLS || '').split(',').filter(Boolean))
  const refreshChapters = new Set((process.env.PORTFOLIO_CHAPTERS || '').split(',').filter(Boolean))
  let encoder, target, frames = 0, ticks = 0, virtualMs = 0, verified = false
  let activeChapter, retained

  async function advance(ms) {
    const delta = Math.max(0, Math.round(ms))
    virtualMs += delta
    await page.clock.runFor(delta)
    await page.evaluate(now => {
      const timing = globalThis.portfolioAnimations ??= new WeakMap()
      for (const animation of document.getAnimations()) {
        if (animation.playState === 'finished' || animation.playState === 'idle') continue
        const end = animation.effect?.getComputedTiming().endTime
        if (end === undefined) continue
        if (!timing.has(animation)) {
          timing.set(animation, now)
          animation.pause()
        }
        const elapsed = now - timing.get(animation)
        if (elapsed >= end) animation.finish()
        else animation.currentTime = elapsed
      }
    }, virtualMs)
  }

  async function navigate(url, waitFor) {
    await page.goto(new URL(url, config.url).href, { waitUntil: 'domcontentloaded' })
    await page.locator(waitFor).waitFor({ state: 'attached' })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(image => {
        // Warm the same responsive assets, including lazy photos, without altering the page.
        const preload = new Image()
        preload.src = image.currentSrc || image.src
        return preload.decode()
      }))
    })
  }

  async function shot(format) {
    let clip
    if (scale > 1) {
      const { visualViewport } = await cdp.send('Page.getLayoutMetrics')
      clip = { x: visualViewport.pageX, y: visualViewport.pageY, width, height, scale: visualViewport.scale }
    }
    const { data } = await cdp.send('Page.captureScreenshot', {
      format, clip, ...(format === 'jpeg' && { quality: 94, optimizeForSpeed: true }),
      fromSurface: true, captureBeyondViewport: false,
    })
    const result = Buffer.from(data, 'base64')
    if (!verified || format === 'png') {
      const info = await sharp(result).metadata()
      if (info.width !== width * scale || info.height !== height * scale) {
        throw new Error(`${device}: ${info.width}×${info.height}; esperado ${width * scale}×${height * scale}`)
      }
      verified = true
    }
    return result
  }

  async function tick() {
    const ms = Math.round(++ticks * 1000 / config.fps) - Math.round((ticks - 1) * 1000 / config.fps)
    await advance(ms)
    if (encoder) {
      await encoder.write(await shot('jpeg'))
      frames++
      if (frames % (config.fps * 10) === 0) console.log(`${device} ${activeChapter.id}: ${frames} quadros`)
    }
  }

  async function hold(seconds) {
    const count = Math.max(1, Math.round(seconds * config.pace * config.fps))
    if (!encoder) { await advance(1000 * count / config.fps); return }
    for (let i = 0; i < count; i++) await tick()
  }

  async function scroll(top, seconds) {
    const before = await page.evaluate(() => scrollY)
    const distance = top - before
    if (Math.abs(distance) < 3) return
    const move = y => page.evaluate(value => {
      window.scrollTo({ top: value, behavior: 'instant' })
      // Deliver scroll before the next virtual requestAnimationFrame.
      document.dispatchEvent(new Event('scroll'))
    }, y)
    if (!encoder) { await move(top); await advance(950); return }
    const duration = seconds ?? Math.max(.45, Math.abs(distance) / config.scrollSpeed + .18)
    const count = Math.max(1, Math.round(duration * config.fps * config.pace))
    for (let i = 1; i <= count; i++) {
      await move(before + distance * (1 - Math.cos(Math.PI * i / count)) / 2)
      await tick()
    }
  }

  async function reveal(locator, offset = mobile ? 91 : 116, seconds) {
    await locator.waitFor({ state: 'attached' })
    const top = await locator.evaluate((element, offset) => element.getBoundingClientRect().top + scrollY - offset, offset)
    await scroll(Math.max(0, top), seconds)
  }

  async function click(locator, { anchors = false } = {}) {
    const box = await locator.boundingBox()
    if (!box || box.y < (await page.evaluate(() => document.querySelector('.site-header')?.offsetHeight || 0)) + 3 ||
      box.y + box.height > height - 8) {
      if (!await locator.evaluate(node => !!node.closest('.site-header, dialog'))) {
        await reveal(locator, Math.floor(height * .39))
      }
    }
    if (anchors) {
      // Render the link's original destination with the capture clock's scroll curve.
      const href = await locator.getAttribute('href')
      if (href?.startsWith('#')) {
        const before = await page.evaluate(() => scrollY)
        const hideNativeScroll = await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' })
        try {
          await (mobile ? locator.tap({ force: true }) : locator.click({ force: true }))
        } finally { await hideNativeScroll.evaluate(node => node.remove()) }
        const end = await page.locator(href).evaluate(node => Math.min(
          document.documentElement.scrollHeight - innerHeight,
          node.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(node).scrollMarginTop),
        ))
        // Keep nearby anchors in the shot. Distant destinations are deliberate chapter cuts.
        if (encoder && Math.abs(end - before) < height * 3) {
          await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), before)
          await scroll(end, Math.min(2.1, Math.max(.62, Math.abs(end - before) / config.scrollSpeed)))
        } else {
          await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), end)
        }
        await advance(45)
        return
      }
    }
    await (mobile ? locator.tap({ force: true }) : locator.click({ force: true }))
    await advance(17)
  }

  async function type(locator, value, chunkSize = 2) {
    await click(locator)
    if (!encoder) { await locator.fill(value); return }
    for (let index = 0; index < value.length; index += chunkSize) {
      await page.keyboard.insertText(value.slice(index, index + chunkSize))
      await hold(.1)
    }
  }

  async function check(name, value) {
    checks.push({ name, value })
    if (!value) throw new Error(`${device}: verificação falhou — ${name}`)
  }

  async function visiblePalette(locator) {
    const box = await locator.boundingBox()
    if (!box) return 0
    const left = Math.max(0, Math.ceil((box.x + box.width * .25) * scale))
    const top = Math.max(0, Math.ceil((box.y + box.height * .26) * scale))
    const right = Math.min(width * scale, Math.floor((box.x + box.width * .75) * scale))
    const bottom = Math.min(height * scale, Math.floor((box.y + box.height * .75) * scale))
    if (bottom - top < 8 || right - left < 8) return 0
    const { channels } = await sharp(await shot('jpeg')).extract({ left, top, width: right - left, height: bottom - top })
      .resize(104, 65, { fit: 'fill' }).png().toBuffer().then(image => sharp(image).stats())
    return Math.max(...channels.map(channel => channel.stdev))
  }

  async function scene(id, title, seconds = 1.45) {
    if (!encoder) await advance(360)
    const file = still ? `screenshots/${device}/${config.project}-${device}-${id}.png` : null
    if (file && (!onlyStills.size || onlyStills.has(id))) {
      await advance(360)
      if (mobile) await wait(300)
      const path = join(output, file)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, await shot('png'))
    }
    const layout = await page.evaluate(() => ({ scroll: Math.round(scrollY), viewport: [innerWidth, innerHeight, devicePixelRatio] }))
    scenes.push({ id, title, file, url: new URL(page.url()).pathname + new URL(page.url()).hash,
      chapter: activeChapter?.id, frame: encoder ? frames : null, ...layout })
    await hold(seconds)
  }

  async function finishChapter() {
    if (encoder) {
      await encoder.finish()
      encoder = null
      await rename(target + '.partial', target)
    }
    if (retained) {
      activeChapter.frames = retained.frames
      scenes.splice(scenes.findIndex(scene => scene.chapter === activeChapter.id),
        scenes.filter(scene => scene.chapter === activeChapter.id).length, ...retained.scenes)
      return
    }
    if (activeChapter) activeChapter.frames = frames
    if (activeChapter && movie) {
      await writeJson(join(aux, `${mode}-${device}-${activeChapter.id}.json`), {
        ...activeChapter, width: width * scale, height: height * scale, fps: config.fps, pace: config.pace,
        scenes: scenes.filter(scene => scene.chapter === activeChapter.id),
      })
    }
  }

  async function chapter(id, title) {
    await finishChapter()
    frames = 0
    retained = undefined
    activeChapter = { id, title, frames: 0 }
    chapters.push(activeChapter)
    console.log(`${device} ${mode} — ${title}`)
    if (!movie) return
    target = join(aux, 'segments', `${mode}-${device}-${id}.mp4`)
    await mkdir(dirname(target), { recursive: true })
    if (process.env.PORTFOLIO_RESUME === '1' && !refreshChapters.has(id)) {
      try {
        const [prior, segment] = await Promise.all([
          readFile(join(aux, `${mode}-${device}-${id}.json`), 'utf8').then(JSON.parse),
          stat(target),
        ])
        const compatible = prior.width === undefined ||
          (prior.width === width * scale && prior.height === height * scale && prior.fps === config.fps && prior.pace === config.pace)
        if (segment.size > 1024 && prior.frames > 0 && compatible) {
          retained = prior
          activeChapter.file = target
          console.log(`Retomada de ${id}: ${prior.frames} quadros existentes`)
          return
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
    }
    encoder = startTool('ffmpeg', [
      '-y', '-nostdin', '-hide_banner', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(config.fps), '-c:v', 'mjpeg', '-i', 'pipe:0', '-an',
      '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-threads', '4',
      '-preset', 'veryfast', '-crf', String(config.crf), '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
      '-movflags', '+faststart', '-f', 'mp4', target + '.partial',
    ], { pipe: true })
    activeChapter.file = target
  }

  async function finish() {
    await finishChapter()
    const result = { browser: browser.version(), device, mode, width: width * scale, height: height * scale,
      fps: config.fps, scenes, chapters, checks, errors, maps }
    await writeJson(join(aux, `${mode}-${device}.json`), result)
    if (errors.length) throw new Error(errors.join('\n'))
    return result
  }

  return { page, cdp, mobile, mode, width, height, epoch: config.epoch, navigate, advance, hold, scroll,
    reveal, click, type, check, visiblePalette, scene, chapter, finish,
    close: async () => { encoder?.cancel(); await browser.close() } }
}
