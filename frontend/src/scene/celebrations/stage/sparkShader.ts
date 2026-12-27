/** What a spark is drawn as. */
export const SHAPE = { spark: 0, twinkle: 1, coin: 2, glow: 3 } as const

/**
 * Where every spark is follows from when it was lit, so nothing is worked out on the processor once it is. With WATER, the same sparks are
 * drawn where the still water below would show them.
 */
export const sparkVertex = /* glsl */ `
attribute vec4 lit;     // where, and when
attribute vec4 thrown;  // how fast, and how long it lasts
attribute vec4 tint;    // colour, and size
attribute vec4 goal;    // where it is drawn to, and how strongly
attribute vec4 manner;  // drag, fall, seconds of tail (for a glow, the share of its life it takes to brighten), shape
uniform float now, lamps;
varying vec2 at;
varying vec3 colour;
varying float strength;
varying float shape;

vec3 whereAt(float t) {
  t = max(t, 0.);
  float slowed = (1. - exp(-manner.x * t)) / manner.x;
  vec3 p = lit.xyz + thrown.xyz * slowed;
  p.y -= manner.y / manner.x * (t - slowed);
  float drawn = smoothstep(.2, 1., t / thrown.w);
  return mix(p, goal.xyz, goal.w * drawn * drawn);
}

void main() {
  float age = now - lit.w, u = age / thrown.w;
  if (u < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  shape = manner.w;
  at = position.xy * 2.;
  vec3 head = whereAt(age), corner;
  float away = distance(cameraPosition, head);
  if (shape < 1.5) {
    vec3 back = whereAt(age - manner.z);
    vec3 along = head - back;
    float reach = length(along);
    along = reach > 1e-4 ? along / reach : vec3(0., 1., 0.);
    vec3 across = normalize(cross(along, cameraPosition - head));
    float wide = max(tint.w, away * .0021) * WIDTH * mix(1.5, 1., lamps); // thin lines are lost against a bright sky
    corner = mix(back, head, position.y + .5) + (across * position.x + along * position.y * .6) * wide;
    strength = (1. - u * u) * smoothstep(0., .04, u);
    if (shape > .5) strength *= mix(1., .5 + .5 * sin(now * 15. + lit.w * 97. + tint.w * 9000.), smoothstep(.35, .7, u));
  } else {
    vec2 turned = position.xy;
    if (shape < 2.5) turned.x *= .25 + .75 * abs(cos(age * 5. + lit.w * 40.));
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    corner = head + (right * turned.x + up * turned.y) * tint.w;
    strength = shape < 2.5 ? smoothstep(0., .12, u) * (1. - smoothstep(.78, 1., u)) : smoothstep(0., manner.z, u) * pow(1. - smoothstep(manner.z, 1., u), 1.6);
    // in the mirror, which looks up from under the water, rippled water seen from high above would break a glow into hard-edged pieces
    if (shape > 2.5 && cameraPosition.y < 0.) strength *= 1. - smoothstep(.25, .45, (head.y - cameraPosition.y) / away);
  }
  colour = tint.rgb * mix(vec3(1.), vec3(1., .62, .6), shape < 1.5 ? u : 0.);
  #ifdef WATER
  if (corner.y < 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  // straight through the surface to where the reflection seems to be, and then back up to the surface
  vec3 under = vec3(corner.x, -corner.y, corner.z);
  corner = cameraPosition + (under - cameraPosition) * cameraPosition.y / (cameraPosition.y + corner.y);
  corner.x += sin(corner.z * 5. + now * 2.) * .0016 * away;
  corner.y = .012;
  float steep = normalize(cameraPosition - corner).y;
  strength *= .2 + .5 * pow(1. - steep, 2.);
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(corner, 1.);
}`

export const sparkFragment = /* glsl */ `
uniform float lamps, stars;
varying vec2 at;
varying vec3 colour;
varying float strength;
varying float shape;
void main() {
  float light, solid;
  if (shape < 1.5) {
    float along = at.y * .5 + .5, across = at.x * at.x;
    #ifdef HALO
    light = mix(exp(-across * 7.) * (1. - across), exp(-across * 34.) + .16 * (1. - across) * (1. - across), lamps);
    #else
    light = exp(-across * 5.) * (1. - across);
    #endif
    light *= along * along * (1. - smoothstep(.86, 1., along));
    solid = .95;
  } else if (shape < 2.5) {
    float r = length(at);
    light = (1. - smoothstep(.86, 1., r)) * (.55 + .6 * smoothstep(.55, .75, r) * (1. - smoothstep(.8, .95, r)) + .25 * exp(-r * r * 9.));
    solid = 1.4;
  } else {
    float r = min(length(at), 1.);
    light = exp(-r * r * 4.) * (1. - r * r) * GLOW;
    solid = .25;
  }
  light *= strength;
  // light alone would be lost in a bright sky, so until the stars are out a spark also covers some of what is behind it, and by day it is a deeper colour
  float day = (1. - lamps) * (shape < 2.5 ? 1. : 0.);
  vec3 c = colour * light * mix(1.15, POWER, lamps) * (1. - .3 * day);
  gl_FragColor = vec4(c, min(1., light * solid * (1. + 1.4 * day)) * mix(1., .3, stars));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
