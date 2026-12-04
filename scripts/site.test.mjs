import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readdir, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const url = process.env.BLADE_TEST_URL ?? 'http://127.0.0.1:4173'
const channel = process.env.BLADE_BROWSER ?? (process.platform === 'win32' ? 'chrome' : undefined)
let browser

before(async () => {
  browser = await chromium.launch({ channel })
  await mkdir('test-results', { recursive: true })
})
after(() => browser?.close())

async function newPage(options) {
  const page = await browser.newPage(options)
  await page.route('https://maps.google.com/**', (route) => route.fulfill({ body: '<title>Ribeirão Preto, SP</title>', contentType: 'text/html' }))
  return page
}

async function readScene(page, scene, progress) {
  await page.evaluate((value) => {
    const frame = document.querySelector('.hero-frame')
    const pin = document.querySelector('.pin-spacer')
    const y = pin.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: y + (pin.offsetHeight - frame.offsetHeight) * value, behavior: 'instant' })
  }, progress)
  await page.waitForFunction((name) => Number(getComputedStyle(document.querySelector(name)).opacity) > 0.84, scene)
}

test('O Hero percorre as cenas, sincroniza a navegação e restaura a rolagem', async () => {
  const page = await newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  const broken = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', (response) => { if (response.status() >= 400) broken.push(response.url()) })
  try {
    await page.addInitScript(() => {
      const sample = () => {
        const opacity = document.querySelector('.hero-copy--initial .eyebrow')?.style.opacity
        if (opacity && Number(opacity) < .995) window.bladeIntroObserved = true
      }
      const observer = new MutationObserver(sample)
      observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] })
      const timer = setInterval(sample, 20)
      setTimeout(() => { clearInterval(timer); observer.disconnect() }, 5000)
    })
    await page.goto(url, { waitUntil: 'commit' })
    const eyebrow = page.locator('.hero-copy--initial .eyebrow')
    const header = page.locator('.site-header')
    await page.waitForFunction(() => window.bladeIntroObserved === true)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--initial .eyebrow')).opacity) === 1)
    assert.equal(await eyebrow.isVisible(), true)
    assert.equal(await header.isVisible(), true)
    await page.reload({ waitUntil: 'commit' })
    await page.waitForFunction(() => window.bladeIntroObserved === true)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--initial .eyebrow')).opacity) === 1)
    await page.locator('.hero-machine-img').evaluate((img) => img.decode())
    const floating = await page.locator('.hero-machine-img').evaluate((img) => getComputedStyle(img).transform)
    await page.waitForFunction((prior) => getComputedStyle(document.querySelector('.hero-machine-img')).transform !== prior, floating)
    await page.screenshot({ path: 'test-results/desktop-open.png' })
    for (const [scene, progress] of [['machine-front', 0.24], ['machine-side', 0.34], ['machine-close', 0.46], ['blade-macro', 0.59], ['haircut', 0.74]]) {
      await readScene(page, `.hero-shot--${scene}`, progress)
      assert.match(await page.locator(`.hero-shot--${scene} img`).evaluate((i) => i.currentSrc), /desktop\.webp$/)
      assert.equal(await header.isVisible(), false)
      await page.screenshot({ path: `test-results/desktop-${scene}.png` })
    }
    await readScene(page, '.hero-shot--result', 0.9)
    assert.match(await page.locator('.hero-shot--result img').evaluate((i) => i.currentSrc), /desktop\.webp$/)
    await page.waitForFunction(() => {
      const headerOpacity = Number(getComputedStyle(document.querySelector('.site-header')).opacity)
      const phraseOpacity = Number(getComputedStyle(document.querySelector('.hero-copy--final')).opacity)
      return phraseOpacity > 0.5 && phraseOpacity < 0.8 && Math.abs(headerOpacity - phraseOpacity) < 0.01
    })
    await readScene(page, '.hero-shot--result', 0.97)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--final')).opacity) > 0.95)
    assert.equal(await header.isVisible(), true)
    await page.screenshot({ path: 'test-results/desktop-result.png' })
    const beforeReload = await page.evaluate(() => scrollY)
    await page.reload()
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--final')).opacity) > 0.84)
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - beforeReload) <= 3)
    await readScene(page, '.hero-shot--blade-macro', 0.59)
    assert.equal(await header.isVisible(), false)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => window.scrollY === 0 && Number(getComputedStyle(document.querySelector('.hero-copy--initial')).opacity) === 1)
    assert.equal(await header.isVisible(), true)
    await page.setViewportSize({ width: 768, height: 1024 })
    await readScene(page, '.hero-shot--result', 0.97)
    assert.equal(await page.locator('.pin-spacer').count(), 1)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForFunction(() => document.querySelector('.hero-shot--result img').currentSrc.endsWith('mobile.webp'))
    await readScene(page, '.hero-shot--result', 0.97)
    assert.equal(await page.locator('.pin-spacer').count(), 1)
    await page.evaluate(() => window.scrollBy({ top: 1100, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('#sobre').getBoundingClientRect().top < window.innerHeight * .9)
    await page.locator('.process-track').evaluate((track) => window.scrollTo({ top: scrollY + track.getBoundingClientRect().bottom - innerHeight * .29, behavior: 'instant' }))
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.process-fill')).getPropertyValue('--process-progress')) > .95)
    assert.equal(await page.locator('.process-item[data-active="true"]').count(), 4)
    assert.deepEqual(errors, [])
    assert.deepEqual(broken, [])
  } finally { await page.close() }
})

