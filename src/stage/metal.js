import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3 } from 'three'

/** Shared by every metal part: where the laptop screen is and how bright it shines */
export const screenLight = { pos: { value: new Vector3() }, power: { value: 0 } }

// A light stand-in for a full PBR material: it reads soft reflections from the blurred levels
// of the same studio cube the crystal uses. It compiles quickly on integrated graphics.
// Brushed grain, drawn once: each row is a hairline whose brightness drifts slowly along x.
// Mipmaps blur it away in the distance, so it never flickers.
let grainTex
function grain() {
  if (grainTex) return grainTex
  const w = 64, h = 512, px = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const knots = Array.from({ length: 8 }, Math.random), base = Math.random()
    for (let x = 0; x < w; x++) {
      const i = x >> 3, f = (x & 7) / 8, t = f * f * (3 - 2 * f)
      px[y * w + x] = 255 * (base * 0.45 + (knots[i] * (1 - t) + knots[(i + 1) & 7] * t) * 0.55)
    }
  }
  grainTex = new DataTexture(px, w, h, RedFormat)
  grainTex.wrapS = grainTex.wrapT = RepeatWrapping
  grainTex.magFilter = LinearFilter
  grainTex.minFilter = LinearMipmapLinearFilter
  grainTex.generateMipmaps = true
  grainTex.anisotropy = 4
  grainTex.needsUpdate = true
  return grainTex
}

// `brushed: [width, height, corner]` is for a slab: fine grain along x, reflections smeared
// across that grain, and a thin cyan light along the outline.
export function metal(env, { color, shine = 0.5, blur = 4, glow = 0, brushed }) {
  return new ShaderMaterial({
    defines: brushed ? { BRUSHED: '' } : {},
    uniforms: {
      env: { value: env }, color: { value: new Color(color) }, shine: { value: shine }, blur: { value: blur }, glow: { value: glow },
      lightPos: screenLight.pos, lightPower: screenLight.power,
      hairs: { value: brushed ? grain() : null }, half2: { value: new Vector2(brushed?.[0] / 2 || 0, brushed?.[1] / 2 || 0) }, corner: { value: brushed?.[2] ?? 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN, vW, vO, vT, vB;
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vN = mat3(m) * normal;
        vO = position;
        vT = mat3(m) * vec3(1.0, 0.0, 0.0);
        vB = mat3(m) * vec3(0.0, 1.0, 0.0);
        vec4 w = m * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform samplerCube env;
      uniform vec3 color, lightPos;
      uniform float shine, blur, glow, lightPower, corner;
      uniform vec2 half2;
      varying vec3 vN, vW, vO, vT, vB;
      uniform sampler2D hairs;
      void main() {
        vec3 N = normalize(vN), V = normalize(vW - cameraPosition);
        vec3 soft = textureLod(env, N, 7.0).rgb;
        vec3 refl = textureLod(env, reflect(V, N), blur).rgb;
        float fres = pow(1.0 - abs(dot(V, N)), 4.0);
        float key = max(dot(N, normalize(vec3(-0.45, 0.7, 0.6))), 0.0);
        vec3 L = lightPos - vW;
        float near = lightPower * (0.25 + 0.75 * max(dot(N, normalize(L)), 0.0)) / (1.0 + dot(L, L));
        vec3 col = color * (soft * 0.7 + key * 0.5 + 0.05 + glow) + refl * color * shine + refl * fres * 0.25 + (color + 0.04) * near * vec3(0.4, 0.62, 1.0);
        #ifdef BRUSHED
          vec3 T = normalize(vT), B = normalize(vB);
          float grain = (texture2D(hairs, vO.xy * vec2(0.13, 0.11)).r + texture2D(hairs, vO.xy * vec2(0.21, 0.29) + 0.37).r - 1.0) * 0.8;
          vec3 smear = vec3(0.0);
          for (int i = -1; i <= 1; i++) smear += textureLod(env, reflect(V, normalize(N + B * (float(i) * 0.26 + grain * 0.035))), blur).rgb;
          vec3 H = normalize(normalize(vec3(-3.0, 7.0, 4.0) - vW) - V);
          float th = dot(T, H), sheen = pow(max(1.0 - th * th, 0.0), 44.0) * max(dot(N, H), 0.0);
          col = color * (soft * 0.4 + key * 0.14 + 0.03) * (1.0 + grain * 0.5) + smear * 0.23 * (color + 0.05) * shine * 1.5
            + vec3(0.62, 0.72, 0.95) * sheen * (0.42 + grain * 0.3) + (color + 0.04) * near * vec3(0.4, 0.62, 1.0);
          vec2 q = abs(vO.xy) - half2 + corner;
          float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
          vec2 dir = normalize(max(q, 0.0001)) * sign(vO.xy);
          float px = fwidth(edge) + 0.001;
          float rim = smoothstep(-0.022 - px * 1.5, -0.004, edge);
          float from = 0.22 + 0.78 * max(dot(normalize(T * dir.x + B * dir.y), normalize(vec3(0.75, 0.35, -0.55))), 0.0);
          col += vec3(0.1, 0.68, 0.92) * rim * from * smoothstep(0.1, 0.5, abs(dot(N, cross(T, B)))) * 1.15;
        #endif
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}
