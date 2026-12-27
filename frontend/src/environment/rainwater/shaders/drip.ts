import { waterNoiseGlsl } from './noise'

/** A drop leaves its place on an edge, gathers speed and is gone at the bottom. Drips slow down as the edge dries. */
export const dripVertex = /* glsl */ `
attribute vec4 spot;
attribute float fall;
uniform vec4 uRainwater;
varying vec2 across;
varying float strength;
${waterNoiseGlsl}
void main() {
  float clock = uRainwater.w * .9 + spot.w * 23.;
  float turn = waterHash(vec2(spot.w * 47., floor(clock)));
  float age = fract(clock) * 3.4;
  float falls = step(turn, uRainwater.x * .9) * step(age, 1.);
  vec3 at = (modelMatrix * vec4(spot.xyz, 1.)).xyz - vec3(0., fall * length(modelMatrix[1].xyz) * age * age, 0.);
  vec3 toEye = cameraPosition - at;
  vec3 side = normalize(vec3(toEye.z, 0., -toEye.x));
  across = position.xy * 2.;
  // no thinner than a pixel, but fainter instead
  float width = max(.008, length(toEye) * .0011);
  strength = falls * .008 / width;
  at += (side * position.x * width + vec3(0., position.y * (.02 + .13 * age), 0.)) * falls;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`

export const dripFragment = /* glsl */ `
uniform vec3 horizon;
varying vec2 across;
varying float strength;
void main() {
  // a bright thread with faint edges, lit by the sky and so no brighter than it
  float body = max(0., 1. - dot(across, across));
  gl_FragColor = vec4(horizon * 1.25, body * body * .45 * strength);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
