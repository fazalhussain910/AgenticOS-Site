import { Group, Mesh, MeshBasicMaterial, TextureLoader, SRGBColorSpace } from 'three'
import { metal } from './metal.js'
import { fitUV, glow, slab } from './util.js'

const W = 2.1, H = 2.8

export function createCards(anisotropy, env) {
  const group = new Group()
  const loader = new TextureLoader()
  const textures = []
  const body = slab(W, H, 0.09, 0.26, 0.02)
  const face = fitUV(slab(W - 0.02, H - 0.02, 0.004, 0.25, 0.001), W - 0.02, H - 0.02)
  const load = (name) => {
    const t = loader.load(`/img/card-${name}.webp`)
    t.colorSpace = SRGBColorSpace
    t.anisotropy = anisotropy
    textures.push(t)
    return t
  }
  const back = load('back')

  const make = (name, edge) => {
    const g = new Group()
    g.add(new Mesh(body, metal(env, { color: edge, shine: 0.8, blur: 3, glow: 0.4 })))
    const front = new Mesh(face, new MeshBasicMaterial({ map: load(name), color: 0xe2e2e2 }))
    front.position.z = 0.048
    const rear = new Mesh(face, new MeshBasicMaterial({ map: back }))
    rear.position.z = -0.048
    rear.rotation.y = Math.PI
    g.add(front, rear)
    group.add(g)
    return g
  }
  const three = [make('mac', '#3dd6f5'), make('win', '#7d8bff'), make('game', '#5c6cf0')]
  const one = make('aos', '#3dd6f5')
  const halos = [glow('#5c6cf0', 10), glow('#3dd6f5', 6.5)]
  halos.forEach((h, i) => {
    h.position.z = -1 - i * 0.2
    group.add(h)
  })
  return { group, textures, three, one, halos, W, H }
}
