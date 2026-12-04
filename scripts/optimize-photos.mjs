import { mkdir, access, rename } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import sharp from 'sharp'

const photos = [
  ['Aparador Elétrico em Luz Âmbar', 'hero/desktop/hero-machine-front-desktop'],
  ['Aparador Bronze em Perspectiva Dramática', 'hero/desktop/hero-machine-side-desktop'],
  ['Aparador Premium em Close Cinematográfico', 'hero/desktop/hero-machine-close-desktop'],
  ['Lâmina Metálica de Aparador em Close Macro', 'hero/desktop/hero-blade-macro-desktop'],
  ['Corte Fade em Barbearia Sofisticada', 'hero/desktop/hero-haircut-desktop'],
  ['Retrato Cinematográfico de Barbeiro Confiante', 'hero/desktop/hero-result-desktop'],
  ['Máquina de Corte Premium em Metal Escovado', 'hero/mobile/hero-machine-front-mobile'],
  ['Máquina de corte premium em iluminação âmbar', 'hero/mobile/hero-machine-side-mobile'],
  ['Aparador Premium em Preto e Cobre', 'hero/mobile/hero-machine-close-mobile'],
  ['Lâmina Dourada em Close Cinematográfico', 'hero/mobile/hero-blade-macro-mobile'],
  ['Corte Fade com Máquina Profissional', 'hero/mobile/hero-haircut-mobile'],
  ['Retrato Cinematográfico no Estúdio de Barbearia', 'hero/mobile/hero-result-mobile'],
  ['Aparador Preto com Detalhes em Cobre', 'hero/elements/hero-machine-transparent'],
  ['Abstrato em sombras e âmbar', 'hero/elements/hero-cinematic-background'],
  ['Barbearia Luxuosa em Luz Âmbar', 'ambientes/barbershop-interior'],
  ['Recepção Luxuosa de Barbearia Moderna', 'ambientes/barbershop-reception'],
  ['Estação de Barbearia em Luz Âmbar', 'ambientes/barbershop-station'],
  ['Fachada de Barbearia Moderna ao Entardecer', 'ambientes/barbershop-facade'],
  ['Corte Clássico na Barbearia Aconchegante', 'servicos/service-haircut'],
  ['Barbearia Cinematográfica_ Precisão na Barba', 'servicos/service-beard'],
  ['Corte clássico sob luz dourada', 'servicos/service-fade'],
  ['Retrato elegante na barbearia 恒一', 'servicos/service-haircut-beard'],
  ['Barbearia_ Ritual da Toalha Quente', 'servicos/service-hot-towel'],
  ['Barbeiro Aperfeiçoando Corte Masculino', 'servicos/service-styling'],
  ['Retrato masculino com cabelo texturizado e barba aparada', 'galeria/gallery-textured-crop'],
  ['Retrato Masculino com Luz Âmbar Dramática', 'galeria/gallery-skin-fade'],
  ['Retrato Masculino com Barba e Cabelo Penteado', 'galeria/gallery-slick-back'],
  ['Retrato masculino com iluminação dramática', 'galeria/gallery-curly-fade'],
  ['Retrato masculino em luz âmbar', 'galeria/gallery-classic'],
  ['Retrato Masculino em Luz Cinematográfica', 'galeria/gallery-buzz-cut'],
  ['Barbeiro tatuado em estúdio moderno', 'equipe/barber-rafael'],
  ['Barbeiro de Barba e Estilo', 'equipe/barber-lucas'],
  ['Barbeiro Estiloso com Avental de Couro', 'equipe/barber-andre'],
  ['Barbeiros em Destaque no Salão Moderno', 'equipe/barber-team'],
  ['Kit de Barbearia em Tons Âmbar', 'detalhes/detail-tools'],
  ['Natureza-morta de cuidados masculinos aquecida', 'detalhes/detail-products'],
  ['Cadeira de barbeiro em couro preto', 'detalhes/detail-chair'],
  ['Cadeira Luxuosa no Barbeiro Cinematográfico', 'banners/booking-banner'],
]

const outputRoot = 'public/images'
const sources = []

async function findSource(original, destination) {
  try {
    const file = `${original}.png`
    await access(file)
    return file
  } catch {
    return join('.photo-originals', `${basename(destination)}.png`)
  }
}

for (const [original, destination] of photos) {
  const output = `${outputRoot}/${destination}.webp`
  const source = await findSource(original, destination)
  sources.push({ source, destination })
  const clipper = destination.endsWith('-transparent')
  const photo = sharp(source)
  await mkdir(dirname(output), { recursive: true })
  const width = destination.startsWith('hero/') ? 1680 : destination.startsWith('banners/') ? 1920 : 1440
  const result = await photo.resize({ width, withoutEnlargement: true })
    .webp({ quality: clipper ? 90 : 87, alphaQuality: 100, effort: 5 }).toFile(output)
  if (clipper) {
    const { channels } = await sharp(output).stats()
    if (channels[3]?.min !== 0 || channels[3]?.max !== 255) throw new Error('O recorte deve ter transparência e pixels opacos.')
  }
  console.log(`${destination} ${result.width}x${result.height} ${Math.round(result.size / 1024)} KB`)
}

if (process.argv.includes('--archive')) {
  await mkdir('.photo-originals', { recursive: true })
  for (const { source, destination } of sources) {
    if (dirname(source) === '.') await rename(source, join('.photo-originals', `${basename(destination)}.png`))
  }
}
