import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ShapeGeometry } from 'three'
import { CYAN, INDIGO, toShape } from './crystal.js'
import { metal, screenLight } from './metal.js'
import { glow, slab } from './util.js'

const W = 6.4, D = 4.25, T = 0.17, LID = 0.085

export function createLaptop(screenTex, env) {
  const group = new Group()
  const alu = metal(env, { color: '#3e4560', shine: 0.8, blur: 4.5 })
  const dark = metal(env, { color: '#0c0e18', shine: 0.5, blur: 5 })

  const base = new Mesh(slab(W, D, T, 0.28, 0.03), alu)
  base.rotation.x = -Math.PI / 2
  group.add(base)

  const well = new Mesh(new PlaneGeometry(W * 0.86, D * 0.45), dark)
  well.rotation.x = -Math.PI / 2
  well.position.set(0, T / 2 + 0.002, -D * 0.17)
  group.add(well)

  const pad = new Mesh(slab(W * 0.36, D * 0.31, 0.004, 0.1, 0.001), metal(env, { color: '#343a52', shine: 0.5, blur: 5 }))
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, T / 2 + 0.002, D * 0.28)
  group.add(pad)

  // Every key in one draw call
  const rows = [[14], [1.5, 12, 1.5], [1.8, 11, 2.2], [2.3, 10, 2.7], [1.2, 1.2, 1.4, 6, 1.4, 1.2, 1.2, 1.4]]
  const cells = []
  const kw = W * 0.84, kh = (D * 0.43) / rows.length
  rows.forEach((row, r) => {
    const keys = row.flatMap((n) => (n >= 10 ? Array(n).fill(1) : [n]))
    const unit = kw / keys.reduce((a, b) => a + b, 0)
    let x = -kw / 2
    for (const k of keys) {
      cells.push([x + (k * unit) / 2, -D * 0.17 - D * 0.215 + kh * (r + 0.5), k * unit - 0.045])
      x += k * unit
    }
  })
  const keys = new InstancedMesh(new BoxGeometry(1, 0.03, kh - 0.05), metal(env, { color: '#1b1f30', shine: 0.3, blur: 5 }), cells.length)
  const m = new Matrix4()
  cells.forEach(([x, z, w], i) => keys.setMatrixAt(i, m.makeScale(w, 1, 1).setPosition(x, T / 2 + 0.012, z)))
  group.add(keys)

  // The lid turns around the back edge. 90 degrees is closed.
  const hinge = new Group()
  hinge.position.set(0, T / 2 + LID / 2 + 0.012, -D / 2 + 0.03)
  group.add(hinge)
  const lid = new Mesh(slab(W, D, LID, 0.28, 0.02), alu)
  lid.position.y = D / 2
  hinge.add(lid)
  const bezel = new Mesh(slab(W - 0.07, D - 0.07, 0.004, 0.25, 0.001), dark)
  bezel.position.set(0, D / 2, LID / 2 + 0.002)
  hinge.add(bezel)

  const bar = new Mesh(new BoxGeometry(W * 0.72, 0.1, 0.1), dark)
  hinge.add(bar)

  const sw = W - 0.34, sh = sw / 1.6
  const screenMat = new MeshBasicMaterial({ map: screenTex, color: 0x000000, toneMapped: false })
  const screen = new Mesh(new PlaneGeometry(sw, sh), screenMat)
  screen.position.set(0, D / 2 + 0.03, LID / 2 + 0.008)
  hinge.add(screen)

  const mark = new Group()
  for (const [polys, c] of [[INDIGO, '#5c6cf0'], [CYAN, '#3dd6f5']]) mark.add(new Mesh(new ShapeGeometry(polys.map(toShape)), new MeshBasicMaterial({ color: new Color(c) })))
  mark.position.set(0, D / 2, -LID / 2 - 0.004)
  mark.rotation.set(Math.PI, 0, 0)
  mark.scale.setScalar(0.95)
  hinge.add(mark)

  const halo = glow('#4c5cf0', 15)
  halo.position.set(0, 1.4, -4)
  group.add(halo)

  return {
    group,
    size: { W, D },
    /** open 0..1, lit 0..1 */
    set(open, lit) {
      hinge.rotation.x = (Math.PI / 2) * (1 - open) + -0.24 * open
      screenMat.color.setScalar(lit * 0.9) // under the bloom threshold, so text stays crisp
      screenLight.power.value = lit * 2.4
      screenLight.pos.value.set(0, 1.5, 0.2).multiplyScalar(group.scale.x).add(group.position)
      halo.material.opacity = 0.08 + lit * 0.2
    },
  }
}
