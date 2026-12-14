import { Color, ExtrudeGeometry, Group, Mesh, ShaderMaterial, Shape } from 'three'

// The polygons of the official logo (agentic-os-logo.svg, viewBox 30 70 710 620)
const INDIGO = [[108, 675, 326, 298, 370, 373, 195, 675], [385, 192, 447, 90, 490, 165, 430, 268], [505, 555, 575, 675, 663, 675, 705, 600, 616, 600, 585, 548]]
const CYAN = [[42, 565, 320, 88, 533, 458, 446, 458, 320, 240, 88, 640], [490, 165, 725, 565, 286, 565, 330, 487, 590, 487, 452, 243]]
const S = 1 / 620, CX = 383, CY = 382

const toShape = (p) => {
  const s = new Shape()
  for (let i = 0; i < p.length; i += 2) s[i ? 'lineTo' : 'moveTo']((p[i] - CX) * S, -(p[i + 1] - CY) * S)
  return s
}

// Cut glass without a transmission pass: the studio cube map is refracted once per colour
// channel, with a reflection on top. The facets are real geometry (a step cut, like a gem),
// so their edges stay smooth.
const vertex = /* glsl */ `
  varying vec3 vN, vW, vO;
  void main() {
    vO = position;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const fragment = /* glsl */ `
  uniform samplerCube env;
  uniform vec3 tint, deep;
  uniform float opacity, flash;
  varying vec3 vN, vW, vO;
  vec3 studio(vec3 d, float lod) { return textureLod(env, d, lod).rgb; }
  void main() {
    vec3 V = normalize(vW - cameraPosition), N = normalize(vN);
    if (dot(N, V) > 0.0) N = -N;
    // the glass is slightly uneven inside, so the refraction drifts as it turns
    vec3 wave = vec3(sin(vO.y * 9.0 + vO.x * 5.0), sin(vO.x * 8.0 - vO.y * 4.0), 0.0) * 0.1;
    vec3 M = normalize(N + wave);
    vec3 refr = vec3(studio(refract(V, M, 0.76), 2.0).r, studio(refract(V, M, 0.71), 2.0).g, studio(refract(V, M, 0.66), 2.0).b);
    // light that bounced once off the back facets
    vec3 inner = studio(reflect(refract(V, M, 0.7), normalize(vec3(-N.x, -N.y, 0.8) + wave * 1.5)), 2.5);
    vec3 refl = studio(reflect(V, N), 1.0);
    float fres = pow(1.0 - abs(dot(V, N)), 3.0);
    float lum = dot(refr * 0.6 + inner * 0.55, vec3(0.3, 0.5, 0.2));
    vec3 body = mix(deep, tint, smoothstep(0.0, 0.85, lum + 0.12)) * (0.42 + lum * 0.6) + refr * tint * 0.22 + inner * tint * 0.25;
    vec3 col = body + refl * (0.14 + 0.9 * fres) + tint * fres * 0.3 + flash * tint;
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.2);
    gl_FragColor = vec4(col, opacity);
    #include <colorspace_fragment>
  }`

export function createCrystal(env) {
  const group = new Group()
  const mats = []
  const add = (polys, tint, deep, z, depth) => {
    const m = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment,
      uniforms: { env: { value: env }, tint: { value: new Color(tint) }, deep: { value: new Color(deep) }, opacity: { value: 1 }, flash: { value: 0 } },
    })
    mats.push(m)
    for (const p of polys) {
      const g = new ExtrudeGeometry(toShape(p), { depth, bevelThickness: 0.075, bevelSize: 0.052, bevelOffset: -0.052, bevelSegments: 2, curveSegments: 1 })
      g.translate(0, 0, z - depth / 2)
      g.deleteAttribute('uv')
      group.add(new Mesh(g, m))
    }
  }
  // The indigo bars sit a little further back, the way the strokes weave in the logo
  add(INDIGO, '#5c6cf0', '#141a6b', -0.04, 0.03)
  add(CYAN, '#3dd6f5', '#053f6b', 0.025, 0.03)

  return {
    group,
    opacity(o) {
      group.visible = o > 0.004
      for (const m of mats) {
        m.uniforms.opacity.value = o
        m.transparent = o < 0.999
      }
    },
    flash(f) { for (const m of mats) m.uniforms.flash.value = f },
  }
}
export { INDIGO, CYAN, toShape }
