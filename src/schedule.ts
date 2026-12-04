import { barbers, hours } from './catalog'

export type Slot = { day: string; start: number; duration: number; barber: string }
const storageKey = 'blade-demo-occupancy-v1'
let sessionSlots: Slot[] = []

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function saoPaulo(now = new Date()) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) }
}

export const dateKey = (date: Date) => date.toISOString().slice(0, 10)
export const toDate = (day: string) => new Date(`${day}T12:00:00Z`)
export const formatDay = (day: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(toDate(day))
export const timeLabel = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
export const phoneMask = (input: string) => {
  const digits = input.replace(/\D/g, '').slice(0, 11)
  if (digits.length < 3) return digits.length ? `(${digits}` : ''
  const number = digits.slice(2)
  const split = digits.length === 11 || number.startsWith('9') ? 5 : 4
  return `(${digits.slice(0, 2)}) ${number.slice(0, split)}${number.length > split ? `-${number.slice(split)}` : ''}`
}

function validSlot(value: unknown): value is Slot {
  if (!value || typeof value !== 'object') return false
  const slot = value as Slot
  return /^\d{4}-\d{2}-\d{2}$/.test(slot.day) && Number.isInteger(slot.start) && slot.start >= 0 && slot.start < 1440
    && Number.isInteger(slot.duration) && slot.duration > 0 && slot.duration <= 60
    && barbers.some(({ id }) => id === slot.barber)
}

function savedSlots(): Slot[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(data) ? data.filter(validSlot) : []
  } catch {
    return []
  }
}

export function clearSimulations() {
  sessionSlots = []
  try { localStorage.removeItem(storageKey) } catch { /* Storage can be blocked by the browser. */ }
}

export function availability(day: string, duration: number, selection: string, now = saoPaulo()) {
  const date = toDate(day)
  const weekday = date.getUTCDay()
  if (day < now.day || !weekday || !duration) return []
  const { open, close } = weekday === 6 ? hours.saturday : hours.weekdays
  const candidates = barbers.filter(({ id }) => selection === 'any' || selection === id)
  const seed = date.getUTCDate()
  const demoSlots = barbers.flatMap(({ id }, index) => [
    { day, barber: id, start: 600 + ((seed + index) % 4) * 30, duration: 45 },
    { day, barber: id, start: 840 + ((seed + 2 * index) % 3) * 30, duration: 45 },
  ])
  const busy = [...demoSlots, ...savedSlots(), ...sessionSlots].filter((slot) => slot.day === day)
  return Array.from({ length: Math.floor((close - open - duration) / hours.interval) + 1 }, (_, index) => {
    const start = open + index * hours.interval
    const barber = day === now.day && start <= now.minute ? undefined : candidates.find(({ id }) =>
      busy.every((slot) => slot.barber !== id || start >= slot.start + slot.duration || start + duration <= slot.start),
    )?.id
    return { start, barber }
  })
}

export async function reserveDemo(day: string, start: number, duration: number, selection: string) {
  const commit = () => {
    const barber = availability(day, duration, selection).find((slot) => slot.start === start)?.barber
    if (!barber) return null
    const slot = { day, start, duration, barber }
    try {
      const future = savedSlots().filter((entry) => entry.day >= saoPaulo().day)
      localStorage.setItem(storageKey, JSON.stringify([...future, slot]))
    } catch {
      sessionSlots.push(slot)
    }
    return { ...slot, code: `BL-${crypto.randomUUID().slice(0, 8).toUpperCase()}` }
  }
  return navigator.locks ? navigator.locks.request(storageKey, commit) : commit()
}
