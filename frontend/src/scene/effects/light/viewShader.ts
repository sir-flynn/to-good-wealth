/** Reads the small picture of surfaces that the first step draws: which way each one faces the lens, and how far off it is. */
export const VIEW = /* glsl */ `
varying vec2 vUv;
uniform sampler2D surfaces;
uniform mat4 projection, unprojection;
/** Where the lens sees this far off, at this spot of the picture. */
vec3 placeAt(vec2 at, float away) {
  vec4 far = unprojection * vec4(at * 2. - 1., 1., 1.);
  return far.xyz / -far.z * away;
}
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`

export const FURTHEST = 400

/** The picture at half size, with how far off each point of it is in alpha. */
export const SHRINK = /* glsl */ `
varying vec2 vUv;
uniform sampler2D picture, depth;
uniform mat4 unprojection;
void main() {
  vec4 p = unprojection * vec4(vec3(vUv, texture2D(depth, vUv).x) * 2. - 1., 1.);
  gl_FragColor = vec4(texture2D(picture, vUv).rgb, min(-p.z / p.w, ${FURTHEST}.));
}`

/** Facing and distance at half size, from the depth of the picture. */
export const SURFACES = /* glsl */ `
varying vec2 vUv;
uniform sampler2D depth;
uniform vec2 texel;
uniform mat4 unprojection;
vec3 place(vec2 at) {
  vec4 p = unprojection * vec4(vec3(at, texture2D(depth, at).x) * 2. - 1., 1.);
  return p.xyz / p.w;
}
vec3 nearer(vec3 a, vec3 b) { return abs(a.z) < abs(b.z) ? a : b; }
void main() {
  vec3 p = place(vUv);
  vec3 dx = nearer(place(vUv + vec2(texel.x, 0.)) - p, p - place(vUv - vec2(texel.x, 0.)));
  vec3 dy = nearer(place(vUv + vec2(0., texel.y)) - p, p - place(vUv - vec2(0., texel.y)));
  gl_FragColor = vec4(normalize(cross(dx, dy)), min(-p.z, ${FURTHEST}.));
}`
