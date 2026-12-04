import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Users } from 'lucide-react'
import { barbers, formatPrice, services, whatsappLink } from './catalog'
import { availability, dateKey, formatDay, phoneMask, reserveDemo, saoPaulo, timeLabel, toDate } from './schedule'
import { Photo, SectionHeading, WhatsApp } from './ui'

export type Preset = { service?: string; barber?: string; version: number }
const stepNames = ['Serviço', 'Profissional', 'Data e horário', 'Seus dados', 'Revisão']
const emptyClient = { name: '', phone: '', notes: '' }
const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function Calendar({ selected, today, onSelect }: { selected: string; today: string; onSelect: (day: string) => void }) {
  const [month, setMonth] = useState((selected || today).slice(0, 7))
  const first = toDate(`${month}-01`)
  const shiftMonth = (offset: number) => dateKey(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + offset, 1))).slice(0, 7)
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()

  return <div className="calendar">
    <div className="calendar-top">
      <button type="button" className="icon-button" aria-label="Mês anterior" disabled={month <= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(-1))}><ChevronLeft /></button>
      <strong aria-live="polite">{monthLabel.format(first)}</strong>
      <button type="button" className="icon-button" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(1))}><ChevronRight /></button>
    </div>
    <div className="calendar-grid">
      {weekdays.map((name) => <span key={name} className="weekday">{name}</span>)}
      {Array.from({ length: first.getUTCDay() }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
      {Array.from({ length: days }, (_, index) => {
        const day = `${month}-${String(index + 1).padStart(2, '0')}`
        return <button type="button" key={day} aria-label={formatDay(day)} aria-current={day === today ? 'date' : undefined} aria-pressed={selected === day}
          disabled={day < today || toDate(day).getUTCDay() === 0} onClick={() => onSelect(day)}>{index + 1}</button>
      })}
    </div>
  </div>
}

export function Booking({ preset }: { preset: Preset }) {
  const [step, setStep] = useState(0)
  const [serviceId, setService] = useState('')
  const [professional, setProfessional] = useState('')
  const [day, setDay] = useState('')
  const [start, setStart] = useState<number>()
  const [client, setClient] = useState(emptyClient)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [confirmation, setConfirmation] = useState<Awaited<ReturnType<typeof reserveDemo>>>(null)
  const [saving, setSaving] = useState(false)
  const [clock, setClock] = useState(() => saoPaulo())
  const titleRef = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  const confirmationLock = useRef(false)

  useEffect(() => {
    const update = () => setClock(saoPaulo())
    const clockId = window.setInterval(update, 15000)
    window.addEventListener('storage', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(clockId)
      window.removeEventListener('storage', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useLayoutEffect(() => {
    if (!preset.version) return
    setConfirmation(null)
    setNotice('')
    if (preset.service) setService(preset.service)
    if (preset.barber) setProfessional(preset.barber)
    if (preset.service || preset.barber) setStart(undefined)
    moveFocus.current = true
    setStep(preset.service ? 1 : 0)
  }, [preset])

  useEffect(() => {
    if (moveFocus.current) titleRef.current?.focus({ preventScroll: true })
    moveFocus.current = false
  }, [step, confirmation, preset])

  const service = services.find(({ id }) => id === serviceId)
  const slots = day && service && professional ? availability(day, service.duration, professional, clock) : []
  const active = slots.find((slot) => slot.start === start && slot.barber)
  const barber = barbers.find(({ id }) => id === (confirmation?.barber ?? professional))
  const barberName = barber?.name ?? (professional === 'any' ? 'Qualquer profissional disponível' : 'A escolher')
  const advance = (next: number) => {
    moveFocus.current = true
    setStep(next)
  }

  function reconcileTime(nextDay: string, nextService: string, nextProfessional: string) {
    if (start === undefined) return
    const duration = services.find(({ id }) => id === nextService)?.duration ?? 0
    const remainsAvailable = availability(nextDay, duration, nextProfessional).some((slot) => slot.start === start && slot.barber)
    if (!remainsAvailable) setStart(undefined)
  }

  function next() {
    if (step === 2 && !active) return
    if (step === 3) {
      const validation: Record<string, string> = {}
      if (client.name.trim().split(/\s+/).filter((word) => /\p{L}/u.test(word)).length < 2) validation.name = 'Informe seu nome e sobrenome.'
      if (!/^[1-9][0-9](?:9\d{8}|[2-5]\d{7})$/.test(client.phone.replace(/\D/g, ''))) validation.phone = 'Informe um telefone brasileiro válido com DDD.'
      setErrors(validation)
      const invalid = Object.keys(validation)[0]
      if (invalid) {
        document.getElementById(`booking-${invalid}`)?.focus()
        return
      }
    }
    advance(step + 1)
  }

  async function confirm() {
    if (confirmationLock.current || !service || start === undefined || !day) return
    confirmationLock.current = true
    setSaving(true)
    try {
      const result = await reserveDemo(day, start, service.duration, professional)
      if (!result) {
        setNotice('Esse horário deixou de estar disponível. Escolha outro para continuar.')
        setStart(undefined)
        advance(2)
        return
      }
      moveFocus.current = true
      setConfirmation(result)
    } catch {
      setNotice('Não foi possível concluir a simulação. Tente novamente.')
    } finally {
      confirmationLock.current = false
      setSaving(false)
    }
  }

  function restart() {
    setConfirmation(null)
    setClient(emptyClient)
    setErrors({})
    setNotice('')
    setService('')
    setProfessional('')
    setDay('')
    setStart(undefined)
    advance(0)
  }

  const message = confirmation && service ? whatsappLink([
    'Olá! Gostaria de solicitar um agendamento na BLADE Barber Club.', '',
    `Serviço: ${service.name}`, `Profissional: ${barberName}`, `Data: ${formatDay(day)}`,
    `Horário: ${timeLabel(confirmation.start)}`, `Valor: ${formatPrice(service.price)}`, `Nome: ${client.name.trim()}`,
  ].join('\n')) : null

  const summary = <dl className="booking-summary-list">
    <div><dt>Serviço</dt><dd>{service?.name ?? 'A escolher'}</dd></div>
    <div><dt>Profissional</dt><dd>{barberName}</dd></div>
    <div><dt>Data e horário</dt><dd>{day ? formatDay(day) : 'A escolher'}{start !== undefined && (active || confirmation) ? ` · ${timeLabel(start)}` : ''}</dd></div>
    <div><dt>Duração</dt><dd>{service ? `${service.duration} min` : '—'}</dd></div>
    <div className="booking-total"><dt>Valor total</dt><dd>{service ? formatPrice(service.price) : '—'}</dd></div>
  </dl>

  return <section id="agendamento" className="section booking-section">
    <div className="shell">
      <SectionHeading label="Agendamento" description="Escolha seu serviço, seu profissional e o melhor horário para você.">Seu próximo horário <em>começa aqui.</em></SectionHeading>
      <div className="booking" data-reveal>
        <div className="booking-main">
          {confirmation ? <div className="booking-success">
            <span className="success-icon"><Check /></span>
            <h3 tabIndex={-1} ref={titleRef}>Simulação concluída.</h3>
            <p>Referência <strong>{confirmation.code}</strong></p>
            <p>Seu horário foi simulado neste navegador. Nenhuma reserva real foi feita.</p>
            {summary}
            <div className="booking-actions">
              <button className="button button--primary" onClick={restart}>Nova simulação</button>
              {message && <a className="button button--outline" href={message} target="_blank" rel="noopener noreferrer"><WhatsApp /> Solicitar no WhatsApp</a>}
            </div>
            {!message && <p className="subtle"><WhatsApp /> WhatsApp comercial ainda não configurado.</p>}
          </div> : <>
            <ol className="booking-progress" aria-label="Etapas do agendamento">
              {stepNames.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined} data-complete={index < step}>
                <button disabled={index >= step || saving} onClick={() => advance(index)}><span>{index < step ? <Check size={13} /> : index + 1}</span><small>{label}</small></button>
              </li>)}
            </ol>
            <form noValidate onSubmit={(event) => { event.preventDefault(); if (step === 4) void confirm(); else next() }}>
              <div key={step} className="booking-step">
                <h3 tabIndex={-1} ref={titleRef}>{['Escolha seu serviço', 'Escolha seu profissional', 'Selecione a data e o horário', 'Seus dados', 'Revise sua simulação'][step]}</h3>
                {notice && <p className="field-error" role="alert">{notice}</p>}
                {step === 0 && <div className="booking-options" role="group" aria-label="Serviços">
                  {services.map((item) => <button key={item.id} type="button" className="booking-option" aria-pressed={serviceId === item.id} onClick={() => { reconcileTime(day, item.id, professional); setService(item.id) }}>
                    <Photo folder="servicos" file={item.photo} /><span><strong>{item.name}</strong><small>{item.duration} min · {formatPrice(item.price)}</small></span>
                  </button>)}
                </div>}
                {step === 1 && <div className="booking-options" role="group" aria-label="Profissionais">
                  {barbers.map((item) => <button key={item.id} type="button" className="booking-option" aria-pressed={professional === item.id} onClick={() => { reconcileTime(day, serviceId, item.id); setProfessional(item.id) }}>
                    <Photo folder="equipe" file={item.photo} /><span><strong>{item.name}</strong><small>{item.specialty}</small></span>
                  </button>)}
                  <button type="button" className="booking-option" aria-pressed={professional === 'any'} onClick={() => { reconcileTime(day, serviceId, 'any'); setProfessional('any') }}><span className="option-icon"><Users /></span><span><strong>Qualquer profissional disponível</strong><small>Escolha pelo horário</small></span></button>
                </div>}
                {step === 2 && <div className="booking-date">
                  <Calendar selected={day} today={clock.day} onSelect={(newDay) => { reconcileTime(newDay, serviceId, professional); setDay(newDay); setNotice('') }} />
                  <div className="times">
                    <p><Clock size={16} /> Horário de Brasília</p>
                    {!day && <p>Selecione um dia para consultar os horários.</p>}
                    {day && !slots.some((slot) => slot.barber) && <p>Nenhum horário disponível. Escolha outra data.</p>}
                    <div className="time-grid" role="group" aria-label="Horários">
                      {slots.map((slot) => <button key={slot.start} type="button" disabled={!slot.barber} aria-pressed={start === slot.start && Boolean(slot.barber)} onClick={() => { setStart(slot.start); setNotice('') }}>{timeLabel(slot.start)}</button>)}
                    </div>
                  </div>
                </div>}
                {step === 3 && <div className="booking-fields">
                  <label htmlFor="booking-name">Nome completo</label>
                  <input id="booking-name" autoComplete="name" value={client.name} maxLength={100} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} onChange={(event) => { setClient({ ...client, name: event.target.value }); setErrors({ ...errors, name: '' }) }} />
                  {errors.name && <p id="name-error" className="field-error" role="alert">{errors.name}</p>}
                  <label htmlFor="booking-phone">Telefone ou WhatsApp</label>
                  <input id="booking-phone" type="tel" autoComplete="tel-national" placeholder="(16) 99999-9999" value={client.phone} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : undefined} onChange={(event) => { setClient({ ...client, phone: phoneMask(event.target.value) }); setErrors({ ...errors, phone: '' }) }} />
                  {errors.phone && <p id="phone-error" className="field-error" role="alert">{errors.phone}</p>}
                  <label htmlFor="booking-notes">Observações <span>(opcional)</span></label>
                  <textarea id="booking-notes" rows={3} maxLength={300} value={client.notes} onChange={(event) => setClient({ ...client, notes: event.target.value })} />
                  <p className="subtle">Seus dados ficam nesta página durante a simulação. <a href="/privacidade/" target="_blank" rel="noopener">Política de Privacidade</a></p>
                </div>}
                {step === 4 && <>{summary}<dl className="booking-summary-list client-summary">
                  <div><dt>Nome</dt><dd>{client.name.trim()}</dd></div><div><dt>Telefone</dt><dd>{client.phone}</dd></div>
                  {client.notes.trim() && <div><dt>Observações</dt><dd>{client.notes.trim()}</dd></div>}
                </dl></>}
              </div>
              <div className="booking-actions">
                {step > 0 && <button type="button" className="button button--outline" disabled={saving} onClick={() => advance(step - 1)}>Voltar</button>}
                <button className="button button--primary" type="submit" disabled={saving || (step === 0 && !service) || (step === 1 && !professional) || (step === 2 && !active)}>
                  {step === 4 ? (saving ? 'Confirmando…' : 'Confirmar simulação') : 'Continuar'}
                </button>
              </div>
            </form>
          </>}
        </div>
        <aside className="booking-aside" aria-label="Resumo da seleção">
          <CalendarDays size={22} /><h3>Seu horário</h3>{summary}
          <p className="booking-disclaimer">Agendamento demonstrativo. A simulação serve para explorar a experiência e não gera uma reserva real.</p>
        </aside>
      </div>
    </div>
  </section>
}
