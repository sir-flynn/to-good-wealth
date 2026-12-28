import { waterNoiseGlsl } from './noise'

/** Each spot throws up a crown now and then, never quite where the last one was. */
export const splashVertex = /* glsl */ `
attribute vec4 spot;
uniform vec4 uRainwater;
uniform float size, wander;
varying vec2 across;
varying float age, seed;
${waterNoiseGlsl}
void main() {
  float clock = uRainwater.w * 1.4 + spot.w * 17.;
  seed = waterHash(vec2(spot.w * 91., floor(clock)));
  age = fract(clock) * 2.5;
  vec2 aside = vec2(seed, fract(seed * 57.)) - .5;
  vec3 at = (modelMatrix * vec4(spot.xyz + vec3(aside.x, 0., aside.y) * wander, 1.)).xyz;
  vec3 toEye = cameraPosition - at;
  float lands = step(fract(seed * 13.), uRainwater.z) * step(age, 1.);
  // once it is only a pixel or two across, the rings say enough
  lands *= step(length(toEye), size * 420.);
  vec3 side = normalize(vec3(toEye.z, 0., -toEye.x));
  across = vec2(position.x * 2., position.y + .5);
  at += (side * position.x + vec3(0., across.y, 0.)) * size * lands;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`

/** A handful of drops thrown outwards on curves, over a ring of light where they left. */
export const splashFragment = /* glsl */ `
uniform vec3 horizon;
varying vec2 across;
varying float age, seed;
void main() {
  float light = 0.;
  for (int i = 0; i < 6; i++) {
    float lean = (float(i) - 2.5) / 2.5;
    float push = .75 + .45 * fract(seed * 31. + float(i) * .37);
    vec2 drop = vec2(lean * age * .85, push * age * 2.3 - 2.4 * age * age);
    float width = .05 * (1.15 - age);
    vec2 off = across - drop;
    light += exp(-dot(off, off) / (width * width));
  }
  vec2 foot = vec2(across.x, across.y * 4.);
  float ring = (length(foot) - age * .6) / .1;
  light += exp(-ring * ring) * .5 * (1. - age);
  gl_FragColor = vec4(horizon * .9 + .25, min(light, 1.) * .7 * (1. - age * age));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
