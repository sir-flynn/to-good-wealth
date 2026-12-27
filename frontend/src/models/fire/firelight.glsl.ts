export const FIRELIGHT_VERTEX = /* glsl */ `
attribute vec4 surface;
varying vec4 vSurface;
varying vec3 vColour;
varying vec3 vAt;
varying vec3 vFacing;
varying vec3 vEye;
void main() {
  vSurface = surface;
  vColour = color;
  vAt = position;
  vFacing = normal;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
  // multiplied in the same order as three does, so that both drawings round to the same depth
  vec4 seen = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * seen;
}`

/** What the fire adds to the sculpture round it: light on stone, and a broken reflection in still water. */
export const FIRELIGHT_FRAGMENT = /* glsl */ `
uniform vec3 uFire;
uniform float uLength, uBurn, uTime;
uniform vec3 uShades[SHADES];
varying vec4 vSurface;
varying vec3 vColour;
varying vec3 vAt;
varying vec3 vFacing;
varying vec3 vEye;

const vec3 GLOW = vec3(1., .36, .085);

/** 0 where a floor or a ceiling stands between here and the fire. */
float unhidden(vec3 from) {
  float open = 1.;
  for (int i = 0; i < SHADES; i++) {
    float across = (uShades[i].x - vAt.y) / (from.y - vAt.y + 1e-5);
    if (across < .02 || across > .98) continue;
    float z = mix(vAt.z, from.z, across);
    open *= 1. - smoothstep(-.012, .012, z - uShades[i].y) * smoothstep(-.012, .012, uShades[i].z - z);
  }
  return open;
}

/** Each stretch of the line has its own unrest. */
float flicker(float along) {
  return .86 + .1 * sin(uTime * 7.1 + along * 23.) * sin(uTime * 3.3 + along * 9.) + .09 * sin(uTime * 11.7 - along * 31.);
}

vec3 onStone(vec3 normal) {
  float light = 0.;
  for (int i = 0; i < LAMPS; i++) {
    float along = (float(i) + .5) / float(LAMPS) - .5;
    vec3 from = uFire + vec3(along * uLength, 0., 0.);
    vec3 path = from - vAt;
    float square = dot(path, path) + .003;
    light += flicker(along) * max(dot(normal, path) / sqrt(square), 0.) / square * unhidden(from);
  }
  return vColour * GLOW * light / float(LAMPS) * .045;
}

/** The share of the ripples that lean just far enough to throw the fire at the eye, broken into moving points. */
vec3 onWater() {
  vec3 toEye = normalize(vEye - vAt);
  vec3 path = vec3(clamp(vAt.x, uFire.x - uLength * .5, uFire.x + uLength * .5), uFire.yz) - vAt;
  vec3 middle = normalize(toEye + normalize(path));
  vec2 lean = middle.xz / middle.y;
  vec2 q = vAt.xz * vec2(64., 170.);
  q += 1.9 * sin(q.yx * vec2(.31, .43) + uTime * vec2(.9, .7)) + .8 * sin(q.yx * .83 - uTime);
  float ripple = sin(q.x + uTime * 1.3) * sin(q.y - uTime * 1.9) + .6 * sin(q.x * .53 - q.y * .71 + uTime * 1.1);
  float glint = smoothstep(-.4, 1.6, ripple) * 1.3 + .22;
  // brighter where the flames stand taller
  float column = .85 + .25 * sin(vAt.x * 19. + sin(uTime * 1.7 + vAt.x * 13.));
  return GLOW * exp(-dot(lean, lean) * 9.) * glint * column * flicker(vAt.x) * .42;
}

void main() {
  vec3 normal = normalize(vFacing) * (gl_FrontFacing ? 1. : -1.);
  bool water = vSurface.w > 2.5 && vSurface.w < 3.5 && normal.y > .5;
  gl_FragColor = vec4((water ? onWater() : onStone(normal)) * uBurn, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
