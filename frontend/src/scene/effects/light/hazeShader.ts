import { VIEW } from './viewShader'

const STEPS = 16
const RAYS = 20
export const LAMPS = 4

/**
 * The air itself: thicker near the water, lit by the sun or moon wherever the terrace does not shade it, glowing round lamps after
 * dark, and drawn into shafts by whatever stands before the sun. Alpha is how much of the scene gets through.
 */
export const HAZE = /* glsl */ `
${VIEW}
uniform sampler2D sunMap;
uniform mat4 sunMatrix, toWorld;
uniform vec3 keyFrom, keyColour, horizon, eye, sun, sunColour;
uniform vec4 lampAt[${LAMPS}];
uniform float lamps, density;
float airAt(float y) { return density * exp(-max(y, 0.) * .32); }

float sunlit(vec3 at) {
  vec3 p = (sunMatrix * vec4(at, 1.)).xyz;
  if (any(lessThan(p.xy, vec2(0.))) || any(greaterThan(p.xy, vec2(1.)))) return 1.;
  return step(p.z - .001, textureLod(sunMap, p.xy, 0.).r);
}

/** Light a lamp scatters towards the eye over the whole length of the ray, worked out exactly. */
float halo(vec3 from, vec3 along, float length_, vec3 lamp) {
  vec3 q = from - lamp;
  float b = dot(along, q), s = inversesqrt(max(dot(q, q) - b * b, .02));
  return s * (atan((length_ + b) * s) - atan(b * s));
}

void main() {
  float away = texture2D(surfaces, vUv).w;
  vec3 seen = placeAt(vUv, away), along = mat3(toWorld) * normalize(seen);
  float length_ = length(seen), span = min(length_, 60.), noise_ = dither(gl_FragCoord.xy);
  float towards = dot(along, keyFrom), forward = .35 + .65 * pow(max(towards * .5 + .5, 0.), 4.);
  vec3 air = keyColour * forward * .16 + horizon * .34, light = vec3(0.);
  float through = 1., stride = span / ${STEPS}.;
  for (int i = 0; i < ${STEPS}; i++) {
    vec3 at = eye + along * (float(i) + noise_) * stride;
    float thick = airAt(at.y) * stride, kept = exp(-thick);
    light += through * (1. - kept) * (keyColour * forward * .42 * sunlit(at) + air);
    through *= kept;
  }
  for (int i = 0; i < ${LAMPS}; i++) light += vec3(1., .5, .2) * halo(eye, along, length_, lampAt[i].xyz) * lampAt[i].w * lamps * (.12 + 20. * density);
  // shafts: how much open sky lies between here and the sun's place in the picture
  if (sun.z > .01) {
    vec2 to = (sun.xy - vUv);
    float open = 0., weight = 1., total = 0.;
    for (int i = 0; i < ${RAYS}; i++) {
      vec2 at = vUv + to * (float(i) + noise_) / ${RAYS}.;
      open += step(300., textureLod(surfaces, clamp(at, 0., 1.), 0.).w) * weight;
      total += weight;
      weight *= .97;
    }
    float spread = length(to * vec2(projection[1][1] / projection[0][0], 1.));
    open /= total;
    light += sunColour * sun.z * open * open * (exp(-spread * 3.2) * .5 + exp(-spread * 11.) * .5);
  }
  gl_FragColor = vec4(light, through);
}`
