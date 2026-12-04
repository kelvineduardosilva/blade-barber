import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

const date = '5 de dezembro de 2026'
const client = { name: 'Cliente Demonstração', phone: '1120000000', notes: 'Prefiro manter o comprimento no topo.' }

export async function bladeJourney(capture) {
  const { page, cdp, mobile, mode, height, navigate, advance, hold, scroll, reveal, click, type, check,
    visiblePalette, scene, chapter } = capture
  const still = mode === 'stills'
  const survey = mode === 'survey'
  const locator = selector => page.locator(selector)
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
  const link = (name, scope = page) => scope.getByRole('link', { name, exact: true })
  const main = locator('.booking-main')
  const next = () => click(button('Continuar', main))
  const booking = () => reveal(locator('.booking'), mobile ? 80 : 131)
  const section = async (target, id, title, seconds = 1.8) => {
    await reveal(locator(target))
    await scene(id, title, seconds)
  }
  const state = async (id, title, seconds = 2) => {
    await booking()
    await scene(id, title, seconds)
  }
  const selected = async (control, title) => check(title, await control.getAttribute('aria-pressed') === 'true')
  const navigateSection = async name => {
    if (mobile) {
      await click(button('Abrir menu'))
      await hold(.32)
    }
    const navigation = page.getByRole('navigation', { name: mobile ? 'Navegação móvel' : 'Navegação principal', exact: true })
    await click(link(name, navigation), { anchors: true })
  }
  const maps = () => locator('iframe.map')
  const waitForMap = async () => {
    const map = maps()
    const frame = map.contentFrame()
    const loaded = await frame.getByText('Abrir no Maps', { exact: true }).first()
      .waitFor({ timeout: 4200 }).then(() => true, () => false)
    if (loaded && still) {
      // The embedded app schedules drawing in its own browser frame.
      await page.clock.resume()
      try {
        for (let attempt = 0; attempt < 16; attempt++) {
          if (await visiblePalette(map) > 4) return true
          await wait(420)
        }
      } finally {
        await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100))
      }
      return false
    }
    return loaded
  }
  const stableHold = seconds => hold(survey ? Math.min(seconds, .45) : seconds)
  const opening = () => page.evaluate(() => ({
    reveal: Number(getComputedStyle(document.querySelector('.hero-copy--initial .eyebrow')).opacity),
    drift: getComputedStyle(document.querySelector('.hero-machine-img')).transform,
    chapter: document.querySelector('.hero-chapter').textContent,
    final: Number(getComputedStyle(document.querySelector('.hero-copy--final')).opacity),
    layers: [...document.querySelectorAll('.hero-shot')].map(shot => Number(getComputedStyle(shot).opacity)),
  }))

  await chapter('01-cinema', 'Entrada e sequência cinematográfica')
  await navigate('/', '.hero-frame')
  const fonts = await page.evaluate(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family))
  await check('Fontes Inter e Barlow Condensed carregadas', fonts.some(font => /Inter/.test(font)) && fonts.some(font => /Barlow/.test(font)))
  await check('Viewport sem overflow horizontal', await page.evaluate(() => innerWidth === document.documentElement.scrollWidth))
  await check('Fotos responsivas e movimento ativo', await page.evaluate(mobile =>
    matchMedia('(prefers-reduced-motion: no-preference)').matches &&
    [...document.querySelectorAll('.hero-shot img')].every(image => image.naturalWidth && image.currentSrc.includes(mobile ? '-mobile.webp' : '-desktop.webp')), mobile))
  const start = await opening()
  await hold(1.25)
  if (!start.reveal && (await opening()).reveal < .95) await hold(.18)
  const completed = await opening()
  await check('Entrada do texto de abertura', start.reveal < .98 && completed.reveal > .98)
  await scene('01-hero', 'Hero após a entrada', 3)
  const drift = await opening()
  await check('Movimento de flutuação do Hero', drift.drift !== completed.drift)

  const pin = await locator('.hero-frame').evaluate(frame => frame.parentElement.offsetHeight - frame.offsetHeight)
  const stops = [
    [.205, '02-hero-transition', 'Transição da máquina para a fotografia', 2.4, .3],
    [.285, '03-hero-front', 'Máquina em vista frontal', .95, .35],
    [.367, '04-hero-side', 'Vista lateral', .8, .38],
    [.475, '05-hero-close', 'Detalhe da máquina', .95, .36],
    [.625, '06-hero-blade', 'Macro da lâmina', 1.4, .5],
    [.76, '07-hero-haircut', 'Execução do corte', 1.2, .5],
    [1, '08-hero-result', 'Resultado e assinatura', 2.1, 1.6],
  ]
  for (const [progress, id, title, duration, pause] of stops) {
    await scroll(Math.round(pin * progress), duration)
    await scene(id, title, pause)
  }
  const end = await opening()
  await check('ScrollTrigger percorre as camadas e revela a frase final', end.layers[5] > .97 && end.final > .97)
  if (mode === 'pilot') return

  await chapter('02-commercial', 'A BLADE, catálogo, galeria e profissionais')
  if (mobile) {
    await click(button('Abrir menu'))
    await hold(.32)
    await check('Menu móvel aberto por toque', await button('Fechar menu').getAttribute('aria-expanded') === 'true')
    await scene('09-mobile-menu', 'Menu mobile aberto', 1.5)
    await click(button('Fechar menu'))
    await hold(.4)
  }
  await section('#sobre .shell', '10-about', 'Apresentação da marca e salão')
  if (mobile) await section('#sobre .about-copy', '11-about-copy', 'Identidade e proposta da barbearia')
  await section('#servicos .shell', '12-services', 'Catálogo, preços e duração')
  if (mobile) await section('#servico-degrade', '13-services-cuts', 'Corte degradê e Corte + barba')
  if (!mobile && still) await section('#servico-corte', '13-services-cuts', 'Corte, barba e degradê com preços e duração')
  await section('#servico-toalha', '14-services-care', 'Toalha quente e finalização')
  await section('#galeria .shell', '15-gallery', 'Galeria de cortes e estilos')
  if (mobile || still) await section(`.gallery-item:nth-child(${mobile ? 3 : 4})`, '16-gallery-grid', 'Estilos da parte inferior da galeria')
  const dialog = page.getByRole('dialog', { name: 'Galeria de cortes ampliada' })
  await click(button('Ampliar Textured crop'))
  await check('Galeria ampliada aberta', await dialog.isVisible())
  await scene('17-gallery-lightbox', 'Retrato ampliado na galeria', 1.7)
  if (mobile) {
    const box = await dialog.locator('figure img').boundingBox()
    const x = box.x + box.width * .73, y = box.y + box.height * .56
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let step = 1; step <= 6; step++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 17, y }] })
      await advance(20)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await click(button('Próxima foto', dialog))
  }
  await check('Foto seguinte na galeria', (await dialog.innerText()).includes('Skin fade'))
  await scene('18-gallery-next', 'Segunda foto por navegação na galeria', 1.45)
  if (mobile) {
    await hold(.25)
    await button('Fechar galeria', dialog).press('Enter')
  }
  else await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await check('Lightbox fechado', !await dialog.isVisible())
  await section('#equipe .shell', '19-professionals', 'Profissionais e especialidades')
  if (mobile) await section('.barber-card:nth-child(2)', '20-team-lucas', 'Lucas e estilos modernos')
  if (mobile) await section('.barber-card:nth-child(3)', '21-team-andre', 'André, barba e acabamento')
  await section('.team-photo', '22-team-photo', 'Retrato da equipe')

  await chapter('03-services', 'Acesso e seleção de serviço')
  const entry = link('Agendar', locator('.header-actions'))
  await click(entry, { anchors: true })
  await check('CTA abre o agendamento', new URL(page.url()).hash === '#agendamento')
  await state('23-booking', 'Agendamento e indicadores de etapa', 2)
  const services = main.getByRole('group', { name: 'Serviços' })
  const corte = services.getByRole('button', { name: /Corte masculino/ })
  const combo = services.getByRole('button', { name: /Corte \+ barba/ })
  await click(corte)
  await selected(corte, 'Corte masculino selecionado')
  await stableHold(1)
  await click(combo)
  await selected(combo, 'Corte + barba substitui a seleção anterior')
  await check('Preço e duração atualizados para R$ 75 e 60 min', /60 min[\s\S]*75,00/.test(await locator('.booking-aside').innerText()))
  if (mobile) await reveal(combo, 157)
  await scene('24-service-selection', 'Serviço escolhido com preço e duração')
  if (mobile) await section('.booking-aside', '25-mobile-summary', 'Resumo responsivo e valor total')

  await chapter('04-professional', 'Escolha de profissional e seleção automática')
  await next()
  const any = main.getByRole('button', { name: /Qualquer profissional disponível/ })
  const rafael = main.getByRole('button', { name: /Rafael/ })
  await booking()
  await click(any)
  await selected(any, 'Opção de qualquer profissional')
  await scene('26-professional-auto', 'Qualquer profissional disponível', 1.55)
  await click(rafael)
  await selected(rafael, 'Rafael e especialidade selecionados')
  await state('27-professional-selection', 'Profissional escolhido', 1.8)

  await chapter('05-calendar', 'Calendário, disponibilidade e horário')
  await next()
  await state('28-calendar', 'Calendário e dias indisponíveis', 1.6)
  await check('Domingo está desabilitado', await button('6 de dezembro de 2026', main).isDisabled())
  await click(button('Próximo mês', main))
  await check('Mês seguinte no calendário', /janeiro de 2027/i.test(await locator('.calendar-top').innerText()))
  await scene('29-calendar-next-month', 'Navegação ao mês seguinte', 1.4)
  await click(button('Mês anterior', main))
  await click(button('4 de dezembro de 2026', main))
  await check('Horário passado indisponível', await button('09:00', main).isDisabled())
  if (mobile) await reveal(locator('.times'), 140)
  await scene('30-unavailable-times', 'Horários bloqueados para a primeira data', 1.5)
  await click(button(date, main))
  await selected(button(date, main), 'Data de sábado selecionada')
  await check('Horários recalculados para o sábado', await button('09:00', main).isEnabled())
  await scene('31-date-selection', 'Data escolhida e disponibilidade recalculada', 1.55)
  if (mobile) await reveal(locator('.times'), 160)
  await click(button('09:00', main))
  await selected(button('09:00', main), 'Horário de Brasília: 09:00')
  await scene('32-time-selection', 'Horário escolhido e horários indisponíveis', 2)

  await chapter('06-identification', 'Identificação, validação e preenchimento')
  await next()
  await booking()
  await stableHold(.75)
  await next()
  await check('Validação de nome e telefone', await main.getByRole('alert').count() === 2)
  await booking()
  await scene('33-identification-validation', 'Validação dos dados do cliente', 1.55)
  await type(main.getByLabel('Nome completo'), client.name, 2)
  await type(main.getByLabel('Telefone ou WhatsApp'), client.phone, 2)
  await type(main.getByLabel('Observações'), client.notes, 3)
  await state('34-identification', 'Identificação preenchida com dados fictícios', 2)

  await chapter('07-review', 'Revisão, retorno e preservação das seleções')
  await next()
  await booking()
  await check('Revisão de cliente, data, preço e profissional', /Corte \+ barba[\s\S]*Rafael[\s\S]*09:00[\s\S]*75,00[\s\S]*Cliente Demonstração/.test(await main.innerText()))
  await scene('35-booking-review', 'Revisão do agendamento', 2)
  if (mobile) await section('.client-summary', '36-review-client', 'Identificação e observações na revisão', 1.6)
  await click(button('Voltar', main))
  await check('Nome preservado ao voltar', await main.getByLabel('Nome completo').inputValue() === client.name)
  await booking()
  await stableHold(1)
  await next()
  await booking()
  await stableHold(1)

  await chapter('08-confirmation', 'Confirmação da simulação')
  await click(button('Confirmar simulação', main))
  await main.getByRole('heading', { name: 'Simulação concluída.' }).waitFor()
  await booking()
  await check('Referência e confirmação demonstrativa', /BL-[A-F0-9]{8}[\s\S]*Nenhuma reserva real/.test(await main.innerText()))
  const slots = await page.evaluate(() => JSON.parse(localStorage.getItem('blade-demo-occupancy-v1') || '[]'))
  assert.deepEqual(slots, [{ day: '2026-12-05', start: 540, duration: 60, barber: 'rafael' }])
  await check('Persistência local limitada aos quatro campos de ocupação', slots.length === 1)
  await scene('37-booking-confirmation', 'Confirmação com referência, data e valor', 3.3)
  if (mobile) await section('.booking-success .booking-actions', '38-confirmation-actions', 'Nova simulação e estado do WhatsApp', 1.6)
  await click(button('Nova simulação', main))
  await check('Nova simulação reinicia o formulário', await button('Continuar', main).isDisabled())
  await booking()
  await scene('39-booking-reset', 'Agenda reiniciada após a confirmação', 1.1)
  await chapter('08b-occupancy', 'Atalhos de agendamento e ocupação após recarregar')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await locator('.booking').waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await advance(450)
  await navigateSection('Equipe')
  const personalCta = link('Agendar com Rafael')
  await reveal(personalCta, Math.round(height * .63), 1.25)
  await stableHold(.45)
  await click(personalCta, { anchors: true })
  await check('Atalho da equipe preenche Rafael no resumo', /Rafael/.test(await locator('.booking-aside').innerText()))
  if (mobile) await reveal(locator('.booking-aside'), 130)
  else await booking()
  await scene('39a-booking-barber-link', 'Atalho da equipe com Rafael pré-selecionado', 1.45)
  await navigateSection('Serviços')
  const serviceCta = link('Agendar Corte + barba')
  await reveal(serviceCta, Math.round(height * .66), 1.25)
  await stableHold(.45)
  await click(serviceCta, { anchors: true })
  await check('Atalho do catálogo preenche Corte + barba e avança à equipe', await rafael.isVisible() &&
    /Corte \+ barba/.test(await locator('.booking-aside').innerText()))
  await state('39b-booking-service-link', 'Atalho de serviço e profissional preservado', 1.55)
  await next()
  await booking()
  await click(button(date, main))
  await check('Ocupação reaparece após recarregar, com o horário desabilitado', await button('09:00', main).isDisabled())
  if (mobile) await reveal(locator('.times'), 145)
  await scene('39c-booking-occupied', 'Horário anterior bloqueado após recarregar', 2)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await locator('.booking').waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await advance(350)
  // Cut back to the reset form before the next chapter travels forward from this section.
  await locator('.booking').evaluate((section, offset) => {
    window.scrollTo({ top: section.getBoundingClientRect().top + scrollY - offset, behavior: 'instant' })
  }, mobile ? 80 : 131)
  await hold(.4)

  await chapter('09-experience', 'Diferenciais, ambientes, funcionamento, avaliações e FAQ')
  await section('#diferenciais .shell', '40-details', 'Ferramentas, produtos e atendimento')
  if (mobile) await section('.details-grid article:nth-child(3)', '41-details-chair', 'Cadeira e atendimento personalizado')
  await section('#ambientes .shell', '42-spaces', 'Ambientes, recepção e estação')
  if (mobile) await section('.space-item:nth-child(3)', '43-spaces-facade', 'Fachada da barbearia')
  await section('#como-agendar .shell', '44-process', 'Como agendar em quatro passos')
  await section('#avaliacoes .shell', '45-reviews', 'Avaliações ilustrativas')
  await reveal(locator('#perguntas .shell'))
  const faq = page.getByText('Posso escolher meu barbeiro?', { exact: true })
  await click(faq)
  await check('Accordion FAQ expandido', await locator('details[open]').count() === 1)
  await scene('46-faq-open', 'Resposta sobre a escolha de barbeiro', 2)
  await click(faq)
  await check('Accordion FAQ recolhido', await locator('details[open]').count() === 0)
  await section('.booking-banner', '47-booking-banner', 'Chamada final para agendar')

  await chapter('10-location', 'Localização, horários e rodapé')
  await reveal(locator('#localizacao .shell'))
  const mapLoaded = await waitForMap()
  await check('Iframe aponta para o mapa original de Ribeirão Preto', /Ribeir/.test(await locator('iframe.map').getAttribute('src')))
  console.log(`${mobile ? 'mobile' : 'desktop'} mapa: ${mapLoaded ? 'renderizado' : 'indisponível'}`)
  await scene('48-location', mapLoaded ? 'Ribeirão Preto e Google Maps' : 'Ribeirão Preto e iframe externo indisponível', 2.15)
  await reveal(locator('.footer-grid'))
  if (mobile) await reveal(locator('.site-footer .footer-grid > div:last-child'), 118)
  await scroll(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
  await scene('49-footer', 'Rodapé, horários e acesso à política de privacidade', 2.1)
  if (still) await check('Rodapé contém identificação da Cypher', /Cypher Sistemas/.test(await locator('.site-footer').innerText()))

  await chapter('11-privacy', 'Política de privacidade e limpeza da ocupação local')
  const livePrivacy = link('Política de Privacidade e cookies')
  await click(livePrivacy)
  await page.waitForURL('**/privacidade/')
  await page.getByRole('heading', { name: 'Política de Privacidade', exact: true }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await scene('50-privacy', 'Página de política de privacidade', 1.6)
  const clear = button('Limpar simulações deste navegador')
  await reveal(page.getByRole('heading', { name: '4. Cookies, armazenamento local e retenção' }))
  await click(clear)
  await check('Ocupação removida e estado de sucesso anunciado',
    await page.getByRole('status').isVisible() && await page.evaluate(() => localStorage.getItem('blade-demo-occupancy-v1') === null))
  if (mobile) await reveal(clear, 210)
  await scene('51-privacy-cleared', 'Limpeza local confirmada', 1.65)
  await chapter('12-closing', 'Retorno à BLADE e encerramento')
  await click(link('Voltar ao site'))
  await page.waitForURL(url => url.pathname === '/')
  await page.locator('.hero-frame').waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  await hold(1.28)
  await navigateSection('Localização')
  await scroll(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 1.8)
  if (still && !mobile) await waitForMap()
  await scene('52-closing', 'Horários e créditos da Cypher Sistemas', 2.7)
}
