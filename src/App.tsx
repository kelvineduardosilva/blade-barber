import { useEffect, useRef, useState, type RefObject } from 'react'
import { ChevronLeft, ChevronRight, Clock3, Menu, Plus, X } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Booking, type Preset } from './Booking'
import { Hero } from './Hero'
import { barbers, business, formatPrice, gallery, hours, services, whatsappLink } from './catalog'
import { timeLabel } from './schedule'
import { BookLink, Brand, Photo, SectionHeading, WhatsApp } from './ui'

const navigation = [['A BLADE', 'sobre'], ['Serviços', 'servicos'], ['Galeria', 'galeria'], ['Equipe', 'equipe'], ['Localização', 'localizacao']]
const process = ['Escolha seu serviço', 'Selecione seu barbeiro', 'Encontre o melhor horário', 'Revise e confirme sua solicitação']

const faqs = [
  ['Preciso agendar com antecedência?', 'No calendário você pode consultar os próximos dias e também escolher horários disponíveis no dia atual.'],
  ['Posso escolher meu barbeiro?', 'Sim. Escolha Rafael, Lucas ou André. Se a prioridade for o horário, selecione qualquer profissional disponível.'],
  ['Quanto tempo dura um atendimento?', 'De 20 a 60 minutos, dependendo do serviço. A duração aparece no catálogo e no resumo da simulação.'],
  ['Posso alterar meu agendamento?', 'Você pode voltar e editar qualquer seleção antes de confirmar. Após concluir, a opção Nova simulação permite começar de novo.'],
  ['Quais serviços estão disponíveis?', 'Corte masculino, barba profissional, corte degradê, corte + barba, barba com toalha quente e finalização e modelagem.'],
  ['Como funciona o agendamento online?', 'Escolha o serviço, o profissional e o horário, preencha seus dados e revise tudo antes de confirmar. O fluxo é demonstrativo e registra apenas a ocupação simulada no seu navegador.'],
  ['Como posso entrar em contato?', whatsappLink('Olá! Gostaria de falar com a BLADE Barber Club.') ? 'Use o botão WhatsApp no rodapé para iniciar uma conversa.' : 'O WhatsApp comercial ainda não está configurado. Você pode experimentar o fluxo de agendamento neste site.'],
]

function Header({ headerRef }: { headerRef: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 35)
    const desktop = window.matchMedia('(min-width: 1060px)')
    const close = () => { if (desktop.matches) setOpen(false) }
    update()
    window.addEventListener('scroll', update, { passive: true })
    desktop.addEventListener('change', close)
    return () => {
      window.removeEventListener('scroll', update)
      desktop.removeEventListener('change', close)
    }
  }, [])

  return <header ref={headerRef} className={`site-header${scrolled || open ? ' site-header--solid' : ''}`} onKeyDown={(event) => {
    if (event.key === 'Escape' && open) { setOpen(false); menuButton.current?.focus() }
  }}>
    <div className="shell header-inner">
      <Brand />
      <nav className="desktop-nav" aria-label="Navegação principal">{navigation.map(([label, id]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
      <div className="header-actions">
        <BookLink label="Agendar" variant="outline" onClick={() => setOpen(false)} />
        <button ref={menuButton} className="menu-toggle icon-button" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
    </div>
    <div className={`mobile-menu${open ? ' mobile-menu--open' : ''}`} id="mobile-menu" inert={!open}>
      <nav className="shell" aria-label="Navegação móvel">{navigation.map(([label, id]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}</nav>
    </div>
  </header>
}

function Gallery() {
  const [index, setIndex] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const pointerStart = useRef<number | null>(null)
  const change = (direction: number) => setIndex((current) => ((current ?? 0) + direction + gallery.length) % gallery.length)
  const item = index === null ? null : gallery[index]
  function open(next: number, button: HTMLButtonElement) {
    opener.current = button
    setIndex(next)
    dialog.current?.showModal()
  }

  return <section id="galeria" className="section gallery-section">
    <div className="shell">
      <SectionHeading label="Galeria de cortes">Seu estilo <em>não tem limites.</em></SectionHeading>
      <div className="gallery-grid" data-stagger>
        {gallery.map((cut, position) => <button className="gallery-item" type="button" key={cut.name} aria-label={`Ampliar ${cut.name}`} onClick={(event) => open(position, event.currentTarget)}>
          <Photo folder="galeria" file={cut.photo} alt={`Retrato com corte ${cut.name}`} />
          <span className="gallery-caption">{cut.name}<Plus size={19} /></span>
        </button>)}
      </div>
    </div>
    <dialog ref={dialog} className="lightbox" aria-label="Galeria de cortes ampliada" onClose={() => { setIndex(null); opener.current?.focus({ preventScroll: true }) }}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); change(event.key === 'ArrowLeft' ? -1 : 1) }
      }}>
      <div className="lightbox-content">
        <button className="lightbox-close icon-button" autoFocus aria-label="Fechar galeria" onClick={() => dialog.current?.close()}><X /></button>
        {item && <figure onPointerDown={(event) => { if (event.pointerType === 'touch') pointerStart.current = event.clientX }} onPointerCancel={() => { pointerStart.current = null }} onPointerUp={(event) => {
          if (pointerStart.current === null) return
          const movement = event.clientX - pointerStart.current
          if (Math.abs(movement) > 42) change(movement > 0 ? -1 : 1)
          pointerStart.current = null
        }}>
          <Photo folder="galeria" file={item.photo} alt={`Corte ${item.name}`} loading="eager" />
          <figcaption aria-live="polite">{item.name} <small>{(index ?? 0) + 1} / {gallery.length}</small></figcaption>
        </figure>}
        <div className="lightbox-nav">
          <button className="icon-button" aria-label="Foto anterior" onClick={() => change(-1)}><ChevronLeft /></button>
          <button className="icon-button" aria-label="Próxima foto" onClick={() => change(1)}><ChevronRight /></button>
        </div>
      </div>
    </dialog>
  </section>
}

