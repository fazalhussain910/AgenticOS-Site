import { AdditiveBlending, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBFormat, Scene, ShaderMaterial, UnsignedInt101111Type, Vector2, WebGLRenderTarget } from 'three'

const LEVELS = 5
const vertexShader = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const pass = (uniforms, fragmentShader, extra) => new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, ...extra })

// Soft bloom: shrink the bright parts step by step, then grow them back (a dual filter).
// Three tiny shaders, and almost all of the work happens on small images.
export function createBloom(renderer, scene, camera) {
  // Compact HDR pixels: half the memory traffic of half floats, which is what limits built-in graphics
  const target = (samples = 0) => new WebGLRenderTarget(1, 1, { format: RGBFormat, type: UnsignedInt101111Type, samples, depthBuffer: samples > 0, minFilter: LinearFilter, magFilter: LinearFilter })
  const full = target(4)
  const down = Array.from({ length: LEVELS }, () => target())

  const shrink = pass({ map: { value: null }, texel: { value: new Vector2() }, cut: { value: 0 } }, /* glsl */ `
    uniform sampler2D map; uniform vec2 texel; uniform float cut; varying vec2 u;
    vec3 s(vec2 o) { vec3 c = min(texture2D(map, u + o * texel).rgb, 4.0); float l = max(max(c.r, c.g), c.b); return c * mix(1.0, smoothstep(0.9, 1.25, l), cut); }
    void main() { gl_FragColor = vec4((s(vec2(0.0)) * 4.0 + s(vec2(-1.0)) + s(vec2(1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0))) / 8.0, 1.0); }`)
  const grow = pass({ map: { value: null }, texel: { value: new Vector2() } }, /* glsl */ `
    uniform sampler2D map; uniform vec2 texel; varying vec2 u;
    vec3 s(float x, float y) { return texture2D(map, u + vec2(x, y) * texel).rgb; }
    void main() { gl_FragColor = vec4((s(-2., 0.) + s(2., 0.) + s(0., 2.) + s(0., -2.) + 2. * (s(-1., 1.) + s(1., 1.) + s(-1., -1.) + s(1., -1.))) / 12.0, 1.0); }`,
    { transparent: true, blending: AdditiveBlending })
  const final = pass({ map: { value: full.texture }, bloom: { value: down[0].texture }, amount: { value: 0.2 } }, /* glsl */ `
    uniform sampler2D map, bloom; uniform float amount; varying vec2 u;
    void main() {
      vec3 c = texture2D(map, u).rgb + texture2D(bloom, u).rgb * amount;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      // a trace of noise hides banding in the dark gradients
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 180.0;
    }`)

  const stage = new Scene(), eye = new OrthographicCamera(), quad = new Mesh(new PlaneGeometry(2, 2), shrink)
  quad.frustumCulled = false
  stage.add(quad)
  const size = new Vector2()
  const draw = (mat, from, to) => {
    quad.material = mat
    if (from) {
      mat.uniforms.map.value = from.texture
      mat.uniforms.texel.value.set(1 / from.width, 1 / from.height)
    }
    renderer.setRenderTarget(to)
    renderer.render(stage, eye)
  }

  let glow = true
  return {
    scene: full,
    set(o) {
      if ('glow' in o) final.uniforms.amount.value = (glow = o.glow) ? 0.2 : 0
      if (o.samples) {
        full.samples = o.samples
        full.dispose() // rebuilt with the new setting on the next frame
      }
    },
    async compile() {
      for (const [m, t] of [[shrink, down[0]], [grow, down[0]], [final, null]]) {
        quad.material = m
        renderer.setRenderTarget(t)
        await renderer.compileAsync(stage, eye)
      }
    },
    resize() {
      renderer.getDrawingBufferSize(size)
      full.setSize(size.x, size.y)
      down.forEach((t, i) => t.setSize(Math.max(2, size.x >> (i + 1)), Math.max(2, size.y >> (i + 1))))
    },
    render() {
      renderer.autoClear = true
      renderer.setRenderTarget(full)
      renderer.render(scene, camera)
      renderer.autoClear = false
      if (glow) {
        down.forEach((t, i) => {
          shrink.uniforms.cut.value = i ? 0 : 1
          draw(shrink, i ? down[i - 1] : full, t)
        })
        for (let i = LEVELS - 1; i > 0; i--) draw(grow, down[i], down[i - 1])
      }
      draw(final, null, null)
      renderer.autoClear = true
    },
    dispose: () => [full, ...down, shrink, grow, final].forEach((x) => x.dispose()),
  }
}
