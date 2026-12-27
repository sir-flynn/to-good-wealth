import { fineWaterGlsl } from './fineWater'
import { skyGlsl } from './sky'

export const waterVertex = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 mirrored;
varying vec3 world;
void main() {
  mirrored = textureMatrix * vec4(position, 1.);
  world = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
}`

/** One material in four grades: FINE reflects each thing as far away as it is, MIRROR the scene as a flat picture, RIPPLES the sky alone, none is a calm gradient. */
export const waterFragment = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec3 far, sparkle;
uniform vec2 flow;
uniform float wind, rain, boost;
varying vec4 mirrored;
varying vec3 world;
${skyGlsl}

float ring(vec2 p, float salt) {
  vec2 cell = floor(p), at = vec2(hash(cell + salt), hash(cell + salt + 31.)) * .4 + .3;
  float clock = skyTime * .9 + hash(cell + salt + 5.) * 7., age = fract(clock);
  float wet = step(hash(cell + salt + floor(clock) * 3.1), rain * .8);
  float edge = (length(p - cell - at) - age * .28) / (.018 + age * .02);
  return exp(-edge * edge) * (1. - age) * (1. - age) * wet;
}

float rings(float dist) {
  if (rain < .01 || dist > 60.) return 0.;
  return (ring(world.xz * 1.1, 0.) + ring(world.xz * 1.7 + 4.7, 13.)) * smoothstep(60., 14., dist);
}

#ifdef FINE
${fineWaterGlsl}
#else
float swell(vec2 p) {
  return noise(p * vec2(.7, 1.6) + flow) * .6 + noise(p * vec2(2.1, 4.3) + 9. + flow * 1.7) * .3 + noise(p * vec2(5., 9.) + 3. - flow * 2.3) * .1;
}

vec2 surface(float dist) {
  #ifdef RIPPLES
  vec2 e = vec2(.03, 0.);
  float here = swell(world.xz);
  vec2 slope = vec2(swell(world.xz + e.xy) - here, swell(world.xz + e.yx) - here) / e.x;
  slope *= .5 + 6. * wind * wind;
  #ifndef MIRROR
  slope /= 1. + dist * dist / 900.;
  #endif
  return slope;
  #else
  return vec2(0.);
  #endif
}

vec3 reflection(vec3 view, vec3 normal, vec2 slope, float dist) {
  #ifdef MIRROR
  vec2 q = mirrored.xy / mirrored.w + slope * .0011;
  float spread = .0016 * (1. + wind * 1.6);
  vec3 sum = texture2D(tDiffuse, q).rgb;
  float total = 1.;
  for (int i = 1; i <= TAPS; i++) {
    float k = 1. - float(i) * .22;
    vec2 o = vec2(0., float(i) * spread);
    sum += (texture2D(tDiffuse, q + o).rgb + texture2D(tDiffuse, q - o).rgb) * k;
    total += 2. * k;
  }
  return sum / total;
  #else
  return skyColour(reflect(-view, normal), 0.) * boost;
  #endif
}

vec3 glitter(vec3 view, vec2 slope, vec3 light) {
  float shine = max(dot(reflect(-view, normalize(vec3(-slope.x, 16., -slope.y))), light), 0.);
  return sparkle * (pow(shine, 420.) * 1.1 + pow(shine, 40.) * .10);
}
#endif

void main() {
  vec3 toEye = cameraPosition - world;
  float dist = length(toEye);
  vec3 view = toEye / dist;
  #ifdef FINE
  vec3 water = ripples(world.xz);
  vec2 slope = water.xy;
  vec3 found = mirrorAt(view, slope, water.z);
  float fresnel = .30 + .70 * pow(1. - max(dot(view, normalize(vec3(-slope.x, 1., -slope.y))), 0.), 3.);
  #else
  vec2 slope = surface(dist);
  vec3 found = reflection(view, normalize(vec3(-slope.x, 40., -slope.y)), slope, dist);
  float fresnel = .30 + .70 * pow(1. - max(view.y, 0.), 3.) - slope.y * .012;
  #endif
  // From high above, as on a phone, the sun's reflection falls across the board, so it is held back there.
  float steep = smoothstep(.55, .8, view.y);
  #ifdef FINE
  found = mix(min(found, vec3(8.)), eased(found, .7), steep);
  #else
  found = min(found, vec3(mix(8., .9, steep)));
  #endif
  vec3 c = mix(deep, found, clamp(fresnel, 0., 1.));
  #ifdef RIPPLES
  vec3 light = sunDir.y > -.03 ? sunDir : moonDir;
  // Glitter belongs to the distance; close to the board, or from high above, it would compete with the icons.
  float calm = (1. - .7 * smoothstep(.12, .42, view.y)) * (1. - .85 * steep);
  #ifdef FINE
  c += calm * glint(view, light, slope, water.z, choppy(world.xz));
  #else
  c += calm * glitter(view, slope, light);
  #endif
  c += horizon * boost * rings(dist) * .32;
  #endif
  c = mix(c, far * boost, smoothstep(120., 700., dist) * .45);
  c = mix(c, horizon * boost, mist * .5 * smoothstep(25., 260., dist));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
