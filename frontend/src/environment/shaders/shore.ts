/** Upright, or with MIRRORED laid on the water where its reflection would be seen. */
export const shoreVertex = /* glsl */ `
attribute float kind;
varying vec3 vNormal;
varying float vKind;
varying float vDistance;
varying float vHeight;
void main() {
  vNormal = normal;
  vKind = kind;
  vHeight = position.y;
  vDistance = distance(position, cameraPosition);
  #ifdef MIRRORED
  float up = max(position.y, 0.);
  vec3 below = vec3(position.x, -up, position.z);
  vec3 onWater = mix(cameraPosition, below, cameraPosition.y / (cameraPosition.y + up));
  gl_Position = projectionMatrix * viewMatrix * vec4(onWater, 1.);
  gl_Position.z -= gl_Position.w * 1e-4;
  #else
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  #endif
}`

export const shoreFragment = /* glsl */ `
uniform vec3 ridgeNear, ridgeFar, ridgeFoot, horizon, keyFrom;
uniform float mist, lamps, wind, boost;
uniform vec4 uRainwater;
varying vec3 vNormal;
varying float vKind;
varying float vDistance;
varying float vHeight;
void main() {
  float light = smoothstep(.45, .95, dot(normalize(vNormal), keyFrom));
  int kind = int(vKind + .5);
  vec3 c = mix(ridgeNear * .8, ridgeFoot, light * .45);
  if (kind == 1) c = mix(ridgeFoot, horizon, .35);
  else if (kind == 2) c = ridgeNear * .42;
  else if (kind == 3) c = mix(ridgeNear * .8, vec3(1.9, .95, .38), lamps);
  if (kind != 3) c = mix(c, horizon, max(normalize(vNormal).y, 0.) * .3 * uRainwater.x) * (1. - .34 * uRainwater.x); // dark with rain, and shining on top
  float far = smoothstep(320., 1250., vDistance);
  c = mix(c, mix(ridgeNear, ridgeFoot, .22), far * (kind == 3 ? .3 : .8));
  c = mix(c, horizon, mist * .6 * smoothstep(60., 600., vDistance));
  float cover = 1.;
  #ifdef MIRRORED
  cover = (.72 - .35 * wind) * smoothstep(-.2, .5, vHeight);
  #endif
  gl_FragColor = vec4(c * boost, cover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
