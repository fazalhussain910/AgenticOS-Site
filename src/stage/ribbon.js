import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

// The logo as a solid ribbon: the same curves as tools/logo.mjs, on its 96 x 96 grid.
// Every piece is a cubic, and `z` lifts the strands over and under each other.
const PIECES = [
  [[34.5, 71], [34.5, 56], [34.5, 40], [34.5, 25]],
  [[34.5, 25], [34.5, 6], [10, 6], [13, 27]],
  [[13, 27], [14.5, 40], [29, 54], [48, 54]],
  [[48, 54], [67, 54], [81.5, 40], [83, 27]],
  [[83, 27], [86, 6], [61.5, 6], [61.5, 25]],
  [[61.5, 25], [61.5, 40], [61.5, 56], [61.5, 71]],
  [[61.5, 71], [61.5, 90], [86, 90], [83, 69]],
  [[83, 69], [81.5, 56], [67, 42], [48, 42]],
  [[48, 42], [29, 42], [14.5, 56], [13, 69]],
  [[13, 69], [10, 90], [34.5, 90], [34.5, 71]],
]
const ease = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * ease(t)
const wave = (a, peak, b) => (t) => (t < 0.55 ? mix(a, peak, t / 0.55) : mix(peak, b, (t - 0.55) / 0.45))
const rise = (a, peak, b) => (t) => wave(b, peak, a)(1 - t)
const HI = 7.5, LO = 0.5, MID = 4, UNDER = -6.5
const DEPTH = [(t) => UNDER * Math.sin(t * Math.PI) ** 2, () => 0, wave(0, LO, MID), rise(MID, HI, 0), () => 0, (t) => UNDER * Math.sin(t * Math.PI) ** 2, () => 0, wave(0, LO, MID), rise(MID, HI, 0), () => 0]

const STOPS = [[0, '#34e3c0'], [0.3, '#3dc8f5'], [0.58, '#5c6cf0'], [1, '#b35cf6']].map(([o, c]) => [o, new Color(c)])
function sweep(x, y, out) {
  const t = Math.min(1, Math.max(0, ((x - 10) * 76 + (y - 14) * 68) / (76 * 76 + 68 * 68)))
  const i = t < 0.3 ? 0 : t < 0.58 ? 1 : 2
  return out.copy(STOPS[i][1]).lerp(STOPS[i + 1][1], (t - STOPS[i][0]) / (STOPS[i + 1][0] - STOPS[i][0]))
}

/** About 0.94 units tall, centred, with the colour sweep baked into the corners. */
export function ribbon({ width = 10.6, thick = 6.4, steps = 30, sides = 24, scale = 1 / 84 } = {}) {
  const line = []
  PIECES.forEach(([a, b, c, d], n) => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps, u = 1 - t
      const at = (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
      line.push([at(0), at(1), DEPTH[n](t)])
    }
  })
  const pos = [], col = [], index = [], c = new Color(), n = line.length
  line.forEach(([x, y, z], i) => {
    const a = line[(i + n - 1) % n], b = line[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l
    for (let s = 0; s < sides; s++) {
      // a soft rectangle rather than a circle, so it reads as a ribbon
      const q = (s / sides) * Math.PI * 2, cs = Math.cos(q), sn = Math.sin(q)
      const across = (Math.sign(cs) * Math.abs(cs) ** 0.62 * width) / 2, lift = (Math.sign(sn) * Math.abs(sn) ** 0.62 * thick) / 2
      const px = x + nx * across, py = y + ny * across
      pos.push((px - 48) * scale, (48 - py) * scale, (z + lift) * scale)
      sweep(px, py, c)
      col.push(c.r, c.g, c.b)
      const j = ((i + 1) % n) * sides, k = i * sides, e = (s + 1) % sides
      index.push(k + s, k + e, j + s, k + e, j + e, j + s)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