for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932]]) {
  test(`Hero e navegação móvel em ${width}×${height}`, async () => {
    const page = await newPage({ viewport: { width, height }, isMobile: true, hasTouch: true })
    const heroRequests = new Set()
    page.on('request', (request) => { if (request.url().includes('/images/hero/')) heroRequests.add(request.url()) })
    try {
      await page.goto(url)
      await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--initial .eyebrow')).opacity) === 1)
      await page.waitForFunction(() => document.querySelectorAll('.hero-shot img')[5].complete)
      assert.equal([...heroRequests].filter((request) => request.includes('/mobile/')).length, 6)
      assert.equal([...heroRequests].filter((request) => request.includes('/desktop/')).length, 0)
      assert.equal(await page.locator('.header-actions a').isVisible(), true)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.equal(await page.locator('.hero-line').evaluateAll((lines) => lines.every((line) => line.getBoundingClientRect().right <= window.innerWidth)), true)
      if (width === 390 || width === 320) await page.screenshot({ path: `test-results/mobile-${width}-open.png` })
      await readScene(page, '.hero-shot--blade-macro', 0.59)
      assert.equal(await page.locator('.site-header').isVisible(), false)
      await readScene(page, '.hero-shot--result', 0.98)
      await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.hero-copy--final')).opacity) > .94)
      assert.equal(await page.locator('.hero-copy--final').isVisible(), true)
      if (width === 390) await page.screenshot({ path: 'test-results/mobile-390-result.png' })
      await page.getByRole('button', { name: 'Abrir menu' }).click()
      await page.getByRole('navigation', { name: 'Navegação móvel' }).getByRole('link', { name: 'Serviços' }).click()
      assert.equal(await page.getByRole('button', { name: 'Abrir menu' }).getAttribute('aria-expanded'), 'false')
      await page.waitForURL('**/#servicos')
      await page.getByRole('link', { name: 'Agendar', exact: true }).first().click()
      await page.waitForURL('**/#agendamento')
    } finally { await page.close() }
  })
}

for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) {
  test(`Agendamento em ${width}×${height}, validações e conflito após recarregar`, async () => {
    const page = await newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    try {
      await page.clock.setFixedTime(new Date('2026-12-04T17:07:00Z'))
      await page.goto(`${url}/#agendamento`)
      const main = page.locator('.booking-main')
      const summary = page.locator('.booking-aside')
      const next = main.getByRole('button', { name: 'Continuar' })
      const options = main.getByRole('group', { name: 'Serviços' }).getByRole('button')
      assert.equal(await options.count(), 6)
      assert.equal(await next.isDisabled(), true)
      await page.getByRole('link', { name: 'Agendar com Lucas', exact: true }).click()
      await summary.getByText('Lucas', { exact: true }).waitFor()
      for (const [index, price] of [50, 35, 55, 75, 45, 25].entries()) {
        await options.nth(index).click()
        assert.match(await summary.innerText(), new RegExp(`R\\$\\s*${price},00`))
      }
      await page.getByRole('link', { name: 'Agendar Corte + barba', exact: true }).click()
      await main.getByRole('heading', { name: 'Escolha seu profissional' }).waitFor()
      assert.match(await summary.innerText(), /Corte \+ barba/)
      const professionals = main.getByRole('group', { name: 'Profissionais' }).getByRole('button')
      assert.equal(await professionals.count(), 4)
      assert.equal(await professionals.nth(1).getAttribute('aria-pressed'), 'true')
      for (let index = 0; index < 4; index++) {
        await professionals.nth(index).click()
        assert.equal(await professionals.nth(index).getAttribute('aria-pressed'), 'true')
      }
      await next.click()
      assert.equal(await main.getByRole('button', { name: '3 de dezembro de 2026', exact: true }).isDisabled(), true)
      assert.equal(await main.getByRole('button', { name: '6 de dezembro de 2026', exact: true }).isDisabled(), true)
      await main.getByRole('button', { name: '4 de dezembro de 2026', exact: true }).click()
      assert.equal(await main.getByRole('button', { name: '14:00', exact: true }).isDisabled(), true)
      await main.getByRole('button', { name: '5 de dezembro de 2026', exact: true }).click()
      assert.equal(await main.getByRole('button', { name: '16:00', exact: true }).isEnabled(), true)
      assert.equal(await main.getByRole('button', { name: '16:15', exact: true }).count(), 0)
      await main.getByRole('button', { name: '09:00', exact: true }).click()
      await next.click()
      await next.click()
      assert.equal(await main.getByRole('alert').count(), 2)
      await main.getByLabel('Nome completo').fill('Pessoa Teste')
      await main.getByLabel('Telefone ou WhatsApp').fill('16987654321')
      assert.equal(await main.getByLabel('Telefone ou WhatsApp').inputValue(), '(16) 98765-4321')
      await main.getByLabel('Observações').fill('Observação descartável')
      await next.click()
      assert.match(await main.innerText(), /Pessoa Teste/)
      assert.match(await main.innerText(), /Observação descartável/)
      await main.getByRole('button', { name: 'Voltar', exact: true }).click()
      assert.equal(await main.getByLabel('Nome completo').inputValue(), 'Pessoa Teste')
      await next.click()
      await main.getByRole('button', { name: 'Confirmar simulação' }).click()
      await main.getByRole('heading', { name: 'Simulação concluída.' }).waitFor()
      assert.match(await main.innerText(), /BL-[A-F0-9]{8}/)
      assert.match(await main.innerText(), /Nenhuma reserva real/)
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('blade-demo-occupancy-v1')))
      assert.deepEqual(stored, [{ day: '2026-12-05', start: 540, duration: 60, barber: 'rafael' }])
      await main.getByRole('button', { name: 'Nova simulação' }).click()
      assert.equal(await next.isDisabled(), true)
      await page.reload()
      await page.getByRole('link', { name: 'Agendar Corte + barba', exact: true }).click()
      await main.getByRole('button', { name: /Rafael/ }).click()
      await next.click()
      await main.getByRole('button', { name: '5 de dezembro de 2026', exact: true }).click()
      assert.equal(await main.getByRole('button', { name: '09:00', exact: true }).isDisabled(), true)
      assert.equal(await main.getByRole('button', { name: '09:45', exact: true }).isDisabled(), true)
      assert.equal(await main.getByRole('button', { name: '11:15', exact: true }).isEnabled(), true)
      await page.screenshot({ path: `test-results/agenda-${width}.png` })
      await page.goto(`${url}/privacidade/`)
      await page.getByRole('button', { name: 'Limpar simulações deste navegador' }).click()
      assert.equal(await page.evaluate(() => localStorage.getItem('blade-demo-occupancy-v1')), null)
    } finally { await page.close() }
  })
}

