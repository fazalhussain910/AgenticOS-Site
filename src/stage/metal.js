import { Color, ShaderMaterial, Vector3 } from 'three'

/** Shared by every metal part: where the laptop screen is and how bright it shines */
export const screenLight = { pos: { value: new Vector3() }, power: { value: 0 } }

// A light stand-in for a full PBR material: it reads soft reflections from the blurred levels
// of the same studio cube the crystal uses. It compiles quickly on integrated graphics.
export function metal(env, { color, shine = 0.5, blur = 4, glow = 0 }) {
  return new ShaderMaterial({
    uniforms: {
      env: { value: env }, color: { value: new Color(color) }, shine: { value: shine }, blur: { value: blur }, glow: { value: glow },
      lightPos: screenLight.pos, lightPower: screenLight.power,
    },
    vertexShader: /* glsl */ `
      varying vec3 vN, vW;
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vN = mat3(m) * normal;
        vec4 w = m * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform samplerCube env;
      uniform vec3 color, lightPos;
      uniform float shine, blur, glow, lightPower;
      varying vec3 vN, vW;
      void main() {
        vec3 N = normalize(vN), V = normalize(vW - cameraPosition);
        vec3 soft = textureLod(env, N, 7.0).rgb;
        vec3 refl = textureLod(env, reflect(V, N), blur).rgb;
        float fres = pow(1.0 - abs(dot(V, N)), 4.0);
        float key = max(dot(N, normalize(vec3(-0.45, 0.7, 0.6))), 0.0);
        vec3 L = lightPos - vW;
        float near = lightPower * (0.25 + 0.75 * max(dot(N, normalize(L)), 0.0)) / (1.0 + dot(L, L));
        vec3 col = color * (soft * 0.7 + key * 0.5 + 0.05 + glow) + refl * color * shine + refl * fres * 0.25 + (color + 0.04) * near * vec3(0.4, 0.62, 1.0);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}
