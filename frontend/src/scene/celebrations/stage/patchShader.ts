/** The kinds of light that lie flat on a space. */
export const PATCH = { tile: 0, mark: 1, press: 2, ripple: 3, dull: 4, pool: 5 } as const

/** How far a patch reaches beyond the edge of what it lights, so that its glow has room to die away. */
const SPILL = '1.7'

export const patchVertex = /* glsl */ `
attribute vec4 place;  // where, and which way round
attribute vec4 course; // when, how long, half its size, which kind
attribute vec4 tint;
uniform float now;
varying vec2 at;
varying vec4 state;    // age, share of its life, kind, strength
varying vec3 colour;
void main() {
  float age = now - course.x, u = age / course.y;
  if (u < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  at = position.xy * 2. * ${SPILL};
  state = vec4(age, u, course.w, tint.w);
  colour = tint.rgb;
  vec2 flat_ = at * course.z;
  float s = sin(place.w), c = cos(place.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(place.xyz + vec3(flat_.x * c + flat_.y * s, 0., flat_.y * c - flat_.x * s), 1.);
}`

export const patchFragment = /* glsl */ `
uniform float lamps, calm;
varying vec2 at;
varying vec4 state;
varying vec3 colour;

float line(float d, float thick) { return exp(-d * d / (thick * thick)); }

void main() {
  float age = state.x, u = state.y, kind = state.z, r = length(at), edge = max(abs(at.x), abs(at.y));
  float shown = calm > .5 ? smoothstep(0., .35, u) * (1. - smoothstep(.45, 1., u)) : smoothstep(0., .22, age) * (1. - smoothstep(.4, 1., u));
  float light = 0., cover = 0.;
  if (kind < .5) {
    // brightest along the rim, so that the icon in the middle stays clear
    float within = step(edge, 1.);
    light = mix(exp(-(edge - 1.) * 8.) * .5, .02 + .9 * exp(-(1. - edge) * 13.), within);
  } else if (kind < 1.5) {
    light = exp(-length(vec2(at.x, max(abs(at.y) - .8, 0.))) * 12.);
  } else if (kind < 2.5) {
    // comes down like a rubber stamp, with a scalloped edge
    float size = calm > .5 ? .84 : mix(1.5, .84, 1. - pow(1. - min(age / .24, 1.), 3.));
    float scallop = size + .035 * cos(atan(at.y, at.x) * 18.);
    light = line(r - scallop, .045) + .6 * line(r - size * .8, .026) + .12 * exp(-abs(r - size) * 6.);
  } else if (kind < 3.5) {
    float size = calm > .5 ? .9 : .25 + 1.3 * (1. - pow(1. - u, 2.));
    light = line(r - size, .05) * (1. - .5 * u);
  } else if (kind < 4.5) {
    float tremble = calm > .5 ? 1. : 1. + .35 * sin(age * 14.) * exp(-age * 2.4);
    float within = 1. - smoothstep(.93, 1., edge);
    light = .5 * tremble * exp(-abs(1. - edge) * 9.);
    cover = .72 * tremble * within;
  } else {
    light = exp(-r * r * 2.2);
  }
  light *= shown * state.w * (1. - smoothstep(1.35, 1.7, edge));
  cover = cover * shown + light * mix(.8, .15, lamps);
  gl_FragColor = vec4(colour * light * mix(1.1, POWER, lamps), min(cover, 1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
