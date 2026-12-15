import { Group, Mesh, ShaderMaterial } from 'three'
import { ribbon } from './ribbon.js'

// Glass without a transmission pass: the studio cube map is refracted once per colour
// channel, with a reflection on top.
const vertex = /* glsl */ `
  attribute vec3 color;
  varying vec3 vN, vW, vO, vC;
  void main() {
    vO = position;
    vC = color;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const fragment = /* glsl */ `
  uniform samplerCube env;
    uniform float opacity, flash;
  varying vec3 vN, vW, vO, vC;
  vec3 studio(vec3 d, float lod) { return textureLod(env, d, lod).rgb; }
  void main() {
    vec3 tint = vC, deep = vC * 0.42 + vec3(0.0, 0.01, 0.06);
    vec3 V = normalize(vW - cameraPosition), N = normalize(vN);
    if (dot(N, V) > 0.0) N = -N;
    // the glass is slightly uneven inside, so the refraction drifts as it turns
    vec3 wave = vec3(sin(vO.y * 9.0 + vO.x * 5.0), sin(vO.x * 8.0 - vO.y * 4.0), 0.0) * 0.1;
    vec3 M = normalize(N + wave);
    vec3 refr = vec3(studio(refract(V, M, 0.76), 2.0).r, studio(refract(V, M, 0.71), 2.0).g, studio(refract(V, M, 0.66), 2.0).b);
    // light that bounced once off the back facets
    vec3 inner = studio(reflect(refract(V, M, 0.7), normalize(vec3(-N.x, -N.y, 0.8) + wave * 1.5)), 2.5);
    float fres = pow(1.0 - abs(dot(V, N)), 3.0);
    vec3 refl = studio(reflect(V, N), 2.2 + fres * 3.0); // blurrier towards the rim, so the outline stays smooth
    float lum = dot(refr * 0.6 + inner * 0.55, vec3(0.3, 0.5, 0.2));
    vec3 body = mix(deep, tint, smoothstep(0.0, 0.85, lum + 0.12)) * (0.72 + lum * 0.5) + refr * tint * 0.22 + inner * tint * 0.25;
    vec3 col = body + refl * (0.16 + 0.55 * fres) + tint * fres * 0.3 + flash * tint;
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.2);
    gl_FragColor = vec4(col, opacity);
    #include <colorspace_fragment>
  }`

export function createCrystal(env) {
  const group = new Group()
  const material = new ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: { env: { value: env }, opacity: { value: 1 }, flash: { value: 0 } },
  })
  group.add(new Mesh(ribbon(), material))
  return {
    group,
    opacity(o) {
      group.visible = o > 0.004
      material.uniforms.opacity.value = o
      material.transparent = o < 0.999
    },
    flash(f) { material.uniforms.flash.value = f },
  }
}
