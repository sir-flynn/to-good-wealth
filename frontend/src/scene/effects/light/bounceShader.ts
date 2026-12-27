import { VIEW } from './viewShader'

const TAPS = 20

/**
 * Light handed on from one surface to the next: lamp strips on the stone beside them, pools on the undersides over them, warm
 * walls on the terrace. Each point gathers from what the picture shows around it. The alpha channel is left for the haze.
 */
export const BOUNCE = /* glsl */ `
${VIEW}
uniform sampler2D picture;
uniform float reach, sizes;
void main() {
  vec4 here = texture2D(surfaces, vUv);
  if (here.w > 55.) { gl_FragColor = vec4(0.); return; }
  vec3 p = placeAt(vUv, here.w), n = here.xyz, sum = vec3(0.);
  vec2 wide = min(reach / here.w * vec2(projection[0][0], projection[1][1]) * .5, vec2(.22));
  float spin = dither(gl_FragCoord.xy) * 6.2831853, start = dither(gl_FragCoord.yx + 17.);
  for (int i = 0; i < ${TAPS}; i++) {
    float out_ = (float(i) + .3 + .7 * start) / ${TAPS}., turn = float(i) * 2.39996323 + spin;
    vec2 at = vUv + vec2(cos(turn), sin(turn)) * out_ * wide;
    if (at.x < 0. || at.y < 0. || at.x > 1. || at.y > 1.) continue;
    vec4 there = textureLod(surfaces, at, 0.);
    vec3 to = placeAt(at, there.w) - p;
    float far2 = dot(to, to), near = 1. - smoothstep(reach * .5, reach, sqrt(far2));
    to *= inversesqrt(far2 + 1e-5);
    vec3 light = min(textureLod(picture, at, 1. + out_ * sizes).rgb, vec3(4.));
    // taps crowd towards the middle, so each stands for an area that grows with its distance
    sum += light * max(dot(n, to) - .04, 0.) * (.25 + .75 * max(-dot(there.xyz, to), 0.)) * near * out_ / (far2 + .06);
  }
  gl_FragColor = vec4(sum * reach * reach * 2. / ${TAPS}., 0.);
}`
