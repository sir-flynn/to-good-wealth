/** The shaft is a thread until it has landed, and then opens. */
export const shaftVertex = /* glsl */ `
uniform float open;
varying float up, round;
varying vec3 facing, eye;
void main() {
  up = position.y;
  round = uv.x * 6.28318;
  vec3 p = position;
  p.xz *= mix(.045, 1., open);
  vec4 seen = modelViewMatrix * vec4(p, 1.);
  facing = normalize(normalMatrix * normal);
  eye = -seen.xyz;
  gl_Position = projectionMatrix * seen;
}`

/** Brightest through the middle, with a few slow rays in it, and fading towards the sky. */
export const shaftFragment = /* glsl */ `
uniform float open, fall, on, time, power;
varying float up, round;
varying vec3 facing, eye;
void main() {
  float through = abs(dot(normalize(facing), normalize(eye)));
  float down = 1. - up;
  float rays = .82 + .18 * sin(round * 7. + time * .7) * sin(round * 13. - time * .5);
  float tall = pow(down, .8) * smoothstep(0., .015, up) * step(down, fall);
  float tip = smoothstep(.12, 0., abs(down - fall)) * (1. - open) * .6;
  float edge = pow(through, 3.) * .62;
  float light = edge * mix(1., rays, open) * (tall * mix(1., .42, open) + tip * edge) * on;
  gl_FragColor = vec4(mix(vec3(1., .34, .08), vec3(1., .56, .22), through * through) * light * power, min(.6, light * .5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const poolVertex = /* glsl */ `
varying vec2 at;
void main() {
  at = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

/** Where it lands: a glow on the ground, and one ring that runs out over it. */
export const poolFragment = /* glsl */ `
uniform float open, on, ring, power;
varying vec2 at;
void main() {
  float away = length(at);
  float line = smoothstep(.16, 0., abs(away - mix(.5, 2.8, ring))) * (1. - ring) * step(.001, ring);
  float light = exp(-away * away * 4.5) * .5 * open * on + line * .55 * on;
  gl_FragColor = vec4(vec3(1., .6, .27) * light * power, light * .3);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
