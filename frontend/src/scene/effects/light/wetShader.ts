import { VIEW } from './viewShader'

const STEPS = 28

/**
 * What wet paving mirrors: windows, lamps and pieces drawn out along the stone, clearest where the rain lies in puddles. Only
 * level surfaces above the lake take part, as the lake has a mirror of its own. Added to the haze, which is laid over the picture.
 */
export const WET = /* glsl */ `
${VIEW}
uniform sampler2D picture;
uniform mat4 toWorld;
uniform float rain;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  gl_FragColor = vec4(0.);
  vec4 here = texture2D(surfaces, vUv);
  if (here.w > 45.) return;
  vec3 p = placeAt(vUv, here.w), up = transpose(mat3(toWorld)) * vec3(0., 1., 0.);
  float level = smoothstep(.9, .98, dot(here.xyz, up));
  vec3 world = (toWorld * vec4(p, 1.)).xyz;
  level *= smoothstep(.05, .08, world.y);
  if (level <= 0.) return;
  vec3 view = normalize(p), ray = reflect(view, up);
  float puddle = smoothstep(.42, .66, noise(world.xz * 1.3) * .65 + noise(world.xz * 3.7 + 9.) * .35);
  float sheen = .02 + .98 * pow(1. - max(dot(-view, up), 0.), 4.);
  float start = dither(gl_FragCoord.xy), before = 0.;
  for (int i = 0; i < ${STEPS}; i++) {
    float gone = .06 + 9. * pow((float(i) + start) / ${STEPS}., 1.7);
    vec3 at = p + ray * gone;
    if (at.z > -.1) return;
    vec4 clip = projection * vec4(at, 1.);
    vec2 uv = clip.xy / clip.w * .5 + .5;
    if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return;
    float behind = -at.z - textureLod(surfaces, uv, 0.).w;
    if (behind > .02 && behind < .12 + (gone - before) * 1.5) {
      float edge = smoothstep(0., .08, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));
      vec3 seen = min(textureLod(picture, uv, 1. + min(gone * mix(1.1, .3, puddle), 4.)).rgb, vec3(2.2));
      gl_FragColor = vec4(seen * sheen * mix(.45, 1.25, puddle) * level * edge * min(rain * 1.5, 1.), 0.);
      return;
    }
    before = gone;
  }
}`
