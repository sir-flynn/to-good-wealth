/** Water running down walls and glass, as (how far to tilt sideways, how wet), from a place along the wall and a height. */
export const waterStreaksGlsl = /* glsl */ `
vec2 waterStreaks(float along, float height, float seconds) {
  float lane = floor(along);
  float pick = waterHash(vec2(lane, 7.));
  float wander = (waterNoise(vec2(height * 5., lane * 3.)) - .5) * .5;
  float across = fract(along) - .5 - wander;
  float run = fract(height * (.6 + .5 * pick) + seconds * (.12 + .2 * pick) + pick * 9.);
  // a bead at the head with a thinning trail above it
  float body = smoothstep(.2, .04, abs(across)) * smoothstep(0., .03, run) * pow(1. - run, 2.) * step(.35, pick);
  return vec2(-across * body * 5., body);
}
`
