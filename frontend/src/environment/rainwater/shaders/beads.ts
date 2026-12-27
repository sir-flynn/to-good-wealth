/** Drops standing on paint and metal, as a height to bend the surface by. */
export const waterBeadsGlsl = /* glsl */ `
float waterBeads(vec2 p, float film) {
  vec2 cell = floor(p);
  float pick = waterHash(cell + 3.);
  vec2 centre = vec2(waterHash(cell + 11.), waterHash(cell + 23.)) * .4 + .3;
  float size = (.12 + .16 * pick) * smoothstep(pick * .8, pick * .8 + .2, film);
  float inside = 1. - dot(p - cell - centre, p - cell - centre) / max(size * size, 1e-5);
  return sqrt(max(inside, 0.)) * size;
}
/** Bends a normal by a height field, whichever way the surface faces. */
vec3 waterBend(vec3 toEye, vec3 normal, float height) {
  vec3 across = dFdx(-toEye), up = dFdy(-toEye);
  vec3 r1 = cross(up, normal), r2 = cross(normal, across);
  float det = dot(across, r1);
  vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
  return normalize(abs(det) * normal - slope);
}
`