function Location() {
  return <section id="localizacao" className="section location-section">
    <div className="shell">
      <SectionHeading label="Localização" description="O mapa mostra a região da demonstração em Ribeirão Preto, no interior de São Paulo.">Ribeirão Preto, <em>SP.</em></SectionHeading>
      <iframe className="map" title="Google Maps de Ribeirão Preto, SP" src={business.map} loading="eager" referrerPolicy="no-referrer" />
      <BookLink pulse className="location-book" />
    </div>
  </section>
}

function Footer() {
  const contact = whatsappLink('Olá! Gostaria de falar com a BLADE Barber Club.')
  const period = ({ open, close }: { open: number; close: number }) => `${timeLabel(open).replace(':00', 'h')} às ${timeLabel(close).replace(':00', 'h')}`
  return <footer className="site-footer">
    <div className="shell">
      <div className="footer-grid" data-stagger>
        <div><Brand /><p>Cuidado masculino com precisão, personalidade e atenção ao detalhe.</p></div>
        <div><h2>Explore</h2>{navigation.map(([label, id]) => <a href={`#${id}`} key={id}>{label}</a>)}</div>
        <div><h2>Serviços</h2>{services.map((item) => <a key={item.id} href={`#servico-${item.id}`}>{item.name}</a>)}</div>
        <div><h2>Horários demonstrativos</h2><p>Seg–Sex · {period(hours.weekdays)}<br />Sábado · {period(hours.saturday)}<br />Domingo · Fechado</p><a href="#localizacao">{business.location}</a>
          {contact ? <a className="button button--outline" href={contact} target="_blank" rel="noopener noreferrer"><WhatsApp /> WhatsApp</a> : <BookLink variant="outline" label="Agendar" />}
        </div>
      </div>
      <div className="footer-bottom"><span>© {new Intl.DateTimeFormat('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date())} BLADE Barber Club</span><a href="/privacidade/">Política de Privacidade e cookies</a><span>Projeto demonstrativo · Desenvolvido por Cypher Sistemas</span></div>
    </div>
  </footer>
}

function useSectionMotion(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!root.current) return
    const scope = root.current
    const select = gsap.utils.selector(scope)
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      select<HTMLElement>('[data-reveal]').forEach((target) => {
        const imageReveal = target.matches('[data-reveal="image"]')
        gsap.from(target, {
          ...(imageReveal ? { clipPath: 'inset(6% 4% 6% 4%)', opacity: 0.6 } : { y: 21, opacity: 0.58 }),
          duration: 0.77, ease: 'power2.out', scrollTrigger: { trigger: target, start: 'top 92%', once: true },
        })
      })
      select<HTMLElement>('[data-stagger]').forEach((group) => {
        gsap.from(group.children, { opacity: 0.52, y: 22, stagger: 0.08, duration: 0.63, ease: 'power2.out', scrollTrigger: { trigger: group, start: 'top 91%', once: true } })
      })
      const track = select<HTMLElement>('.process-track')[0]
      const fill = select<HTMLElement>('.process-fill')[0]
      const steps = select<HTMLElement>('.process-item')
      const progress = (value: number) => steps.forEach((item, index) => { item.dataset.active = String(value >= index / steps.length) })
      gsap.fromTo(fill, { '--process-progress': 0 }, { '--process-progress': 1, ease: 'none', scrollTrigger: { trigger: track, start: 'top 85%', end: 'bottom 42%', scrub: true, onUpdate: ({ progress: value }) => progress(value) } })
      const booking = select<HTMLElement>('.booking')[0]
      let raf = 0
      let bookingHeight: number | undefined
      const observer = new ResizeObserver(([entry]) => {
        const nextHeight = entry.contentRect.height
        if (bookingHeight !== undefined && bookingHeight !== nextHeight) {
          cancelAnimationFrame(raf)
          raf = requestAnimationFrame(() => ScrollTrigger.refresh())
        }
        bookingHeight = nextHeight
      })
      observer.observe(booking)
      return () => { observer.disconnect(); cancelAnimationFrame(raf) }
    })
    return () => media.revert()
  }, [root])
}

