import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { breathe } from './yield.js'

const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]

export async function initMotion(root) {
  gsap.registerPlugin(ScrollTrigger, SplitText)
  ScrollTrigger.config({ ignoreMobileResize: true })

  const lenis = smoothScroll()
  for (const step of [heroText, () => dayAndNight(root), () => marquee(lenis), reveals, magnets]) {
    step()
    await breathe()
  }
  stage(root)
}

function smoothScroll() {
  const lenis = new Lenis({ autoRaf: false, lerp: 0.11 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
    const el = document.querySelector(a.hash)
    if (!el) return
    e.preventDefault()
    lenis.start()
    const far = Math.abs(el.getBoundingClientRect().top) / innerHeight
    lenis.scrollTo(a.hash === '#top' ? 0 : el, {
      duration: Math.min(2.4, 1 + far * 0.08),
      easing: (t) => 1 - Math.pow(1 - t, 4),
      onComplete: () => {
        el.setAttribute('tabindex', '-1')
        el.focus({ preventScroll: true })
      },
    })
    history.pushState(null, '', a.hash)
  })
  addEventListener('menu', (e) => (e.detail ? lenis.stop() : lenis.start()))
  return lenis
}

function heroText() {
  gsap
    .timeline({ defaults: { ease: 'power2.in' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=75%', scrub: 0.5 } })
    .to('.hero__cta', { y: -50, autoAlpha: 0, duration: 0.5 }, 0)
    .to('.hero h1', { y: '-42vh', duration: 1 }, 0)
    .to('.hero h1', { autoAlpha: 0, duration: 0.55 }, 0.4)
    .to('.hero__crystal', { opacity: 0, duration: 0.4 }, 0.1) // only the still image; the 3D crystal carries on

  gsap.fromTo('.hero__caption', { autoAlpha: 0, y: 70 }, {
    autoAlpha: 1, y: 0, ease: 'power3.out',
    scrollTrigger: { trigger: '.hero', start: '62% bottom', end: '76% bottom', scrub: 0.5 },
  })

  gsap
    .timeline({ scrollTrigger: { trigger: '.merge', start: 'top 55%', end: 'bottom bottom', scrub: 0.5 } })
    .from('.merge__a', { y: 160, autoAlpha: 0, duration: 0.12, ease: 'power3.out' }, 0.02)
    .to('.merge__a', { y: -80, autoAlpha: 0, duration: 0.1, ease: 'power2.in' }, 0.5)
    .fromTo('.merge__b', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.12, ease: 'power3.out' }, 0.8)
    .to({}, { duration: 0.08 })
}

function dayAndNight(root) {
  const theme = $('meta[name="theme-color"]')
  const isDay = (day) => {
    root.classList.toggle('is-day', day)
    theme.content = day ? '#F4F3EF' : '#07080D'
  }
  // dawn
  gsap
    .timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: '.dawn', start: 'top 60%', end: 'bottom bottom', scrub: true } })
    .fromTo('.sun', { yPercent: 0 }, { yPercent: -72, duration: 1 }, 0)
    .fromTo('.sun', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0)
    .fromTo('.daylight', { opacity: 0 }, { opacity: 1, duration: 0.42, immediateRender: false }, 0.5)
    .to('.dawn', { color: '#14151C', duration: 0.1 }, 0.47)
    .to('.sun', { opacity: 0, duration: 0.3 }, 0.82)
  // dusk
  gsap
    .timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: '.dusk', start: 'top top', end: 'bottom 85%', scrub: true } })
    .fromTo('.daylight', { opacity: 1 }, { opacity: 0, duration: 1, immediateRender: false }, 0)
    .fromTo('.dusk', { color: '#14151C' }, { color: '#FFFFFF', duration: 0.5 }, 0.22)
    .fromTo('.dusk p', { scale: 0.86 }, { scale: 1.04, duration: 1.1 }, 0)

  ScrollTrigger.create({ trigger: '.dawn', start: 'center 40%', endTrigger: '.dusk', end: 'center 60%', onToggle: (s) => isDay(s.isActive) })
}

