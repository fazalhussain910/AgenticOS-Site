import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, AdditiveBlending, Color, CubeCamera, HalfFloatType, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshBasicMaterial, PerspectiveCamera, Points, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader,
  WebGLCubeRenderTarget, WebGLRenderer, NoToneMapping,
} from 'three'
import { createBloom } from './bloom.js'
import { createCards } from './cards.js'
import { createCrystal } from './crystal.js'
import { createLaptop } from './laptop.js'
import { breathe } from '../yield.js'
import { clamp01, damp, glow, inOut, mix, outBack, outCubic, span } from './util.js'

const NIGHT = '#07080d'
const CAM_Z = 14, FOV = 30
const VIEW_H = 2 * CAM_Z * Math.tan((FOV / 2) * (Math.PI / 180))
const MAX_PIXELS = 4.2e6 // keeps 4K screens affordable on integrated graphics

/** One renderer, one canvas, three scenes-in-one: hero, cards, download. */
export async function createStage({ root, phone, ticker }) {
  const canvas = document.getElementById('gl')
  const renderer = new WebGLRenderer({ canvas, antialias: phone, powerPreference: 'high-performance', stencil: false })
  renderer.toneMapping = NoToneMapping
  renderer.debug.checkShaderErrors = import.meta.env.DEV // the check blocks the page while shaders compile
  renderer.setClearColor(NIGHT, 1)

  const scene = new Scene()
  scene.background = new Color(NIGHT)
  const camera = new PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAM_Z

  await breathe()
  const env = await studio(renderer)
  await breathe()

  const desktop = await new TextureLoader().loadAsync('/img/desktop.webp')
  desktop.colorSpace = SRGBColorSpace
  desktop.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const crystal = createCrystal(env)
  await breathe()
  const laptop = createLaptop(desktop, env)
  await breathe()
  const cards = createCards(desktop.anisotropy, env)
  const dust = particles(phone ? 60 : 190)
  const aura = [glow('#5c6cf0', 9), glow('#3dd6f5', 5)]
  scene.add(crystal.group, laptop.group, cards.group, dust.points, ...aura)

  // ---- bloom (computers only) ----
  let composer = phone ? null : createBloom(renderer, scene, camera)

  // ---- layout ----
  const el = {
    hero: document.querySelector('.hero'), heroBox: document.querySelector('.hero__crystal'),
    merge: document.querySelector('.merge'), dl: document.querySelector('.dl__crystal'),
  }
  let vw = 0, vh = 0, aspect = 1, viewW = 1, quality = 1, box = { x: 0, y: 0, s: 1 }
  function resize(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!force && w === vw && h === vh) return
    vw = w
    vh = h
    aspect = w / h
    viewW = VIEW_H * aspect
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    const dpr = Math.min(devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / (w * h))) * quality
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    composer?.resize()
    const pin = el.heroBox.parentElement.getBoundingClientRect(), r = el.heroBox.getBoundingClientRect()
    box = toWorld(r.left + r.width / 2, r.top - pin.top + r.height / 2, r.height)
  }
  const toWorld = (cx, cy, h) => ({ x: (cx / vw - 0.5) * viewW, y: (0.5 - cy / vh) * VIEW_H, s: (h / vh) * VIEW_H })
  new ResizeObserver(() => resize()).observe(canvas)
  resize(true)

  // ---- input ----
  const mouse = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = (e.clientY / innerHeight) * 2 - 1
  }, { passive: true })

  // ---- acts ----
  const smooth = { hero: null, merge: null }
  let time = 0

  /** 0..1 through a pinned section, plus how far its pin has been pushed off screen (in world units) */
  function pinned(section, name, dt) {
    const r = section.getBoundingClientRect(), travel = r.height - innerHeight
    const raw = clamp01(-r.top / travel)
    smooth[name] = smooth[name] === null || Math.abs(smooth[name] - raw) > 0.3 ? raw : damp(smooth[name], raw, 14, dt)
    const push = r.top > 0 ? -r.top : Math.max(0, -r.top - travel)
    return { p: smooth[name], near: clamp01(1 - r.top / innerHeight), y: (push / vh) * VIEW_H, on: r.top < innerHeight && r.bottom > 0 }
  }

  function spin(amount = 1) {
    crystal.group.rotation.set(tilt.y * 0.35 + Math.sin(time * 0.7) * 0.07, Math.sin(time * 0.45) * 0.55 * amount + tilt.x * 0.5, Math.sin(time * 0.5) * 0.03)
  }

  function hero(dt) {
    const { p, y, on } = pinned(el.hero, 'hero', dt)
    laptop.group.visible = on
    if (!on) return false
    const portrait = aspect < 0.85

    // the crystal hovers, then drops into the opening screen
    const lift = inOut(span(p, 0.02, 0.3)), dive = inOut(span(p, 0.36, 0.58))
    const bob = Math.sin(time * 0.9) * 0.08 * (1 - dive)
    const size = box.s * 0.74
    crystal.group.position.set(box.x, mix(mix(box.y, 1.9, lift), -0.35, dive) + bob + y, mix(0, 0.6, lift) - dive * 0.6)
    crystal.group.scale.setScalar(mix(mix(size, Math.min(size * 0.5, 2.1), lift), 0.6, dive))
    spin()
    crystal.group.rotation.y += lift * Math.PI * 2
    crystal.opacity(1 - span(p, 0.5, 0.57))
    crystal.flash(span(p, 0.42, 0.54) * 0.7)
    const a = 1 - dive
    aura[0].position.set(crystal.group.position.x - 0.4, crystal.group.position.y, -2)
    aura[1].position.set(crystal.group.position.x + 0.8, crystal.group.position.y - 0.3, -1.9)
    aura[0].scale.setScalar(box.s * 1.8 * (1 - lift * 0.35))
    aura[1].scale.setScalar(box.s * 1.2 * (1 - lift * 0.35))
    aura[0].material.opacity = 0.2 * a
    aura[1].material.opacity = 0.06 * a

    // the laptop rises, opens, lights up, then comes closer
    const rise = outCubic(span(p, 0.06, 0.34)), open = inOut(span(p, 0.32, 0.6)), lit = span(p, 0.5, 0.66), near = inOut(span(p, 0.58, 0.9))
    const fit = Math.min(1, (viewW * 0.9) / laptop.size.W)
    const g = laptop.group
    g.scale.setScalar(fit * mix(0.82, portrait ? 1.02 : 1.16, near))
    g.position.set(0, mix(-7.4, -1.75, rise) + mix(0, portrait ? 0.4 : -1.5, near) + y, mix(-1, 0.4, near))
    g.rotation.set(mix(0.62, 0.11, Math.max(open * 0.75, near)) + tilt.y * 0.05, mix(-0.5, 0, outCubic(span(p, 0.1, 0.62))) + tilt.x * 0.09, 0)
    laptop.set(open, outCubic(lit))
    dust.points.position.y = y * 0.6
    return true
  }

  function merge(dt) {
    const { p, y, near, on } = pinned(el.merge, 'merge', dt)
    cards.group.visible = on
    if (!on) return false
    const portrait = aspect < 0.85
    const enter = span(near, 0.35, 1) * 0.6 + span(p, 0, 0.1) * 0.4, fly = inOut(span(p, 0.5, 0.68)), born = outBack(span(p, 0.66, 0.8))
    cards.group.position.y = y
    const scale = portrait ? Math.min(0.61, viewW / 5.4) : Math.min(1, viewW / 9.4)
    const gap = Math.min(3.1, viewW * 0.3)
    cards.three.forEach((c, i) => {
      const k = i - 1
      const e = outCubic(clamp01(enter * 1.5 - i * 0.25))
      const turn = inOut(span(p, 0.14 + i * 0.05, 0.42 + i * 0.05))
      const bob = Math.sin(time * 0.9 + i * 1.9) * 0.07 * (1 - fly)
      const hx = portrait ? k * viewW * 0.17 : k * gap
      const hy = portrait ? -0.52 - k * 1.3 : -0.75 - Math.abs(k) * -0.12
      c.position.set(mix(hx, 0, fly), mix(mix(hy - 5, hy, e), 0, fly) + bob, mix(portrait ? k * 0.3 : -Math.abs(k) * 0.5, -0.1 * i, fly) + Math.sin(fly * Math.PI) * 1.2)
      c.rotation.set(mix(0.5, 0, e) + tilt.y * 0.12, -k * 0.32 * (1 - fly) + turn * Math.PI * 2 + fly * Math.PI * 2 + tilt.x * 0.2, -k * 0.05 * (1 - fly))
      c.scale.setScalar(scale * mix(1, 0.8, span(p, 0.64, 0.7)))
      c.visible = p < 0.7
    })
    const one = cards.one
    one.visible = p > 0.655
    one.scale.setScalar(Math.max(0.001, born) * (portrait ? 1.1 : 1.45))
    one.position.set(0, portrait ? 0.4 : 0.35, 0.2)
    one.rotation.set(tilt.y * 0.22 + Math.sin(time * 0.8) * 0.04, (1 - outCubic(span(p, 0.64, 0.88))) * -Math.PI * 1.5 + tilt.x * 0.35 + Math.sin(time * 0.6) * 0.12, 0)
    const burst = Math.sin(span(p, 0.6, 0.78) * Math.PI)
    cards.halos[0].material.opacity = span(p, 0.6, 0.72) * 0.5 + burst * 0.4
    cards.halos[1].material.opacity = span(p, 0.6, 0.72) * 0.25 + burst * 0.6
    cards.halos[0].scale.setScalar(10 + burst * 5)
    dust.points.position.y = y * 0.6
    return true
  }

  function download() {
    const r = el.dl.getBoundingClientRect()
    if (r.bottom < -60 || r.top > innerHeight + 60) return false
    const w = toWorld(r.left + r.width / 2, r.top + r.height / 2, r.height)
    const come = outCubic(span(r.top / innerHeight, 0.95, 0.15))
    crystal.group.position.set(w.x, w.y + Math.sin(time * 0.9) * 0.06, 0)
    crystal.group.scale.setScalar(w.s * 0.78 * mix(0.6, 1, come))
    spin(0.8)
    crystal.group.rotation.y += (1 - come) * -Math.PI * 1.5
    crystal.opacity(1)
    crystal.flash(0)
    aura[0].position.set(w.x - 0.4, w.y, -2)
    aura[1].position.set(w.x + 0.7, w.y - 0.3, -1.9)
    aura[0].scale.setScalar(w.s * 2.4)
    aura[1].scale.setScalar(w.s * 1.3)
    aura[0].material.opacity = 0.22
    aura[1].material.opacity = 0.07
    dust.points.position.y = w.y * 0.5
    return true
  }

  // ---- only draw while a 3D section is on screen ----
  const seen = new Set()
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)))
    root.classList.toggle('gl-idle', !seen.size)
  }, { rootMargin: '10% 0px' })
  ;[el.hero, el.merge, el.dl].forEach((n) => io.observe(n))

  // ---- if the computer cannot keep up, give up extras first and sharpness last ----
  // Each step must really help. If it does not, something else is slow, so it is undone.
  const steps = composer
    ? [
        [() => composer.set({ glow: false }), () => composer.set({ glow: true })],
        [() => composer.set({ samples: 2 }), () => composer.set({ samples: 4 })],
        [() => (quality = 0.85), () => (quality = 1)],
      ]
    : [[() => (quality = 0.85), () => (quality = 1)]]
  let step = 0, sum = 0, count = 0, before = 0, settled = false
  function watchSpeed(ms) {
    // A pane in the background is slowed down by the browser itself; that says nothing about the computer
    if (settled || ms > 120 || !document.hasFocus()) return
    sum += ms
    if (++count < 90) return
    const average = sum / count
    sum = count = 0
    if (before && average > before * 0.9) {
      steps[step - 1][1]()
      settled = true
    } else if (average > 22 && step < steps.length) {
      before = average
      steps[step++][0]()
    } else {
      settled = before > 0 && step === steps.length
      before = 0
      return
    }
    resize(true)
  }

  function frame(_, ms) {
    if (!seen.size || document.hidden) return
    const dt = Math.min(ms, 50) / 1000
    time += dt
    tilt.x = damp(tilt.x, mouse.x, 4, dt)
    tilt.y = damp(tilt.y, mouse.y, 4, dt)
    const h = hero(dt), m = merge(dt)
    const d = !h && download()
    if (!h && !d) crystal.group.visible = false
    aura[0].visible = aura[1].visible = h || d
    if (!h && !m && !d) return
    dust.tick(time)
    composer ? composer.render() : renderer.render(scene, camera)
    watchSpeed(ms)
  }

  // Compile every shader before showing anything, so the first scroll does not stutter
  crystal.group.visible = laptop.group.visible = cards.group.visible = true
  await breathe()
  renderer.setRenderTarget(composer?.scene ?? null) // shaders differ per target, so compile for the right one
  await renderer.compileAsync(scene, camera)
  await composer?.compile()
  renderer.setRenderTarget(null)
  for (const t of [desktop, ...cards.textures]) {
    if (t.image) renderer.initTexture(t)
    await breathe()
  }
  frame(0, 16)
  ticker.add(frame)
  root.classList.add('gl-on')
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    ticker.remove(frame)
    root.classList.remove('gl-on')
  })
  if (import.meta.env.DEV) window.__stage = { renderer, get quality() { return quality }, get step() { return step }, scene, time: (t) => (time = t) }
}

