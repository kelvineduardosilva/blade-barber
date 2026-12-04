import { readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { config, output } from './config.mjs'
import { writeJson } from './capture-engine.mjs'

const read = path => readFile(join(output, path), 'utf8')
const json = path => read(path).then(JSON.parse)
const save = (file, body) => writeFile(join(output, 'reports', file), body + '\n')
const clock = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const bytes = value => (value / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' MiB'
const stars = 'APROVADO'
const na = 'NÃO APLICÁVEL'
const devices = ['desktop', 'mobile']
const [images, loop, shots, videoInfo, surveys] = await Promise.all([
  json('.work/validation-images.json'),
  json('.work/validation-loop.json'),
  Promise.all(devices.map(device => json(`.work/video-${device}.json`))),
  Promise.all(devices.map(device => json(`.work/validation-video-${device}.json`))),
  Promise.all(devices.map(device => json(`.work/survey-${device}.json`))),
])
const films = [...videoInfo, ...loop.clips]
const playback = await Promise.all(['desktop', 'mobile', 'loop', 'alpha'].map(id =>
  json(`.work/playback/${id}.json`).catch(error => { if (error.code !== 'ENOENT') throw error; return null })))
const normalRate = await Promise.all(devices.map(id =>
  json(`.work/playback/${id}-sample.json`).catch(error => { if (error.code !== 'ENOENT') throw error; return null })))
const playsAll = playback.every((item, index) => item?.ended && Math.abs(item.duration - films[index].duration) < .05)
const sourceBefore = await read('reports/source-before.sha256')
const sourceAfter = await read('reports/source-after.sha256')
const preserved = sourceBefore === sourceAfter
const crop = images.layout
const presentation = crop.animation.states
const pair = new Set(crop.captures.map(item => item.id))
const times = {}
for (const clip of shots) {
  let sum = 0
  times[clip.device] = Object.fromEntries(clip.chapters.map(chapter => {
    const current = sum
    sum += chapter.frames
    return [chapter.id, current]
  }))
}
const chapters = [
  '# Capítulos dos vídeos', '',
  'Tempos calculados pela contagem dos quadros de cada capítulo a 30 FPS.', '',
  '| Capítulo | Desktop | Mobile |', '|---|---:|---:|',
  ...shots[0].chapters.map(chapter => `| ${chapter.title} | ${clock(times.desktop[chapter.id] / config.fps)} | ${clock(times.mobile[chapter.id] / config.fps)} |`),
  '', '## Sequência animada', '',
  ...presentation.map((id, step) => `- ${clock(step * (crop.animation.holdSeconds + crop.animation.transitionSeconds))} — ${crop.captures.find(item => item.id === id).title}`),
]
await save('video-chapters.md', chapters.join('\n'))

const coverage = [
  ['Navbar e marca', '01-hero', 'Navegação principal desktop e cabeçalho mobile.'],
  ['Menu mobile', '09-mobile-menu', 'Abertura e fechamento por toque.'],
  ['Hero, entrada, flutuação e transições', '01-hero 02-hero-transition 03-hero-front 04-hero-side 05-hero-close 06-hero-blade 07-hero-haircut 08-hero-result', 'A entrada ocorre no início de cada vídeo, com o progresso da sequência controlado pelo scroll.'],
  ['A BLADE e salão', '10-about 11-about-copy', 'Foto do salão, texto e CTA.'],
  ['Catálogo, preços, durações e seis serviços', '12-services 13-services-cuts 14-services-care', 'Preços individuais e tempo dos serviços também aparecem na primeira etapa do simulador.'],
  ['Galeria de seis estilos', '15-gallery 16-gallery-grid', 'Grade real, inclusive sua parte inferior na sequência comercial.'],
  ['Galeria ampliada', '17-gallery-lightbox 18-gallery-next', 'Abertura, avanço e fechamento. Setas e Escape no desktop, gesto horizontal no mobile.'],
  ['Equipe e especialidades', '19-professionals 20-team-lucas 21-team-andre 22-team-photo', 'Três cartões de profissionais e foto da equipe.'],
  ['Agendamento aberto', '23-booking', 'CTA efetivamente acionado.'],
  ['Seleção ou troca de serviço', '24-service-selection 25-mobile-summary', 'Corte masculino seguido de Corte + barba. O resumo registra R$ 75 e 60 minutos.'],
  ['Escolha de profissional', '26-professional-auto 27-professional-selection', 'Automático e Rafael são efetivamente selecionados.'],
  ['Calendário e navegação de mês', '28-calendar 29-calendar-next-month', 'Calendário de dezembro, avanço a janeiro e retorno.'],
  ['Dia selecionado e restrições', '30-unavailable-times 31-date-selection', 'Datas passadas, domingo, horários vencidos e nova oferta para sábado.'],
  ['Horário escolhido', '32-time-selection', 'Seleção de 09:00 e resumo.'],
  ['Identificação e validação', '33-identification-validation 34-identification', 'Erros reais, máscara e preenchimento fictício progressivo nos vídeos.'],
  ['Revisão e edição antes da confirmação', '35-booking-review 36-review-client', 'Voltar aos dados, verificar persistência dos campos e avançar novamente.'],
  ['Confirmação demonstrativa', '37-booking-confirmation 38-confirmation-actions', 'Referência BL gerada por confirmação local.'],
  ['Reinício e nova simulação', '39-booking-reset', 'Volta à primeira etapa.'],
  ['Atalhos de equipe e catálogo', '39a-booking-barber-link 39b-booking-service-link', 'Rafael pré-selecionado e Corte + barba levando à etapa de profissional.'],
  ['Ocupação persistida', '39c-booking-occupied', 'Após recarregar e repetir as escolhas, 09:00 está desabilitado.'],
  ['Diferenciais, ferramentas, produtos e cadeira', '40-details 41-details-chair', 'Cartões e fotos do site.'],
  ['Ambientes', '42-spaces 43-spaces-facade', 'Recepção, estação e fachada.'],
  ['Como agendar', '44-process', 'Progresso do trilho acompanha a rolagem.'],
  ['Avaliações ilustrativas', '45-reviews', 'Exemplos identificados pela aplicação.'],
  ['FAQ', '46-faq-open', 'Expansão e fechamento de uma resposta.'],
  ['Chamada final', '47-booking-banner', 'Banner editorial com CTA.'],
  ['Localização, mapa e horários', '48-location 49-footer', 'Iframe real para Ribeirão Preto e horários demonstrativos.'],
  ['Privacidade e limpeza da agenda local', '50-privacy 51-privacy-cleared', 'Segunda entrada HTML e confirmação da limpeza.'],
  ['Retorno e rodapé', '49-footer 52-closing', 'Voltar à BLADE, reabrir a localização e encerrar com os créditos.'],
]
const noFeatures = [
  'Login, cadastro, recuperação de senha e autenticação integrada ao fluxo',
  'Conta, edição de perfil, logout e configurações',
  'Próximos agendamentos, histórico, listagem e detalhes depois de sair',
  'Reagendamento ou cancelamento individual após a confirmação',
  'Painel administrativo, usuários ou gerenciamento administrativo',
  'Pagamento, campo de e-mail, seleção múltipla e exportação de calendário',
  'Perfil detalhado de profissional, bottom sheet, drawer e antes/depois',
  'Contato por WhatsApp ativo no ambiente de demonstração',
]
const ids = value => value.split(' ')
const stillLinks = (device, keys) => images.devices[device].scenes.filter(scene => keys.includes(scene.id))
  .map(scene => `[${scene.id}](../${scene.file})`).join(', ') || '—'
const timeLinks = (device, keys, isOpening) => {
  const clip = shots.find(item => item.device === device)
  if (isOpening) return `[00:00](../videos/${config.project}-${device}.mp4#t=0)`
  const visible = clip.scenes.filter(scene => keys.includes(scene.id) && Number.isFinite(scene.frame))
  return [...new Set(visible.map(scene => Math.floor((times[device][scene.chapter] + scene.frame) / config.fps)))]
    .map(seconds => `[${clock(seconds)}](../videos/${config.project}-${device}.mp4#t=${seconds})`).join(', ') || '—'
}
await save('coverage-matrix.md', [
  '# Matriz de cobertura', '',
  'Os tempos apontam para a exibição do estado. Os capítulos dos vídeos incluem o percurso que produziu cada estado.', '',
  '| Seção ou funcionalidade | PNG desktop | PNG mobile | Vídeo desktop | Vídeo mobile | Composição | Loop | Situação e observações |',
  '|---|---|---|---|---|---|---|---|',
  ...coverage.map(([title, value, notes]) => {
    const keys = ids(value)
    const stills = devices.map(device => stillLinks(device, keys))
    const video = devices.map(device => timeLinks(device, keys, keys.includes('08-hero-result')))
    const combined = keys.filter(id => pair.has(id)).map(id => `[${id}](../mockups/combined/${config.project}-showcase-${id}.png)`).join(', ')
    const sequence = keys.filter(id => presentation.includes(id)).map(id => clock(presentation.indexOf(id) *
      (crop.animation.holdSeconds + crop.animation.transitionSeconds))).join(', ')
    const status = video.some((time, index) => time === '—' && !(title === 'Menu mobile' && index === 0)) ? 'PENDENTE' : stars
    return `| ${title} | ${stills.join(' | ')} | ${video.join(' | ')} | ${combined || '—'} | ${sequence || '—'} | ${status} · ${notes} |`
  }),
  ...noFeatures.map(title => `| ${title} | — | — | — | — | — | — | ${na} |`),
].join('\n'))

const group = (title, approved, pending = [], absent = []) => [
  '', `## ${title}`, '',
  ...approved.map(item => `- ${stars} · ${item}`),
  ...pending.map(item => `- PENDENTE · ${item}`),
  ...absent.map(item => `- ${na} · ${item}`),
]
const checklist = [
  '# Checklist de entrega',
  ...group('Preservação do projeto', [
    ...(preserved ? ['Design, textos, imagens, animações, responsividade e funções originais preservados',
      'Arquivos de produção e alterações existentes conferidos por SHA-256'] : []),
    'Nenhum commit, push ou publicação', 'Capturas, composições, automação e relatórios fora do bundle',
  ], preserved ? [] : ['Conferência de integridade do código']),
  ...group('Inspeção', [
    'Skills de captura, animação e composição consultadas', 'Código, dados, regras e arquitetura inspecionados',
    'Rotas, modal, menu, accordion, estados responsivos e agenda explorados',
    'Inventário e matriz montados e confrontados com as cenas capturadas',
  ]),
  ...group('Capturas comerciais', [
    'Hero desktop, Hero mobile, transições fotográficas e resultado', 'A BLADE e interiores',
    'Serviços, preços e durações', 'Galeria, equipe e especialidades', 'Ambientes e diferenciais',
    'Como agendar, avaliações ilustrativas e FAQ', 'Chamada final, mapa, horários, rodapé e política',
  ]),
  ...group('Capturas funcionais', [
    'Entrada e etapas do agendamento desktop e mobile', 'Seleção e troca de serviço',
    'Escolha de profissional nominal e opção automática', 'Calendário, data, navegação de mês, horários disponíveis e bloqueados',
    'Identificação, validação, formatação e observações', 'Revisão, retorno e preservação das escolhas',
    'Confirmação com referência, nova simulação, ocupação persistida, atalhos e limpeza',
  ], [], ['Próximos agendamentos, histórico, reagendamento e cancelamento']),
  ...group('Autenticação e área do cliente', [
    'Dados fictícios usados apenas em perfis descartáveis de navegação',
    'Persistência de ocupação verificada após recarregar e removida pela política',
    'Nenhuma credencial real exposta',
  ], [], [
    'Login desktop e mobile, cadastro desktop e mobile, criação de conta, recuperação e autenticação',
    'Área do cliente desktop e mobile, edição de perfil, integração da conta com o agendamento',
    'Seleções preservadas após login, reserva vinculada à conta, histórico, detalhes da conta, logout e novo login',
  ]),
  ...group('Vídeos', [
    'Arquivo desktop e mobile com navegação comercial e funcional', 'Entrada original, cinematografia, GSAP, ScrollTrigger e transições da agenda',
    'Escolha de serviço e profissional, calendário e seleção real de data e horário',
    'Identificação, revisão e agendamento demonstrativo concluído',
    'H.264, yuv420p, taxa constante de 30 FPS, sem faixa de áudio',
    'Sem marcas de edição, cursor ou moldura externa de navegador',
    'Decodificação integral, cadência por timestamp e amostragem visual ao longo da edição',
    ...(playsAll ? ['Reprodução integral até o evento ended no Chrome dos dois vídeos e das duas versões do loop'] : []),
  ], playsAll ? [] : ['Reprodução integral dos quatro arquivos no Chrome']),
  ...group('Composições', [
    'Monitor e smartphone profissionais, dimensões fixas e fontes de tela reais',
    'Fundo transparente em PNG e canal alfa verificado no WebM',
    'Dispositivos independentes, redimensionáveis, com máscaras, coordenadas e molduras vazias',
    'Comercial, serviços, profissionais, agendamento, calendário, seleção de horário, revisão e confirmação',
    'Apresentação animada MP4 e WebM com telas sincronizadas, molduras estáticas e transição de volta ao início',
  ], [], ['Área do cliente, ausente no produto']),
  ...group('Automação', [
    'Scripts, configuração, jornadas e codificação separados do site', 'Captura individual de frames por CDP',
    'Processamento por capítulos e retomada por arquivos intermediários', 'Playwright e Sharp reutilizados, binários externos separados',
    'Documentação de integração e reprodução', 'Manifesto, capítulos e relatório de validação',
  ]),
  '', 'O mapa depende de acesso ao serviço público. A confirmação do agendamento é local e a configuração de contato comercial está vazia neste build.',
]
await save('checklist.md', checklist.join('\n'))

const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(item => item.isFile() && !item.parentPath.startsWith(join(output, '.work')))
const total = (await Promise.all(files.map(item => stat(join(item.parentPath, item.name))))).reduce((sum, item) => sum + item.size, 0)
const desktopCount = images.devices.desktop.scenes.length
const mobileCount = images.devices.mobile.scenes.length
const validations = surveys.map(item => item.checks.length).join(' desktop e ') + ' mobile'
await writeJson(join(output, 'reports', 'capture-manifest.json'), {
  project: config.project, sampling: { fps: config.fps, locale: config.locale, timezone: config.timezone, epoch: config.epoch },
  images: images.devices, mockups: images.mockups, layout: crop,
  videos: films.map((media, index) => ({ ...media, playback: playback[index], ...(index < 2 && {
    chapters: shots[index].chapters.map(({ id, title, frames }) => ({ id, title, frames, timestamp: times[devices[index]][id] / config.fps })),
    scenes: shots[index].scenes.map(scene => ({ ...scene, timestamp: (times[devices[index]][scene.chapter] + scene.frame) / config.fps })),
  }) })), normalRate, loop: loop.pixels, sourcePreserved: preserved,
})
await save('validation-report.md', [
  '# Relatório de entrega · BLADE Barber Club',
  '', '## Abrangência',
  '',
  `Foram exploradas **duas rotas HTML**. O inventário documenta 16 superfícies comerciais e de navegação e 14 interfaces ou comportamentos funcionais. A matriz reúne esses estados em ${coverage.length} frentes de cobertura. Os perfis do Chrome foram descartáveis e o fluxo usou dados fictícios. [Inventário](system-inventory.md) · [Matriz](coverage-matrix.md) · [Checklist](checklist.md)`,
  '',
  '| Entrega | Quantidade | Resolução |',
  '|---|---:|---|',
  `| Capturas desktop em PNG | ${desktopCount} | ${images.devices.desktop.width}×${images.devices.desktop.height} |`,
  `| Capturas mobile em PNG | ${mobileCount} | ${images.devices.mobile.width}×${images.devices.mobile.height} |`,
  `| Composições PNG com alfa | ${pair.size} | ${crop.viewport.width}×${crop.viewport.height} |`,
  `| Monitor independente em PNG | ${pair.size} | ${crop.desktop.origin.width}×${crop.desktop.origin.height} |`,
  `| Smartphone independente em PNG | ${pair.size} | ${crop.mobile.origin.width}×${crop.mobile.origin.height} |`,
  '',
  '| Vídeo | Duração | Quadros | Resolução | FPS | Codec | Tamanho |',
  '|---|---:|---:|---|---:|---|---:|',
  ...films.map(media => `| [${media.path.split('/').at(-1)}](../${media.path}) | ${media.duration.toFixed(2)} s | ${media.frames} | ${media.width}×${media.height} | ${media.fps} | ${media.codec} | ${bytes(media.bytes)} |`),
  '',
  `Os arquivos da entrega somavam aproximadamente **${bytes(total)}** na consolidação, excluindo os intermediários. Os MP4 usam yuv420p e faststart. O WebM VP9 tem alfa verificado por extração de plano após a decodificação. Os quatro arquivos são silenciosos. [Manifesto](capture-manifest.json) · [Capítulos](video-chapters.md)`,
  '', '## Captura e validação', '',
  '- **Ambiente** · Build React/Vite local. Desktop em 1920×1080 CSS, PNG a 2× e vídeo a 1×. Mobile real em 390×844 CSS, a 3× nas imagens e nos vídeos, com toque. Playwright, Chrome, CDP, Sharp, FFmpeg e FFprobe. Os dispositivos reaproveitam as molduras padronizadas do portfólio BRASA.',
  '- **Movimento** · O relógio virtual avançou em intervalos de aproximadamente 33,33 ms. O CDP registrou cada quadro do navegador. A rolagem recebeu aceleração e desaceleração controladas, e o ScrollTrigger original resolveu pinning e scrub. As animações CSS avançaram no relógio da captura. O piloto de 543 quadros foi revisado antes das jornadas. A verificação de 11 s da sequência cinematográfica encontrou 330 imagens distintas em 330 quadros. Os saltos de navegação distantes aparecem como cortes de capítulo.',
  '- **Skills** · Browser para preparar a inspeção e diagnosticar a conexão ao navegador integrado. GSAP Core, Timeline, ScrollTrigger, React, Plugins e Performance para mapear entrada, contexto e scroll. Frontend Atlas e UI/UX Pro Max para enquadrar movimento e estados responsivos. Design para reutilizar proporções e validar a consistência das molduras.',
  `- **Inspeção funcional** · ${validations} verificações na inspeção. A suíte existente passou em 11 testes. A reserva local verificou data, início, duração e barbeiro. A limpeza confirmou o estado de sucesso na interface real. A suíte gerou as imagens diagnósticas usuais em test-results/, pasta ignorada do projeto.`,
  '- **Revisão visual** · Imagens revistas em grades e estados críticos a tamanho maior. Vídeos amostrados ao longo da edição, com decodificação de todos os quadros, teste de tela preta e comparação dos timestamps de apresentação. As pausas do piloto integram a leitura. O loop permaneceu 3 s por composição e usou fades de 600 ms. A comparação dos PNGs intermediários confirmou molduras imóveis e fechamento no quadro inicial.',
  `- **Playback no Chrome** · ${playsAll ? 'Os quatro vídeos chegaram ao fim em reprodução automatizada acelerada. O manifesto registra eventos e quadros que a tela não apresentou durante esse teste.' : 'A visualização automatizada dos quatro arquivos ainda não foi integralmente confirmada no Chrome.'}`,
  ...(normalRate.every(Boolean) ? [`- **Abertura a 1×** · Foram executadas amostras a velocidade normal. O Chrome informou ${normalRate[0].droppedVideoFrames}/${normalRate[0].totalVideoFrames} quadros descartados no desktop e ${normalRate[1].droppedVideoFrames}/${normalRate[1].totalVideoFrames} no mobile neste equipamento.`] : []),
  '', '## Limites e preservação', '',
  '- Agendamento, confirmação e persistência são recursos da demonstração. Login, cadastro, área do cliente, gestão individual de reservas, pagamentos e painel administrativo estão ausentes. O contato comercial por WhatsApp está desconfigurado, conforme exibido pela própria aplicação.',
  '- O navegador integrado retornou uma falha de configuração da sessão. A captura usou Playwright com o Chrome instalado. O iframe do Maps requereu rede autorizada de leitura e as peças cartográficas aparecem depois de carregadas. O build emitiu dois avisos de empacotamento de diretivas do Lucide.',
  `- ${preserved ? 'A comparação SHA-256 confirmou a preservação dos arquivos de produção. O status Git fora de portfolio-assets permaneceu igual. Nenhum commit, push ou publicação foi realizado.' : 'Os hashes da produção diferem. Consulte os registros antes de distribuir o material.'} [Git inicial](git-before.txt) · [Git final](git-after.txt) · [Hashes iniciais](source-before.sha256) · [Hashes finais](source-after.sha256)`,
  '', '## Integração e automação', '',
  'O índice explica como posicionar os dispositivos independentemente, trocar suas telas e reproduzir o processo de captura. [README](../README.md) · [Scripts](../scripts/) · [Geometria e ordenação](../templates/showcase-layout.json)',
].join('\n'))
console.log('Inventário, matriz, capítulos, checklist e manifesto consolidados')
