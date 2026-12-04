import { openCapture } from './capture-engine.mjs'
import { bladeJourney } from './blade-journey.mjs'
import { config } from './config.mjs'
import { assemble } from './assemble.mjs'

const [mode, device = 'desktop'] = process.argv.slice(2)
if (!['survey', 'stills', 'pilot', 'video'].includes(mode) || !config.devices[device]) {
  throw new Error('Uso: node portfolio-assets/scripts/capture.mjs <survey|stills|pilot|video> <desktop|mobile>')
}
const capture = await openCapture(device, mode)
let result
try {
  await bladeJourney(capture)
  result = await capture.finish()
} finally {
  await capture.close()
}
if (mode === 'video' || mode === 'pilot') await assemble(result)
console.log(`${device} ${mode}: ${result.scenes.length} estados, ${result.checks.length} verificações, ${result.chapters.reduce((n, c) => n + c.frames, 0)} quadros`)
