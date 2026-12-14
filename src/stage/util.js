import { CanvasTexture, ExtrudeGeometry, Shape, Sprite, SpriteMaterial, AdditiveBlending, SRGBColorSpace, Color } from 'three'

export const clamp01 = (t) => Math.min(1, Math.max(0, t))
export const mix = (a, b, t) => a + (b - a) * t
/** progress of t through the window a..b */
export const span = (t, a, b) => clamp01((t - a) / (b - a))
export const outCubic = (t) => 1 - Math.pow(1 - t, 3)
export const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const outBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)
/** frame-rate independent smoothing */
export const damp = (a, b, speed, dt) => mix(a, b, 1 - Math.exp(-speed * dt))

/** A flat rounded slab, centred on the origin, facing +z */
export function slab(w, h, d, r, bevel = 0.02, segments = 6) {
  const x = w / 2 - bevel, y = h / 2 - bevel, s = new Shape()
  r = Math.max(0.001, r - bevel)
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y)
  const g = new ExtrudeGeometry(s, { depth: d - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: segments })
  return g.translate(0, 0, -d / 2 + bevel)
}

/** Remap a slab's front-face UVs to 0..1 so a picture fits it */
export function fitUV(g, w, h) {
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}

let glowTex
export function glow(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${Math.pow(1 - i / 10, 2.4)})`)
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
    glowTex = new CanvasTexture(c)
    glowTex.colorSpace = SRGBColorSpace
  }
  const s = new Sprite(new SpriteMaterial({ map: glowTex, color: new Color(color), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }))
  s.scale.setScalar(size)
  return s
}