test('Galeria, accordion, mapa automático, política, links e 38 WebPs', async () => {
  const page = await newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  try {
    const [mapRequest] = await Promise.all([
      page.waitForRequest('https://maps.google.com/**', { timeout: 5000 }),
      page.goto(url),
    ])
    assert.match(new URL(mapRequest.url()).searchParams.get('q'), /Ribeirão Preto, SP/)
    const location = page.locator('#localizacao')
    assert.equal(await location.locator('iframe').isVisible(), true)
    assert.equal(await location.getByRole('button').count(), 0)
    assert.equal(await page.locator('.pin-spacer').count(), 0)
    assert.equal(await page.locator('.site-header').isVisible(), true)
    const open = page.getByRole('button', { name: 'Ampliar Textured crop' })
    await open.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Próxima foto' }).click()
    assert.match(await dialog.innerText(), /Skin fade/)
    await page.keyboard.press('ArrowLeft')
    assert.match(await dialog.innerText(), /Textured crop/)
    await page.keyboard.press('Escape')
    assert.equal(await dialog.isVisible(), false)
    assert.equal(await open.evaluate((el) => el === document.activeElement), true)
    await page.getByText('Posso escolher meu barbeiro?', { exact: true }).click()
    assert.equal(await page.locator('details[open]').count(), 1)
    await page.getByText('Quanto tempo dura um atendimento?', { exact: true }).click()
    assert.equal(await page.locator('details[open]').count(), 1)
    assert.equal(await page.evaluate(() => Array.from(document.querySelectorAll('a[href^="#"]')).every((a) => document.getElementById(a.hash.slice(1)))), true)
    assert.equal(await page.locator('.whatsapp').evaluateAll((icons) => icons.every((icon) => getComputedStyle(icon).color === 'rgb(37, 211, 102)')), true)
    const assets = (await readdir('public/images', { recursive: true })).filter((file) => file.endsWith('.webp'))
    assert.equal(assets.length, 38)
    const { channels } = await sharp('public/images/hero/elements/hero-machine-transparent.webp').stats()
    assert.equal(channels[3].min, 0)
    assert.equal(channels[3].max, 255)
    const responses = await Promise.all(assets.map((file) => page.request.get(`${url}/images/${file.replaceAll('\\', '/')}`)))
    assert.ok(responses.every((response) => response.ok() && response.headers()['content-type'].includes('image/webp')))
    await page.getByRole('link', { name: 'Política de Privacidade e cookies' }).click()
    await page.getByRole('heading', { name: 'Política de Privacidade', exact: true }).waitFor()
    assert.equal((await page.reload()).ok(), true)
    for (const [rel, path, size] of [['icon', '/favicon.png', 32], ['apple-touch-icon', '/apple-touch-icon.png', 180]]) {
      assert.equal(await page.locator(`link[rel="${rel}"]`).getAttribute('href'), path)
      const response = await page.request.get(`${url}${path}`)
      assert.ok(response.ok())
      const { format, width, height } = await sharp(await response.body()).metadata()
      assert.deepEqual({ format, width, height }, { format: 'png', width: size, height: size })
    }
  } finally { await page.close() }
})
