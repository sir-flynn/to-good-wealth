/**
 * Keeps what is brighter than white, coming in gently so that nothing pops, and weighs it so that no single bright speck can flicker.
 * Half of the measure is the strongest colour alone, so that an amber lamp glows as readily as sunlit marble does not.
 */
export const BRIGHT = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float threshold;
  vec4 tap(float x, float y) {
    vec3 c = min(texture2D(source, vUv + texel * vec2(x, y)).rgb, vec3(40.));
    float light = .5 * (dot(c, vec3(.2126, .7152, .0722)) + max(c.r, max(c.g, c.b)));
    c *= smoothstep(threshold * .9, threshold * 1.35, light);
    return vec4(c, 1.) / (1. + light * .12);
  }
  void main() {
    vec4 c = vec4(0.);
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += tap((float(x) - 1.5) * .5, (float(y) - 1.5) * .5);
    gl_FragColor = vec4(c.rgb / c.a, 1.);
  }`

/** Halves a picture with thirteen overlapping taps, so that a light crossing from one pixel to the next does not pulse. */
export const HALVE = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 texel;
  vec3 tap(float x, float y) { return texture2D(source, vUv + texel * vec2(x, y)).rgb; }
  void main() {
    vec3 c = tap(0., 0.) * .125;
    c += (tap(-.5, -.5) + tap(.5, -.5) + tap(-.5, .5) + tap(.5, .5)) * .125;
    c += (tap(-1., 0.) + tap(1., 0.) + tap(0., -1.) + tap(0., 1.)) * .0625;
    c += (tap(-1., -1.) + tap(1., -1.) + tap(-1., 1.) + tap(1., 1.)) * .03125;
    gl_FragColor = vec4(c, 1.);
  }`

/** Spreads a small picture smoothly over a larger one, to be added to it. */
export const SPREAD = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform float strength;
  vec3 tap(float x, float y) { return texture2D(source, vUv + texel * vec2(x, y)).rgb; }
  void main() {
    vec3 c = tap(0., 0.) * 4. + (tap(-1., 0.) + tap(1., 0.) + tap(0., -1.) + tap(0., 1.)) * 2.;
    c += tap(-1., -1.) + tap(1., -1.) + tap(-1., 1.) + tap(1., 1.);
    gl_FragColor = vec4(c / 16. * strength, 1.);
  }`
