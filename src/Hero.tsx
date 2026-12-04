import { useLayoutEffect, useRef, type RefObject } from 'react'
import { ChevronDown } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BookLink } from './ui'
import { image } from './catalog'

gsap.registerPlugin(ScrollTrigger)
gsap.defaults({ force3D: false })
ScrollTrigger.config({ ignoreMobileResize: true })

const scenes = ['machine-front', 'machine-side', 'machine-close', 'blade-macro', 'haircut', 'result']
const chapters = ['Precisão', 'Técnica', 'Transformação']

export function Hero({ restoredScroll, headerRef }: { restoredScroll: number | null; headerRef: RefObject<HTMLElement | null> }) {
  const root = useRef<HTMLElement>(null)
  const hasIntroduced = useRef(false)

  useLayoutEffect(() => {
    const hero = root.current
    const header = headerRef.current
    if (!hero || !header) return
    const select = gsap.utils.selector(hero)
    const media = gsap.matchMedia()
    let pendingScroll = restoredScroll
    const restore = () => {
      if (pendingScroll === null) return false
      window.scrollTo({ top: pendingScroll, behavior: 'instant' })
      pendingScroll = null
      history.scrollRestoration = 'auto'
      return true
    }
    media.add({ motion: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)', desktop: '(min-width: 768px)' }, ({ conditions }) => {
      if (!conditions?.motion) { restore(); return }
      const mobile = conditions.mobile
      const frame = select('.hero-frame')[0]
      const initial = select('.hero-copy--initial')
      const final = select('.hero-copy--final')[0]
      const revealOffset = mobile ? 14 : 26
      const machine = select('.hero-machine')
      const background = select('.hero-background')
      const layers = select('.hero-shot')
      const progress = select<HTMLSpanElement>('.hero-progress-fill')[0]
      const chapter = select<HTMLSpanElement>('.hero-chapter')[0]
      let previousChapter = 0

      const float = gsap.to(select('.hero-machine-img'), { y: mobile ? -5 : -10, rotation: -1.5, duration: 3.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      const intro = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .from(select('.hero-backdrop-in'), { opacity: 0.18, scale: 1.035, duration: 1.05 }, 0)
        .from(select('.hero-machine-in'), { opacity: 0.12, y: 34, scale: 0.92, duration: 1.18 }, 0)
        .from(select('.hero-copy--initial .eyebrow'), { opacity: 0, y: 11, duration: 0.5 }, 0.12)
        .from(select('.hero-line > span'), { yPercent: 108, duration: 0.75, stagger: 0.095 }, 0.15)
        .from(select('.hero-copy--initial .hero-description, .hero-copy--initial .hero-actions'), { opacity: 0, y: 17, duration: 0.52, stagger: 0.1 }, 0.41)
        .from(select('.hero-guide'), { opacity: 0, y: 8, duration: 0.48 }, 0.67)

      const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        id: 'blade-cinema', trigger: frame, start: 'top top',
        end: () => `+=${Math.round(frame.clientHeight * (mobile ? 2.25 : 3.15))}`,
        pin: true, scrub: mobile ? 0.42 : 0.58, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 10,
        onUpdate(self) {
          if (self.progress > 0.002 && intro.progress() < 1) intro.progress(1).pause()
          if (self.progress < 0.22) float.resume(); else float.pause()
        },
      } })
      timeline
        .set(layers, { autoAlpha: 0 }, 0)
        .set(final, { autoAlpha: 0, y: revealOffset }, 0)
        .set(header, { autoAlpha: 1, y: 0 }, 0)
        .to(initial, { autoAlpha: 0, y: -32, duration: 11 }, 1)
        .to(header, { autoAlpha: 0, y: -revealOffset, duration: 8 }, '<')
        .to(select('.hero-scroll-label'), { autoAlpha: 0, duration: 7 }, 3)
        .to(background, { scale: 1.1, xPercent: mobile ? 0 : -8, duration: 24 }, 0)
        .to(machine, { x: () => mobile ? 0 : -(frame.clientWidth * 0.213), y: mobile ? 70 : 0, rotation: -7, scale: mobile ? 1.22 : 1.11, duration: 21, ease: 'power1.inOut' }, 0)
        .fromTo(layers[0], { scale: 0.99, autoAlpha: 0 }, { scale: 1.06, autoAlpha: 1, duration: 9 }, 15)
        .to(machine, { autoAlpha: 0, duration: 6 }, 20)
        .fromTo(layers[1], { scale: 0.99, autoAlpha: 0 }, { scale: 1.08, autoAlpha: 1, duration: 11 }, 23)
        .set(layers[0], { autoAlpha: 0 }, 34)
        .fromTo(layers[2], { scale: 0.99, autoAlpha: 0 }, { scale: 1.05, autoAlpha: 1, duration: 11, transformOrigin: '60% 32%' }, 35)
        .set(layers[1], { autoAlpha: 0 }, 46)
        .to(layers[2], { scale: 1.18, duration: 15 }, 46)
        .fromTo(layers[3], { scale: 0.99, autoAlpha: 0 }, { scale: 1.08, autoAlpha: 1, duration: 12, transformOrigin: '58% 33%' }, 48)
        .set(layers[2], { autoAlpha: 0 }, 61)
        .to(layers[3], { scale: 1.18, duration: 14 }, 60)
        .fromTo(layers[4], { scale: 1.12, clipPath: 'inset(4% 10% 11% 14%)', autoAlpha: 0 }, { scale: 1.01, clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, duration: 15 }, 60)
        .set(layers[3], { autoAlpha: 0 }, 75)
        .fromTo(layers[5], { scale: 1.055, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 14 }, 76)
        .set(layers[4], { autoAlpha: 0 }, 90)
        .to([final, header], { autoAlpha: 1, y: 0, duration: 13, ease: 'power2.out' }, 86)
        .fromTo(progress, { scaleX: 0 }, { scaleX: 1, duration: 100 }, 0)

      timeline.eventCallback('onUpdate', () => {
        const value = timeline.progress()
        const current = value < 0.35 ? 0 : value < 0.78 ? 1 : 2
        if (current !== previousChapter) {
          chapter.textContent = chapters[current]
          previousChapter = current
        }
      })

      if (restore() && timeline.scrollTrigger) {
        ScrollTrigger.update()
        timeline.scrollTrigger.getTween()?.progress(1)
        timeline.progress(timeline.scrollTrigger.progress)
      }

      const atOpening = window.scrollY < 4 && ['', '#inicio'].includes(window.location.hash)
      if (!hasIntroduced.current && atOpening) {
        hasIntroduced.current = true
        intro.play()
      } else {
        intro.progress(1).pause()
      }
      let active = true
      const refresh = () => { if (active) ScrollTrigger.refresh() }
      const refreshAfterHistory = (event: PageTransitionEvent) => { if (event.persisted) refresh() }
      const pictures = select<HTMLImageElement>('.hero-shot img, .hero-machine-img, .hero-backdrop-in')
      Promise.allSettled([...pictures.map((photo) => photo.decode()), document.fonts.ready]).then(refresh)
      window.addEventListener('pageshow', refreshAfterHistory)
      return () => {
        active = false
        chapter.textContent = chapters[0]
        window.removeEventListener('pageshow', refreshAfterHistory)
      }
    })
    return () => media.revert()
  }, [headerRef, restoredScroll])

  return <section className="hero" id="inicio" ref={root} aria-label="Da precisão à transformação">
    <div className="hero-frame">
      <div className="hero-background" aria-hidden="true">
        <img className="hero-backdrop-in" src={image('hero/elements/hero-cinematic-background')} alt="" width="1672" height="941" fetchPriority="high" />
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="hero-machine" aria-hidden="true"><div className="hero-machine-in">
        <img className="hero-machine-img" src={image('hero/elements/hero-machine-transparent')} alt="" width="1254" height="1254" fetchPriority="high" />
      </div></div>
      {scenes.map((scene, index) => <picture className={`hero-shot hero-shot--${scene}`} key={scene} aria-hidden="true">
        <source media="(prefers-reduced-motion: reduce)" srcSet={image('hero/elements/hero-cinematic-background')} />
        <source media="(max-width: 767px)" srcSet={image(`hero/mobile/hero-${scene}-mobile`)} />
        <img src={image(`hero/desktop/hero-${scene}-desktop`)} alt="" width="1672" height="941" decoding="async" fetchPriority={index < 2 ? 'auto' : 'low'} />
      </picture>)}
      <div className="hero-copy hero-copy--initial shell">
        <p className="eyebrow">BLADE BARBER CLUB</p>
        <h1><span className="hero-line"><span>Seu estilo.</span></span><span className="hero-line"><span>Nossa precisão.</span></span></h1>
        <p className="hero-description">Uma experiência que vai além do corte. Precisão, personalidade e cuidado em cada detalhe.</p>
        <div className="hero-actions"><BookLink pulse /><a className="hero-services-link" href="#servicos">Conheça nossos serviços</a></div>
      </div>
      <div className="hero-copy hero-copy--final shell">
        <p className="eyebrow">Da precisão à transformação</p>
        <h2>Mais que um corte.<br /><em>Uma assinatura.</em></h2>
        <p className="hero-description">Seu próximo nível de estilo começa aqui.</p>
        <BookLink pulse />
      </div>
      <div className="hero-guide shell" aria-hidden="true">
        <span className="hero-scroll-label"><ChevronDown size={15} /> Role para explorar</span>
        <div className="hero-progress"><span className="hero-chapter">{chapters[0]}</span><span className="hero-progress-track"><span className="hero-progress-fill" /></span></div>
      </div>
    </div>
  </section>
}