/** A small dark photo studio: soft boxes that the glass and metal reflect */
async function studio(renderer) {
  const s = new Scene()
  s.add(new Mesh(new SphereGeometry(20, 16, 12), new MeshBasicMaterial({ color: '#05060c', side: BackSide })))
  const box = (color, power, x, y, z, w, h) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  box('#ffffff', 3.2, -7, 7, 6, 6, 1.6)
  box('#ffffff', 2.4, 8, 5, 3, 1.1, 8)
  box('#dff8ff', 2, 0, 10, -2, 9, 2.5)
  box('#3dd6f5', 1.8, 9, -2, -6, 5, 7)
  box('#5c6cf0', 2.2, -9, -1, -5, 5, 8)
  box('#8fa0ff', 1.6, -4, -8, 5, 8, 2)
  box('#ffffff', 2.6, -2, 1, -10, 1, 9)
  box('#3dd6f5', 1.4, 4, 3, -9, 2, 6)
  box('#ffffff', 1.2, 3, -2, 11, 3, 1)
  const rt = new WebGLCubeRenderTarget(512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
  const cam = new CubeCamera(0.1, 50, rt)
  renderer.setRenderTarget(rt)
  await renderer.compileAsync(s, cam.children[0])
  renderer.setRenderTarget(null)
  cam.update(renderer, s)
  s.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  return rt.texture
}

/** Slow dust, moved on the graphics card */
function particles(n) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    pos.set([(Math.random() - 0.5) * 20, (Math.random() - 0.5) * 11, -2 - Math.random() * 8], i * 3)
    seed[i] = Math.random()
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('seed', new BufferAttribute(seed, 1))
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute float seed; uniform float t, px; varying float a; varying float s;
      void main() { vec3 p = position; s = seed;
        p.x += sin(t * .12 + seed * 40.) * .8; p.y += mod(t * (.04 + seed * .1) + seed * 11. + 5.5, 11.) - 5.5 - position.y * .6;
        a = (.25 + .75 * pow(.5 + .5 * sin(t * (.4 + seed) + seed * 60.), 2.)) * smoothstep(5.5, 3.5, abs(p.y));
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = (1.6 + seed * 3.4) * px * 14. / -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying float a; varying float s; void main() { float d = length(gl_PointCoord - .5); 
        gl_FragColor = vec4(mix(vec3(.36,.42,.94), vec3(.24,.84,.96), step(.5, s)), a * smoothstep(.5, .05, d) * .8); }`,
  })
  const points = new Points(g, m)
  points.frustumCulled = false
  return { points, tick: (t) => { m.uniforms.t.value = t; m.uniforms.px.value = Math.min(devicePixelRatio, 1.5) } }
}
