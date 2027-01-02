import { Vector3 } from 'three'

/** The one hour of this evening: a low sun ahead and to the right, which throws long shadows towards the table. */
export const SUN = new Vector3(0.27, 0.235, -0.93).normalize()
/** How far the streets are below the floor of the balcony, in metres. */
export const STREETS = -300

const vec = ({ x, y, z }: Vector3) => `vec3(${[x, y, z].map(n => n.toFixed(5)).join(', ')})`

/**
 * The sky, and the haze that everything far away goes into, for every shader of the evening alike. What is reflected is worked out from the same few
 * lines, so there is no picture of the sky to make or to keep on the graphics card.
 */
export const AIR = /* glsl */ `
const vec3 SUN = ${vec(SUN)};
const float STREETS = ${STREETS.toFixed(1)};
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
/** How near a direction is to that of the sun, all round the horizon. */
float sunward(vec3 d) { float k = .5 + .5 * dot(d.xz, SUN.xz) / max(1e-4, length(d.xz) * length(SUN.xz)); return k * k; }
/** What the air itself looks like, towards the horizon. */
vec3 airAt(vec3 d) {
  float k = sunward(d), s = max(0., dot(d, SUN));
  return mix(vec3(.118, .108, .20), vec3(.43, .305, .285), smoothstep(.1, .98, k)) + vec3(1., .62, .33) * (.20 * pow(s, 9.) + .28 * pow(s, 60.));
}
vec3 skyAt(vec3 d) {
  float up = max(d.y, 0.), s = max(0., dot(d, SUN));
  vec3 high = mix(vec3(.048, .055, .15), vec3(.13, .135, .24), sunward(d));
  vec3 c = mix(airAt(vec3(d.x, 0., d.z)), high, 1. - exp(-up * 4.2));
  return c + vec3(1.5, 1.02, .6) * (.16 * pow(s, 22.) + .5 * pow(s, 260.)) + vec3(26., 18., 10.) * smoothstep(.99962, .9998, s);
}
/** The same with thin streaks of cloud, lit from beneath. */
vec3 cloudsAt(vec3 d) {
  vec3 c = skyAt(d);
  vec2 p = d.xz / (d.y + .06);
  float streaks = noise(p * vec2(.55, 1.5) + 3.) * .55 + noise(p * vec2(1.3, 4.2)) * .3 + noise(p * vec2(3., 11.)) * .15;
  float there = smoothstep(.47, .78, streaks) * smoothstep(.015, .11, d.y) * (1. - smoothstep(.35, .8, d.y));
  return mix(c, mix(vec3(.30, .18, .26), vec3(.95, .60, .44), sunward(d)), there * .7);
}
/** What a smooth thing mirrors from there: the sky above, and the lit haze over the city below. */
vec3 mirrored(vec3 d, float rough) { // the sun itself is left to whoever draws its spark
  vec3 below = mix(vec3(.07, .045, .10), airAt(d) * .7, exp(d.y * 5.) * .9);
  vec3 sharp = mix(below, min(skyAt(vec3(d.x, max(d.y, 0.), d.z)), vec3(2.2)), smoothstep(-.03 - rough * .5, .03 + rough * .5, d.y));
  return mix(sharp, mix(vec3(.11, .088, .12), airAt(d) * .85, .5 + .5 * d.y), rough * rough);
}
/** Light from all round on something that faces \`n\`. */
vec3 allRound(vec3 n) {
  vec3 side = mix(vec3(.115, .10, .215), vec3(.42, .295, .285), .5 + .5 * dot(n, normalize(vec3(SUN.x, .1, SUN.z))));
  return mix(mix(vec3(.09, .055, .11), side, smoothstep(-1., .15, n.y)), vec3(.20, .19, .33), max(0., n.y) * .6);
}
/** Lays the haze between the lens and a place over what is there: thicker low down, so the streets lie deeper in it than the roofs. */
vec3 hazed(vec3 c, vec3 eye, vec3 at) {
  vec3 to = at - eye;
  float far = length(to), a = (eye.y - STREETS) / 210., b = (at.y - STREETS) / 210., d = a - b;
  float thick = abs(d) < .01 ? exp(-a) : (exp(-b) - exp(-a)) / d;
  return mix(c, airAt(to / far), 1. - exp(-far * (.000045 + .0003 * thick)));
}
`
