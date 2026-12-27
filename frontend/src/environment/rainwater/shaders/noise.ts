/** Names start with `water` throughout, so they cannot clash with a host material's own. */
export const waterNoiseGlsl = /* glsl */ `
float waterHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float waterNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(waterHash(i), waterHash(i + vec2(1, 0)), f.x), mix(waterHash(i + vec2(0, 1)), waterHash(i + vec2(1, 1)), f.x), f.y);
}
/** 0 to 1: how low the ground lies, in broad hollows with ragged edges. */
float waterHollows(vec2 p) {
  vec2 q = p + .5 * vec2(waterNoise(p * 1.6 + 3.7), waterNoise(p * 1.6 + 17.3));
  return waterNoise(q * 1.05 + 40.) * .62 + waterNoise(q * 2.5 + 9.) * .27 + waterNoise(q * 6.5) * .11;
}
`