export function App({ restoredScroll }: { restoredScroll: number | null }) {
  const page = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const [preset, setPreset] = useState<Preset>({ version: 0 })
  useSectionMotion(page)
  const book = (options: Omit<Preset, 'version'>) => setPreset((previous) => ({ ...options, version: previous.version + 1 }))

  return <div ref={page}>
    <a className="skip-link" href="#sobre">Ir para o conteúdo</a>
    <Header headerRef={headerRef} />
    <main>
      <Hero restoredScroll={restoredScroll} headerRef={headerRef} />
      <section id="sobre" className="section about-section">
        <div className="shell about-grid">
          <figure className="about-photo photo-frame" data-reveal="image"><Photo folder="ambientes" file="barbershop-interior" alt="Salão da BLADE com cadeiras de couro preto e iluminação âmbar" width={1672} height={941} /></figure>
          <div className="about-copy">
            <SectionHeading label="A BLADE" description="Na BLADE Barber Club, cada atendimento é pensado para valorizar sua personalidade. Unimos técnica, precisão e uma experiência de alto padrão para transformar o cuidado masculino em um momento exclusivamente seu.">Não seguimos tendências. <em>Construímos identidade.</em></SectionHeading>
            <BookLink variant="outline" pulse />
          </div>
        </div>
      </section>
      <section id="servicos" className="section services-section">
        <div className="shell">
          <SectionHeading label="O que fazemos">Precisão para <em>cada estilo.</em></SectionHeading>
          <div className="services-grid" data-stagger>
            {services.map((item) => <article id={`servico-${item.id}`} className="service-card" key={item.id}>
              <div className="photo-frame"><Photo folder="servicos" file={item.photo} alt={item.name} /></div>
              <div className="service-content"><div className="service-meta"><span><Clock3 size={15} /> {item.duration} min</span><strong>{formatPrice(item.price)}</strong></div>
                <h3>{item.name}</h3><p>{item.description}</p>
                <BookLink variant="text" label="Agendar" aria-label={`Agendar ${item.name}`} onClick={() => book({ service: item.id })} />
              </div>
            </article>)}
          </div>
        </div>
      </section>
      <Gallery />
      <section id="equipe" className="section team-section">
        <div className="shell">
          <SectionHeading label="Profissionais">Mãos que dominam <em>a precisão.</em></SectionHeading>
          <div className="team-grid" data-stagger>{barbers.map((person) => <article className="barber-card" key={person.id}>
            <div className="photo-frame"><Photo folder="equipe" file={person.photo} alt={`Retrato demonstrativo de ${person.name}`} /></div>
            <div className="barber-copy"><h3>{person.name}</h3><p>{person.specialty}</p><BookLink label={`Agendar com ${person.name}`} variant="text" onClick={() => book({ barber: person.id })} /></div>
          </article>)}</div>
          <figure className="team-photo photo-frame" data-reveal="image"><Photo folder="equipe" file="barber-team" alt="Os três profissionais da BLADE reunidos no salão" width={1672} height={941} /></figure>
        </div>
      </section>
      <Booking preset={preset} />
      <section className="section details-section" id="diferenciais">
        <div className="shell">
          <SectionHeading label="Diferenciais">Precisão em <em>cada detalhe.</em></SectionHeading>
          <div className="details-grid" data-stagger>
            {[
              ['detail-tools', 'Ferramentas profissionais', 'Máquinas e tesouras profissionais para trabalhar cada contorno e acabamento.'],
              ['detail-products', 'Produtos selecionados', 'Texturas e finalizadores selecionados para o seu cabelo e o estilo que você quer manter.'],
              ['detail-chair', 'Atendimento personalizado', 'Converse sobre o visual que procura e aproveite o atendimento no conforto da sua cadeira.'],
            ].map(([file, title, description]) => <article key={file}>
              <div className="photo-frame"><Photo folder="detalhes" file={file} alt={title} width={1448} height={1086} /></div>
              <h3>{title}</h3><p>{description}</p>
            </article>)}
          </div>
        </div>
      </section>
      <section className="section space-section" id="ambientes">
        <div className="shell">
          <SectionHeading label="Ambientes">Um espaço pensado <em>para você.</em></SectionHeading>
          <div className="space-grid" data-stagger>{[
            ['barbershop-reception', 'Recepção'], ['barbershop-station', 'Estação de atendimento'], ['barbershop-facade', 'Fachada'],
          ].map(([file, label]) => <figure key={file} className="space-item"><Photo folder="ambientes" file={file} width={1672} height={941} alt={`${label} da barbearia BLADE`} /><figcaption>{label}</figcaption></figure>)}</div>
        </div>
      </section>
      <section className="section process-section" id="como-agendar">
        <div className="shell">
          <SectionHeading label="Como funciona">Agende em <em>quatro passos.</em></SectionHeading>
          <div className="process-track"><span className="process-rail" aria-hidden="true"><span className="process-fill" /></span>
            <ol>{process.map((step, index) => <li className="process-item" data-active={index === 0} key={step}><span aria-hidden="true">0{index + 1}</span><strong>{step}</strong></li>)}</ol>
          </div>
        </div>
      </section>
      <section className="section reviews-section" id="avaliacoes">
        <div className="shell">
          <SectionHeading label="Avaliações ilustrativas">A experiência <em>em palavras.</em></SectionHeading>
          <div className="reviews-grid" data-stagger>
            <blockquote>“O barbeiro ouviu o que eu queria e explicou como manter a textura em casa.”<footer>Exemplo ilustrativo · Corte masculino</footer></blockquote>
            <blockquote>“A toalha quente foi a melhor parte. Gostei do cuidado ao desenhar a linha da barba.”<footer>Exemplo ilustrativo · Barba com toalha quente</footer></blockquote>
            <blockquote>“Encontrei um horário para o sábado e consegui ver a duração e o valor antes de confirmar.”<footer>Exemplo ilustrativo · Agendamento</footer></blockquote>
          </div>
        </div>
      </section>
      <section className="section faq-section" id="perguntas">
        <div className="shell faq-grid">
          <SectionHeading label="Dúvidas frequentes">Antes de <em>agendar.</em></SectionHeading>
          <div className="faq-list" data-reveal>{faqs.map(([question, answer]) => <details key={question} name="blade-questions"><summary>{question}<Plus size={20} /></summary><p>{answer}</p></details>)}</div>
        </div>
      </section>
      <section className="booking-banner" aria-labelledby="banner-title">
        <Photo folder="banners" file="booking-banner" className="booking-banner-photo" alt="" width={1915} height={821} data-reveal="image" />
        <div className="shell booking-banner-content" data-reveal>
          <h2 id="banner-title">Sua cadeira <em>está esperando.</em></h2>
          <p>Reserve um momento para você. Escolha seu horário e descubra uma nova experiência de cuidado masculino.</p>
          <BookLink pulse />
        </div>
      </section>
      <Location />
    </main>
    <Footer />
  </div>
}
