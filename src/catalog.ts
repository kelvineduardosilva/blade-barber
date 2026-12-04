export const image = (file: string) => `/images/${file}.webp`

export const services = [
  { id: 'corte', name: 'Corte masculino', price: 50, duration: 40, photo: 'service-haircut', description: 'Corte personalizado, desenvolvido de acordo com seu estilo e suas características.' },
  { id: 'barba', name: 'Barba profissional', price: 35, duration: 30, photo: 'service-beard', description: 'Alinhamento, definição e acabamento profissional.' },
  { id: 'degrade', name: 'Corte degradê', price: 55, duration: 45, photo: 'service-fade', description: 'Transições precisas e acabamento detalhado.' },
  { id: 'combo', name: 'Corte + barba', price: 75, duration: 60, photo: 'service-haircut-beard', description: 'Uma experiência completa de cuidado masculino.' },
  { id: 'toalha', name: 'Barba com toalha quente', price: 45, duration: 40, photo: 'service-hot-towel', description: 'Relaxamento e cuidado com acabamento premium.' },
  { id: 'modelagem', name: 'Finalização e modelagem', price: 25, duration: 20, photo: 'service-styling', description: 'Textura, definição e acabamento para valorizar seu estilo.' },
]

export const barbers = [
  { id: 'rafael', name: 'Rafael', specialty: 'Cortes clássicos e contemporâneos', photo: 'barber-rafael' },
  { id: 'lucas', name: 'Lucas', specialty: 'Degradês, texturas e estilos modernos', photo: 'barber-lucas' },
  { id: 'andre', name: 'André', specialty: 'Barba, acabamento e toalha quente', photo: 'barber-andre' },
]

export const gallery = [
  { name: 'Textured crop', photo: 'gallery-textured-crop' },
  { name: 'Skin fade', photo: 'gallery-skin-fade' },
  { name: 'Slick back', photo: 'gallery-slick-back' },
  { name: 'Curly fade', photo: 'gallery-curly-fade' },
  { name: 'Clássico executivo', photo: 'gallery-classic' },
  { name: 'Buzz cut', photo: 'gallery-buzz-cut' },
]

export const hours = {
  weekdays: { open: 9 * 60, close: 19 * 60 },
  saturday: { open: 9 * 60, close: 17 * 60 },
  interval: 15,
}

export const business = {
  location: 'Ribeirão Preto — SP',
  map: 'https://maps.google.com/maps?q=Ribeir%C3%A3o%20Preto%2C%20SP%2C%20Brasil&t=m&z=12&output=embed',
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').trim(),
  privacyEmail: (import.meta.env.VITE_PRIVACY_EMAIL ?? '').trim(),
}

export const whatsappLink = (message: string) => /^55\d{10,11}$/.test(business.whatsapp)
  ? `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(message)}`
  : null

export const formatPrice = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
