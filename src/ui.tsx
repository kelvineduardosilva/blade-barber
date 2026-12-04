import type { ComponentProps, ReactNode } from 'react'
import { image } from './catalog'

export function WhatsApp() {
  return <svg className="whatsapp" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.47-2.4-1.49-.89-.79-1.49-1.78-1.66-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.68-.51l-.57-.01c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35M11.98 0C5.38 0 .01 5.37.01 11.97c0 2.11.55 4.17 1.6 5.98L0 24l6.2-1.62a11.95 11.95 0 0 0 5.77 1.47h.01c6.6 0 11.97-5.37 11.97-11.97A11.9 11.9 0 0 0 11.98 0m0 21.83h-.01c-1.76 0-3.49-.47-5-1.37l-.35-.21-3.68.96.98-3.59-.23-.37a9.9 9.9 0 0 1-1.52-5.28c0-5.49 4.47-9.95 9.96-9.95a9.9 9.9 0 0 1 7.03 2.92 9.9 9.9 0 0 1 2.91 7.04c0 5.49-4.46 9.95-9.94 9.95" /></svg>
}

export function Brand() {
  return <a className="wordmark" href="/#inicio" aria-label="BLADE Barber Club, início">
    <span>BLADE<span className="brand-cut" /></span><small>BARBER CLUB</small>
  </a>
}

type BookLinkProps = Omit<ComponentProps<'a'>, 'href'> & { label?: string; variant?: 'primary' | 'outline' | 'text'; pulse?: boolean }
export function BookLink({ label = 'Agendar meu horário', variant = 'primary', pulse = false, className = '', ...props }: BookLinkProps) {
  return <a href="#agendamento" className={`button button--${variant} ${pulse ? 'button--pulse' : ''} ${className}`} {...props}><WhatsApp />{label}</a>
}

export function Photo({ folder, file, alt, width = 1086, height = 1448, ...props }: Omit<ComponentProps<'img'>, 'src'> & { folder: string; file: string }) {
  return <img src={image(`${folder}/${file}`)} width={width} height={height} loading="lazy" decoding="async" alt={alt ?? ''} {...props} />
}

export function SectionHeading({ label, children, description }: { label: string; children: ReactNode; description?: string }) {
  return <header className="section-heading" data-reveal>
    <p className="eyebrow">{label}</p><h2>{children}</h2>{description && <p className="section-description">{description}</p>}
  </header>
}
