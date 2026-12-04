import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'

const defaultOutput = fileURLToPath(new URL('../', import.meta.url))
export const output = resolve(process.env.PORTFOLIO_OUTPUT || defaultOutput)
const reference = resolve(dirname(resolve(defaultOutput, '..')), 'brasa-steak/portfolio-assets/scripts/tools')
export function executable(name) {
  const shared = resolve(reference, name, 'package', name + '.exe')
  return process.env[name.toUpperCase() + '_PATH'] || (existsSync(shared) ? shared : name)
}

export const config = {
  project: process.env.PORTFOLIO_PROJECT || 'blade',
  url: process.env.PORTFOLIO_URL || 'http://127.0.0.1:4196/',
  browser: process.env.PORTFOLIO_BROWSER || (process.platform === 'win32' ? 'chrome' : 'chromium'),
  locale: 'pt-BR',
  timezone: 'America/Sao_Paulo',
  epoch: process.env.PORTFOLIO_EPOCH || '2026-12-04T14:07:00-03:00',
  fps: Number(process.env.PORTFOLIO_FPS || 30),
  crf: Number(process.env.PORTFOLIO_CRF || 17),
  pace: Number(process.env.PORTFOLIO_PACE || 1),
  scrollSpeed: Number(process.env.PORTFOLIO_SCROLL_SPEED || 680),
  devices: {
    desktop: { width: 1920, height: 1080, stillScale: 2, videoScale: 1, mobile: false },
    mobile: { width: 390, height: 844, stillScale: 3, videoScale: 3, mobile: true },
  },
}
