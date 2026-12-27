export const RAIN_BOX = { size: 46, height: 20 }

export const rainVertex = /* glsl */ `
attribute vec4 drop;
uniform float skyTime, wind, rain;
varying float alpha;
varying float along;
void main() {
  float fall = mod(drop.y * ${RAIN_BOX.height}. - skyTime * (15. + drop.w * 5.), ${RAIN_BOX.height}.);
  vec3 streak = normalize(vec3(-.45 * wind, 1., -.12 * wind));
  vec3 at = vec3((drop.x - .5) * ${RAIN_BOX.size}., 0., (drop.z - .5) * ${RAIN_BOX.size}. - 2.) + streak * fall;
  vec3 toEye = cameraPosition - at;
  float dist = length(toEye);
  vec3 side = normalize(cross(streak, toEye));
  at += side * position.x * (.006 + dist * .0009) + streak * position.y * (.55 + drop.w * .5);
  along = position.y + .5;
  alpha = smoothstep(2., 9., dist) * step(drop.w, rain) * smoothstep(0., .4, rain);
  if (cameraPosition.y < 0.) alpha *= .1; // this is the mirror, whose ripples would bend each streak into a squiggle
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`

export const rainFragment = /* glsl */ `
uniform vec3 horizon;
varying float alpha;
varying float along;
void main() {
  gl_FragColor = vec4(horizon * .8 + .12, alpha * .34 * along * (1. - along) * 3.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
