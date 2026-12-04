import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { executable } from './config.mjs'

export function startTool(name, args, { pipe = false, quiet = false } = {}) {
  const child = spawn(executable(name), args, {
    windowsHide: true,
    stdio: [pipe ? 'pipe' : 'ignore', quiet ? 'pipe' : 'inherit', 'pipe'],
  })
  let errors = '', stdout = ''
  child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-24000) })
  child.stdout?.on('data', chunk => { stdout += chunk })
  child.stdin?.on('error', () => {})
  const result = once(child, 'close').then(([code, signal]) => {
    if (code !== 0) throw new Error(`${name} ${code ?? signal}: ${errors}`)
    return { stdout, stderr: errors }
  })
  result.catch(() => {})
  return {
    async write(data) {
      if (child.stdin.destroyed) {
        await result
        throw new Error(`${name}: entrada fechada`)
      }
      if (!child.stdin.write(data)) {
        await Promise.race([once(child.stdin, 'drain'), result])
      }
    },
    async finish() { child.stdin?.end(); return result },
    cancel() { child.kill() },
  }
}

export async function runTool(name, args, options) {
  return startTool(name, args, options).finish()
}
