export const ribbonVertex = /* glsl */ `
attribute vec3 onward;
attribute vec2 weave; // which edge, and how far along
uniform float reached, width;
varying float edge;
varying float behind;
varying float along;
void main() {
  edge = weave.x;
  along = weave.y;
  behind = reached - weave.y;
  vec3 across = normalize(cross(onward, cameraPosition - position));
  float thin = width * (.35 + .65 * exp(-max(behind, 0.) * 5.));
  gl_Position = projectionMatrix * viewMatrix * vec4(position + across * edge * thin, 1.);
}`

export const ribbonFragment = /* glsl */ `
uniform vec3 colour, warm;
uniform float lamps, left;
varying float edge;
varying float behind;
varying float along;
void main() {
  if (behind < 0.) discard;
  float across = edge * edge, tail = exp(-behind * 2.4), head = exp(-behind * 26.);
  float light = (exp(-across * 9.) + .22 * (1. - across)) * tail * left * smoothstep(0., .02, behind);
  vec3 c = mix(warm, colour, clamp(across * 1.4 + .25, 0., 1.)) * light * mix(1.2, POWER, lamps) * (1. + 1.4 * head);
  gl_FragColor = vec4(c, min(1., light) * mix(.95, .3, lamps));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
