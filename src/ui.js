import { initTerminal } from './terminal.js'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const root = document.documentElement

export function initUI({ reduced }) {
  nav()
  menu()
  copying()
  download()
  live(reduced)
  keycaps()
  initTerminal({ reduced })
}

function nav() {
  const onScroll = () => root.classList.toggle('past-hero', scrollY > innerHeight * 0.45)
  addEventListener('scroll', onScroll, { passive: true })
  requestAnimationFrame(onScroll)
  new IntersectionObserver(([e]) => root.classList.toggle('at-download', e.isIntersecting || e.boundingClientRect.top < 0))
    .observe($('#download'))
}

function menu() {
  const dialog = $('#menu')
  $('.menu-btn').addEventListener('click', () => {
    dialog.showModal()
    dispatchEvent(new CustomEvent('menu', { detail: true }))
  })
  dialog.addEventListener('close', () => dispatchEvent(new CustomEvent('menu', { detail: false })))
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('a, .menu__close')) dialog.close()
  })
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers and plain http pages
    const t = Object.assign(document.createElement('textarea'), { value: text })
    t.style.cssText = 'position:fixed;opacity:0'
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

function copying() {
  const wire = (btn, text) => {
    const label = $('span', btn)
    const idle = label.textContent
    let timer
    btn.addEventListener('click', async () => {
      const ok = await copyText(text())
      label.textContent = ok ? 'Copied ✓' : 'Press Ctrl+C'
      btn.classList.toggle('ok', ok)
      clearTimeout(timer)
      timer = setTimeout(() => {
        label.textContent = idle
        btn.classList.remove('ok')
      }, 2400)
    })
  }
  for (const btn of $$('[data-copy]')) wire(btn, () => $('#' + btn.dataset.copy).textContent.trim())
  wire($('[data-copy-link]'), () => location.origin + location.pathname + '#download')
}

function download() {
  // iPads report themselves as Macs, so check for touch as well
  const ua = navigator.userAgent
  const handheld = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (handheld) $('.pc-note').hidden = false

  const btn = $('#iso')
  btn.addEventListener('click', () => {
    btn.classList.add('going')
    $('span', btn).textContent = 'Downloading… check your browser’s downloads'
    const step = $('#step-1')
    step.classList.add('is-current')
    step.setAttribute('aria-current', 'step')
  })
}

function live(reduced) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('live', e.isIntersecting)), { threshold: 0.2 })
  $$('[data-live]').forEach((el) => io.observe(el))
  if (reduced) return
  const btn = $('.motion-btn')
  btn.hidden = false
  btn.addEventListener('click', () => {
    const still = root.classList.toggle('still')
    btn.setAttribute('aria-pressed', still)
    $('span', btn).textContent = still ? 'Play animations' : 'Pause animations'
    $('use', btn).setAttribute('href', still ? '#i-play' : '#i-pause')
    dispatchEvent(new CustomEvent('still', { detail: still }))
  })
}

function keycaps() {
  // Touch and keyboard users get the same press that hover gives
  for (const b of $$('.deck button'))
    b.addEventListener('click', () => {
      b.classList.add('down')
      setTimeout(() => b.classList.remove('down'), 260)
    })
}
