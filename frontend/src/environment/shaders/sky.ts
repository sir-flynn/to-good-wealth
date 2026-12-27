import { noiseGlsl } from './noise'
import { richSkyGlsl } from './richSky'

/**
 * skyColour(direction): the whole sky down to the waterline, shared by the dome, the water and the light capture. RICH draws the
 * finest clouds and stars; BOUNCE puts the lit terrace underfoot, for the undersides of things to be lit by.
 */
export const skyGlsl = /* glsl */ `
uniform vec3 zenith, middle, horizon, glow, ridgeNear, ridgeFar, ridgeFoot, deep;
uniform vec3 glowDir, sunDir, moonDir, flashDir;
uniform vec2 drift;
uniform float glowAmount, stars, cloud, overcast, mist, flash, skyTime;
uniform sampler2D ridges;
${noiseGlsl}
#ifdef RICH
${richSkyGlsl}
#endif
#ifdef BOUNCE
uniform vec3 bounce;
#endif

float cloudShape(vec2 p) {
  float sum = 0., weight = .56;
  for (int i = 0; i < CLOUD_OCTAVES; i++) { sum += noise(p) * weight; p = p * 2.17 + 11.3; weight *= .46; }
  return sum;
}

vec3 gradient(float up, float toGlow) {
  vec3 low = mix(horizon, glow, pow(toGlow, 5.) * glowAmount);
  vec3 high = mix(middle, zenith, smoothstep(.12, .8, up));
  return mix(low, high, smoothstep(-.02, .16 + .16 * toGlow, up));
}

float starField(vec3 n) {
  vec2 p = n.xz / (1. + n.y) * 70., cell = floor(p);
  float pick = hash(cell);
  vec2 at = vec2(hash(cell + 7.), hash(cell + 19.)) * .6 + .2;
  float twinkle = .75 + .25 * sin(skyTime * (.5 + pick) + pick * 300.);
  return step(.9, pick) * smoothstep(.11, .02, length(p - cell - at)) * twinkle * (.4 + fract(pick * 91.) * .9);
}

vec3 discs(vec3 n) {
  float sun = acos(clamp(dot(n, sunDir), -1., 1.)), moon = acos(clamp(dot(n, moonDir), -1., 1.));
  float up = smoothstep(-.06, .03, sunDir.y);
  // Reflected, the moon is a soft upright streak: a sharp disc looks like a hole in moving water.
  if (cameraPosition.y < 0.) {
    vec3 off = n - moonDir;
    moon = length(vec3(off.x, off.y * .3, off.z));
  }
  vec3 c = glow * up * (smoothstep(.034, .030, sun) * 3.2 + exp(-sun * 9.) * .55);
  float face = .86 + .14 * noise(n.xy * 95. + 4.);
  c += vec3(.86, .84, 1.) * smoothstep(.01, .12, moonDir.y) * ((cameraPosition.y < 0. ? .4 * smoothstep(.055, .0, moon) : smoothstep(.026, .0235, moon) * 1.5 * face) + exp(-moon * 11.) * .11);
  return c * (1. - .85 * max(overcast, mist * .6));
}

vec3 withRidges(vec3 c, vec3 n) {
  float rise = n.y / max(length(n.xz), 1e-4), soft = max(fwidth(n.y), 1e-5);
  vec3 tops = texture2D(ridges, vec2(atan(n.x, -n.z) / 6.2831853 + .5, .5)).rgb;
  vec3 cover = smoothstep(tops + soft, tops - soft, vec3(rise));
  vec3 height = clamp(rise / tops, 0., 1.);
  vec3 mid = mix(ridgeNear, ridgeFar, .43);
  c = mix(c, mix(ridgeFoot, ridgeFar, height.b), cover.b);
  c = mix(c, mix(mix(mid, ridgeFoot, .5), mid, height.g), cover.g);
  return mix(c, mix(mix(ridgeNear, ridgeFoot, .2), ridgeNear, height.r), cover.r);
}

vec3 skyColour(vec3 n, float detail) {
  vec3 up = vec3(n.x, abs(n.y), n.z);
  // Clamped because rounding can dip below zero straight opposite, and pow() then poisons the light capture.
  float toGlow = clamp(dot(normalize(up.xz + 1e-5), glowDir.xz) * .5 + .5, 0., 1.);
  vec3 c = gradient(up.y, toGlow);
  #ifdef STARS
  // Seen from below the waterline this is the mirror pass, where bright stars would smear into rain.
  float lit = stars * detail * (cameraPosition.y < 0. ? .12 : 1.);
  #ifdef RICH
  if (cameraPosition.y < 0.) lit *= .25; // the finest mirror is sharp enough to show them as specks of dust
  if (lit > 0.) c += richStars(up) * lit * smoothstep(.0, .22, up.y);
  #else
  if (lit > 0.) c += vec3(.80, .78, 1.) * starField(up) * lit * smoothstep(.02, .07, up.y);
  #endif
  #endif
  // Likewise the discs: ripples break them into the glitter that the water adds for itself.
  vec3 lights = discs(up) * detail * (cameraPosition.y < 0. ? .1 : 1.);
  #ifdef RICH
  // the sun burns through thin cloud, so it goes on top
  c = richClouds(c + embers(up, toGlow), up, toGlow, lights);
  #else
  c += lights;
  #endif
  #if CLOUD_OCTAVES > 0 && !defined(RICH)
  vec2 p = up.xz / (up.y + .16);
  float body = cloudShape(p * vec2(1.1, 1.9) + drift);
  float cover = smoothstep(.86 - cloud * .52, 1.06 - cloud * .42, body) * smoothstep(.0, .09, up.y);
  vec3 bright = mix(horizon, glow, toGlow * toGlow * glowAmount) * 1.12, shade = mix(middle, horizon, .35);
  c = mix(c, mix(bright, shade, clamp(body * 1.1 - .1 + overcast * .35, 0., 1.)), cover * (.5 + .35 * overcast));
  #endif
  c = mix(c, horizon, mist * .55 * smoothstep(.5, .0, up.y));
  float near = max(dot(normalize(up.xz + 1e-5), flashDir.xz), 0.);
  c += vec3(.62, .52, .86) * flash * pow(near, 6.) * smoothstep(.55, .0, up.y) * .5;
  c = withRidges(c, up);
  vec3 below = deep * 2.2;
  #ifdef BOUNCE
  below = mix(below, bounce, smoothstep(-.1, -.7, n.y));
  #endif
  return mix(c, below, smoothstep(0., -.25, n.y));
}`

export const skyVertex = /* glsl */ `
varying vec3 direction;
void main() {
  direction = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = p.xyww;
}`

export const skyFragment = /* glsl */ `
uniform float boost, detail;
varying vec3 direction;
${skyGlsl}
void main() {
  gl_FragColor = vec4(skyColour(normalize(direction), detail) * boost, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
