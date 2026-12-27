import { VIEW } from './viewShader'

/** One direction of a blur that keeps to the surface it started on. */
export const SPREAD = /* glsl */ `
${VIEW}
uniform sampler2D source;
uniform vec2 step_;
void main() {
  vec4 here = texture2D(surfaces, vUv), sum = vec4(0.);
  float total = 0.;
  for (int i = -4; i <= 4; i++) {
    vec2 at = vUv + step_ * float(i);
    vec4 there = texture2D(surfaces, at);
    float k = exp(-float(i * i) / 10.) * exp(-abs(there.w - here.w) * 14. / here.w) * (.05 + pow(max(dot(there.xyz, here.xyz), 0.), 6.));
    sum += texture2D(source, at) * k;
    total += k;
  }
  gl_FragColor = sum / max(total, 1e-4);
}`

/** Lays the gathered light and the haze over the picture, taking each point's from whichever small texel shares its depth. */
export const LAY = /* glsl */ `
varying vec2 vUv;
uniform sampler2D picture, surfaces, bounce, haze, depth;
uniform vec2 texel;
uniform mat4 unprojection;
void main() {
  vec3 c = texture2D(picture, vUv).rgb;
  vec4 p = unprojection * vec4(vec3(vUv, texture2D(depth, vUv).x) * 2. - 1., 1.);
  float away = min(-p.z / p.w, 400.);
  vec2 q = vUv / texel - .5, corner = floor(q), f = q - corner;
  vec3 light = vec3(0.);
  vec4 air = vec4(0.);
  float total = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i & 1, i >> 1), at = (corner + o + .5) * texel;
    vec2 near = mix(1. - f, f, o);
    float k = (near.x * near.y + 1e-3) / (1e-3 + abs(texture2D(surfaces, at).w - away) / away);
    light += texture2D(bounce, at).rgb * k;
    air += texture2D(haze, at) * k;
    total += k;
  }
  light /= total;
  air /= total;
  // the picture holds no separate colour for each surface, so it is guessed from how the surface already looks
  float most = max(c.r, max(c.g, c.b));
  vec3 paint = mix(vec3(.42, .38, .42), c / max(most, 1e-3), .55) * min(1., .25 + most * 1.6);
  c += light * paint * (1. - smoothstep(.3, 1.3, most)) * .8;
  gl_FragColor = vec4(c * air.a + air.rgb, 1.);
}`
