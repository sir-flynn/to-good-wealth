export const VERTEX_HEAD = /* glsl */ `
attribute vec4 surface;
varying vec4 vSurface;
varying vec3 vLocal;
varying vec3 vLocalNormal;
`

export const VERTEX_BODY = /* glsl */ `
vSurface = surface;
vLocal = position;
vLocalNormal = normal;
`

export const FRAGMENT_HEAD = /* glsl */ `
uniform float uLamps;
uniform float uTime;
uniform float uGrain;
varying vec4 vSurface;
varying vec3 vLocal;
varying vec3 vLocalNormal;

float hash3(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float stoneTone(vec3 p) {
  float cloud = noise3(p * 1.4) * .6 + noise3(p * 5.) * .4;
  float tone = .72 + cloud * .5;
  #ifdef FINE_GRAIN
    float vein = 1. - abs(sin((p.x * .7 + p.z * 1.3 + p.y + cloud * 1.6) * 2.4));
    tone += (noise3(p * 42.) - .5) * .12 - pow(vein, 14.) * .16;
  #endif
  return tone;
}
float timberTone(vec3 p, vec3 n) {
  float across = (abs(n.y) > .5 ? p.z : p.x + p.z) * 7.;
  float fade = fwidth(across);
  float edge = abs(fract(across) - .5);
  float gap = smoothstep(.5 - .06 - fade, .5, edge) * (1. - smoothstep(.25, .8, fade));
  return (.86 + hash3(vec3(floor(across), 3., 7.)) * .2) * (1. - .6 * gap);
}
`

// Seen from above, a true mirror would show only the ground at its feet. This one is aimed at the horizon instead: the glow value
// holds the height within the panel, sky above a ragged skyline, sand and rock (lit like the wall itself) below.
export const FRAGMENT_COLOUR = /* glsl */ `
int pattern = int(vSurface.w + .5);
float landInMirror = 0.;
float caustic = 1.;
vec3 mirrorNormal = vec3(0.);
if (pattern == 1 || pattern == 8 || pattern == 9) diffuseColor.rgb *= stoneTone(vLocal * uGrain);
else if (pattern == 2) diffuseColor.rgb *= timberTone(vLocal * uGrain, vLocalNormal);
else if (pattern == 3) {
  #ifdef FINE_GRAIN
    vec3 q = vec3(vLocal.xz * uGrain * 3.4, uTime * .25);
    float ripple = noise3(q + noise3(q * .7) * 1.6);
    caustic = .88 + .5 * pow(1. - abs(ripple * 2. - 1.), 4.);
  #endif
  diffuseColor.rgb *= .5 + .2 * caustic;
}
else if (pattern == 4) {
  vec3 seen = inverseTransformDirection(reflect(-normalize(vViewPosition), normalize(vNormal)), viewMatrix);
  seen = normalize(vec3(seen.x, 0., seen.z));
  float around = atan(seen.x, seen.z);
  seen = normalize(vec3(seen.x, mix(-.1, .42, vSurface.z), seen.z));
  mirrorNormal = normalize(normalize(vViewPosition) + (viewMatrix * vec4(seen, 0.)).xyz);
  vec3 spot = vec3(around * 5. + vLocal.x * 2.2, 2., vLocal.z * 2.2);
  float skyline = -.04 + .22 * noise3(spot) + .06 * noise3(spot * 4.);
  landInMirror = 1. - smoothstep(skyline - .015, skyline + .015, seen.y);
  float rocks = noise3(vec3(around * 14. + vLocal.x * 3., seen.y * 16., 1.));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.16, .10, .15), vec3(.46, .31, .34), rocks), landInMirror);
}
`

export const FRAGMENT_ROUGHNESS = /* glsl */ `
roughnessFactor = mix(vSurface.x, .35, landInMirror);
`

export const FRAGMENT_METALNESS = /* glsl */ `
metalnessFactor = vSurface.y * (1. - landInMirror);
`

export const FRAGMENT_NORMAL = /* glsl */ `
if (pattern == 4) normal = landInMirror > .5 ? normal : mirrorNormal;
else if (pattern == 3 && vLocalNormal.y > .5) {
  vec2 q = vLocal.xz * uGrain * 5.;
  q += 1.4 * sin(q.yx * .43 + uTime * .2);
  vec2 slope = vec2(cos(q.x * 1.7 + q.y * .6 + uTime * 1.1) + cos(q.x * 3.1 - q.y * 2.3 - uTime * 1.6) * .6,
    cos(q.y * 1.9 - q.x * .5 + uTime * .9) + cos(q.y * 3.7 + q.x * 1.9 + uTime * 1.4) * .6) * .5;
  #ifdef FINE_GRAIN
    // short waves break a highlight into points; they fade out before they are smaller than a pixel
    vec2 r = q + .9 * sin(q.yx * 2.1 + uTime * .7);
    vec2 pixel = fwidth(r);
    float near = 1. - smoothstep(.25, 1.1, max(pixel.x, pixel.y) * 9.);
    slope += near * vec2(cos(r.x * 7.3 + r.y * 3.1 + uTime * 2.3) + cos(r.x * 4.1 - r.y * 6.7 - uTime * 2.9),
      cos(r.y * 6.9 - r.x * 2.3 + uTime * 2.1) + cos(r.y * 5.7 + r.x * 6.1 + uTime * 2.6)) * .8;
  #endif
  normal = normalize(normal + (viewMatrix * vec4(slope.x, 0., slope.y, 0.)).xyz * .022);
}
`

/**
 * Flat surfaces would otherwise mirror the sun or moon as a white flare. Everything keeps its highlight below the point
 * where it blooms; water keeps only a glitter, in its own colour.
 */
export const FRAGMENT_LIGHT = /* glsl */ `
vec3 shine = reflectedLight.directSpecular;
float shineMost = max(max(shine.r, shine.g), shine.b);
if (pattern == 3) {
  vec3 tint = diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 1e-3));
  reflectedLight.directSpecular = mix(vec3(shineMost), shineMost * tint, .6) * .07 / (.07 + shineMost);
}
else reflectedLight.directSpecular = shine / (1. + shineMost);
`

export const FRAGMENT_EMISSIVE = /* glsl */ `
vec3 lampColour = pattern == 3 ? vColor.rgb * caustic : pattern == 5 ? vColor.rgb : vec3(1., .40, .12) * mix(vec3(1.), vColor.rgb, .35);
if (pattern != 4) totalEmissiveRadiance += lampColour * vSurface.z * uLamps;
`
