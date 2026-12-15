import { initRelease } from './release.js'
import { initUI } from './ui.js'
import { breathe } from './yield.js'

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

async function boot() {
  await breathe()
  // A few pieces at a time, so no single task blocks the page
  const pieces = [...document.querySelectorAll('main > :not(.hero), .foot, .tile, .download .wrap > *, .deck li')]
  for (let i = 0; i < pieces.length; i += 2) {
    pieces[i].classList.add('ready')
    pieces[i + 1]?.classList.add('ready')
    void pieces[i].offsetHeight
    await breathe()
  }
  root.classList.remove('boot')
  clearTimeout(window.bootTimer)
  initUI({ reduced: reduced.matches })
  initRelease()
  await breathe()
  restorePlace()
  // Without motion the page keeps its static layout: plain backgrounds and images, no 3D.
  if (!reduced.matches) await (await import('./motion.js')).initMotion(root)
}

// The page is short while it boots, so the browser cannot return to the old place by itself
const KEY = 'scroll:' + location.pathname
history.scrollRestoration = 'manual'
addEventListener('pagehide', () => sessionStorage.setItem(KEY, scrollY))
function restorePlace() {
  const kind = performance.getEntriesByType('navigation')[0]?.type
  const y = +sessionStorage.getItem(KEY)
  if (kind !== 'navigate' && y) scrollTo({ top: y, behavior: 'instant' })
  else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
}

boot().catch((err) => {
  console.error(err)
  window.plain()
})
reduced.addEventListener('change', () => location.reload())