function marquee(lenis) {
  const track = $('.marquee__t')
  const w = () => track.scrollWidth / 4
  let width = w(), x = 0, dir = -1, boost = 0, on = false, still = false
  ScrollTrigger.addEventListener('refresh', () => (width = w()))
  ScrollTrigger.create({ trigger: '.dawn', start: 'top bottom', end: 'bottom top', onToggle: (s) => (on = s.isActive) })
  addEventListener('still', (e) => (still = e.detail))
  gsap.ticker.add((_, dt) => {
    if (!on) return
    if (lenis.velocity) dir = lenis.velocity > 0 ? -1 : 1
    boost += (Math.min(Math.abs(lenis.velocity), 60) - boost) * 0.08
    x = gsap.utils.wrap(-width, 0, x + dir * ((still ? 0 : 0.055) * innerWidth * Math.min(dt, 50) * 0.001 + boost * 0.35))
    track.style.transform = `translate3d(${x}px,0,0)`
  })
}

function reveals() {
  document.fonts.ready.then(async () => {
    for (const h of $$('[data-split], .dl__title, .next h2, .faq h2')) {
      await breathe()
      SplitText.create(h, {
        type: 'lines', mask: 'lines', linesClass: 'split', autoSplit: true,
        onSplit(self) {
          self.masks.forEach((m) => m.classList.add('split-mask'))
          return gsap.from(self.lines, { yPercent: 115, rotate: 2, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 86%', once: true } })
        },
      })
    }
    await breathe()
    ScrollTrigger.refresh()
  })

  const batch = (sel, vars) => {
    gsap.set(sel, { y: 70, opacity: 0 })
    ScrollTrigger.batch(sel, { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity', ...vars }) })
  }
  batch('.tile')
  batch('.cmds li, .console')
  batch('.step, .req')

  gsap.fromTo('.deck__in', { rotateX: 42, y: 90 }, { rotateX: 7, y: 0, ease: 'power2.out', scrollTrigger: { trigger: '.deck', start: 'top 95%', end: 'top 30%', scrub: 0.6 } })
  gsap.from('.foot__word', { yPercent: 55, ease: 'power2.out', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } })
}

function magnets() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  for (const el of $$('[data-magnet]')) {
    const pull = el.id === 'iso' ? 0.12 : 0.3
    const inner = el.querySelector(':scope > span')
    const to = (t, k) => [gsap.quickTo(t, 'x', { duration: 0.9, ease: 'elastic.out(1,0.45)' }), gsap.quickTo(t, 'y', { duration: 0.9, ease: 'elastic.out(1,0.45)' }), k]
    const parts = [to(el, pull), ...(inner ? [to(inner, pull * 0.5)] : [])]
    let box
    el.addEventListener('pointerenter', () => (box = el.getBoundingClientRect()))
    el.addEventListener('pointermove', (e) => {
      if (!box) return
      const dx = e.clientX - box.left - box.width / 2, dy = e.clientY - box.top - box.height / 2
      for (const [x, y, k] of parts) x(dx * k), y(dy * k)
    })
    el.addEventListener('pointerleave', () => {
      for (const [x, y] of parts) x(0), y(0)
    })
  }
}

// Three.js arrives after the page is usable. Phones wait for the first touch or scroll; until then they see the still image.
function stage(root) {
  const phone = matchMedia('(max-width: 760px), (pointer: coarse)').matches
  let started = false
  const start = () => {
    if (started) return
    started = true
    import('./stage/index.js').then((m) => m.createStage({ root, phone, ticker: gsap.ticker })).catch((err) => console.warn('3D is off:', err))
  }
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300))
  const early = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll']
  early.forEach((n) => addEventListener(n, start, { once: true, passive: true }))
  if (!phone) document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true })
}
