import { createRoot } from 'react-dom/client'
import './styles.css'
import './booking.css'
import { App } from './App'

const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
const scrollKey = 'blade-page-position'
let savedScroll = 0
try {
  if (navigation?.type === 'reload') savedScroll = Number(sessionStorage.getItem(scrollKey))
} catch { /* Browser-managed restoration remains available if storage is blocked. */ }
const restoredScroll = Number.isFinite(savedScroll) && savedScroll > 0 ? savedScroll : null

if (restoredScroll !== null) history.scrollRestoration = 'manual'

function rememberPosition() {
  try { sessionStorage.setItem(scrollKey, String(window.scrollY)) } catch { /* Storage is optional. */ }
}

let scrollTimer = 0
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimer)
  scrollTimer = window.setTimeout(rememberPosition, 120)
}, { passive: true })
window.addEventListener('pagehide', rememberPosition)

createRoot(document.getElementById('root')!).render(<App restoredScroll={restoredScroll} />)
