/** Where drops land in standing water: rings that spread and fade, as the slope of the surface. */
export const waterRingsGlsl = /* glsl */ `
vec2 waterRing(vec2 p, float salt, float rain, float seconds) {
  vec2 cell = floor(p);
  vec2 centre = vec2(waterHash(cell + salt), waterHash(cell + salt + 31.)) * .4 + .3;
  float clock = seconds * 1.15 + waterHash(cell + salt + 5.) * 7., age = fract(clock);
  float lands = step(waterHash(cell + salt + floor(clock) * 3.1), rain * 1.4);
  vec2 away = p - cell - centre;
  float distance = length(away);
  float front = distance - age * .28;
  float width = .03 + age * .03;
  // a crest with a shallower one inside it, never beyond the cell, so that no neighbour has to be asked
  float wave = sin(front / width * 2.2) * exp(-front * front / (width * width));
  return away / max(distance, 1e-4) * wave * (1. - age) * (1. - age) * lands * smoothstep(.3, .26, distance);
}
vec2 waterRings(vec2 p, float footprint, float rain, float seconds) {
  // rings smaller than a few pixels would only shimmer
  float seen = 1. - smoothstep(.02, .06, footprint);
  if (rain < .01 || seen <= 0.) return vec2(0.);
  vec2 slope = waterRing(p * 2.6, 0., rain, seconds) + waterRing(p * 3.9 + 4.7, 13., rain, seconds) * .8;
  if (uWaterGrade > 1.5) slope += waterRing(p * 5.7 + 9.1, 29., rain, seconds) * .6;
  return slope * seen;
}
`
