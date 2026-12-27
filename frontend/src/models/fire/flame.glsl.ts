/** Passes on the ray from the eye through the box that the flames burn in, in the units of the sculpture. */
export const FLAME_VERTEX = /* glsl */ `
varying vec3 vAt;
varying vec3 vEye;
void main() {
  vAt = position;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const NOISE = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}`

/**
 * A line of gas flame, gathered in STEPS steps along the ray through its box, so that it has depth from every side. With no
 * steps to spare it is one still shape. The flames thin out before every wall of the box, which is therefore never seen.
 */
export const FLAME_FRAGMENT = /* glsl */ `
uniform vec3 uSize;
uniform float uBurn, uTime, wind, rain;
varying vec3 vAt;
varying vec3 vEye;
${NOISE}

/** How thick the flame is at a point, and how hot. Along the line in heights of the box, up it from 0 to 1, across it from -1 to 1. */
vec2 flame(vec3 q) {
  float ends = smoothstep(0., .35, uSize.x / uSize.y * .5 - abs(q.x));
  #if STEPS > 0
    float t = uTime;
    float lean = (noise(vec3(q.x * 1.6, q.y * 1.7 - t * 1.5, t * .35)) - .5) * .75 + wind * .25 * sin(t * .8 + q.x * .7);
    float x = q.x + lean * q.y;
    // a slow swell along the line, and the separate tongues that stand up from it
    float tall = .16 + .3 * noise(vec3(x * .9, 3., t * .55)) + .8 * pow(noise(vec3(x * 3.6, q.z * .8, t * 1.25)), 2.);
    float lick = noise(vec3(x * 6.5, q.y * 3.2 - t * 3.1, q.z * 1.4 + t * .4));
    lick = lick * .64 + .36 * noise(vec3(x * 14., q.y * 7. - t * 5.2, q.z * 2.6 - t * .5));
    #if STEPS > 12
      // finer threads, which tear the tips away into licks of their own
      lick += (noise(vec3(x * 27., q.y * 11. - t * 7.4, q.z * 5. + t)) - .5) * (.2 + .34 * q.y);
    #endif
  #else
    float x = q.x;
    float tall = .42 + .13 * sin(x * 2.3 + 2.) * sin(x * 5.1) + .1 * sin(x * 9.7 + sin(x * 3.1)) + .07 * sin(x * 23.3 + 1.);
    float lick = .5 + .16 * sin(x * 15. + q.y * 5.) * q.y;
  #endif
  float up = q.y / (tall * (.55 + .45 * uBurn) * (1. - .2 * rain) * (.4 + .6 * ends));
  float body = 1. - abs(q.z) / mix(.85, .3, clamp(up, 0., 1.));
  float edge = 1. - up + (lick - .5) * (.5 + 1.1 * up);
  float thick = smoothstep(0., .42, edge) * smoothstep(0., .75, body) * ends;
  thick *= smoothstep(1., .8, q.y) * smoothstep(0., .03, q.y);
  // threads of hotter and cooler gas inside the body
  return vec2(thick, clamp(edge * .8 + (lick - .5) * 1.5 * smoothstep(0., .3, up), 0., 1.));
}

void main() {
  vec3 ray = normalize(vAt - vEye);
  // where the ray leaves the box
  vec3 far = (sign(ray) * uSize * .5 - vAt) / (ray + vec3(1e-6));
  float through = min(far.x, min(far.y, far.z));
  vec3 light = vec3(0.);
  float clear = 1.;
  #if STEPS > 0
    int steps = STEPS;
    // each pixel starts a little further along than the last, which hides the steps
    float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    start = mix(.5, start, STEPS > 12 ? .8 : .3);
  #else
    int steps = 1;
    float start = .5;
  #endif
  float stride = through / float(steps);
  for (int i = 0; i < steps; i++) {
    vec3 p = vAt + ray * stride * (float(i) + start);
    vec3 q = vec3(p.x / uSize.y, p.y / uSize.y + .5, p.z / uSize.z * 2.);
    vec2 here = flame(q);
    float amount = here.x * stride / uSize.z;
    vec3 colour = mix(vec3(.6, .03, .001), vec3(1.05, .17, .006), smoothstep(.0, .4, here.y));
    colour = mix(colour, vec3(1.7, .52, .035), smoothstep(.58, 1.05, here.y));
    // gas burns blue where it leaves the stones, before it has found its air
    float root = exp(-q.y * q.y * 190.) * (.25 + .6 * noise(vec3(q.x * 9., 1., uTime * .9)));
    colour = mix(colour, vec3(.014, .065, .42), root);
    light += clear * colour * amount;
    // the blue is all but clear; only the body hides what is behind it
    clear *= exp(-amount * HIDES * (1. - .7 * root));
  }
  gl_FragColor = vec4(light * BRIGHT * uBurn, (1. - clear) * .92 * uBurn);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
