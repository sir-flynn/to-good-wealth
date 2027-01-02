export const LENS = `
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform vec2 texel;
  uniform mat4 projection, unprojection;
  vec3 seen(vec2 at) {
    vec4 p = unprojection * vec4(vec3(at, texture2D(tDepth, at).x) * 2. - 1., 1.);
    return p.xyz / p.w;
  }
  /** The same for how far in front of the lens alone, which is all that most taps ask for. */
  float deep(vec2 at) { return -1. / ((texture2D(tDepth, at).x * 2. - 1.) * unprojection[2][3] + unprojection[3][3]); }`

/** Sixteen taps over the hemisphere above each point; its normal comes from the nearer neighbour on each axis. */
export const OCCLUSION = `${LENS}
  uniform float radius;
  float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec3 nearer(vec3 a, vec3 b) { return abs(a.z) < abs(b.z) ? a : b; }
  void main() {
    vec3 p = seen(vUv);
    if (-p.z > 60.) { gl_FragColor = vec4(1.); return; }
    vec3 dx = nearer(seen(vUv + vec2(texel.x, 0.)) - p, p - seen(vUv - vec2(texel.x, 0.)));
    vec3 dy = nearer(seen(vUv + vec2(0., texel.y)) - p, p - seen(vUv - vec2(0., texel.y)));
    vec3 n = normalize(cross(dx, dy));
    vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.)));
    vec3 b = cross(n, t);
    float hidden = 0., spin = hash(gl_FragCoord.xy) * 6.2832;
    for (int i = 0; i < 16; i++) {
      float f = (float(i) + .5) / 16., a = float(i) * 2.39996 + spin;
      vec3 d = (t * cos(a) + b * sin(a)) * sqrt(f) + n * sqrt(1. - f);
      vec3 s = p + n * .015 + d * radius * (.08 + .92 * fract(float(i) * .618 + hash(gl_FragCoord.yx)));
      vec4 c = projection * vec4(s, 1.);
      float z = deep(c.xy / c.w * .5 + .5);
      hidden += step(s.z + .012, z) * smoothstep(0., 1., radius / abs(p.z - z));
    }
    gl_FragColor = vec4(vec3(1. - hidden / 16.), 1.);
  }`

/** One direction of a blur that stops at edges. */
export const SMOOTH = `${LENS}
  uniform sampler2D source;
  uniform vec2 step;
  void main() {
    float z = deep(vUv), sum = 0., weight = 0.;
    for (int i = -4; i <= 4; i++) {
      vec2 at = vUv + step * float(i);
      float k = exp(-float(i * i) / 9.) * exp(-abs(deep(at) - z) * 5.);
      sum += texture2D(source, at).x * k;
      weight += k;
    }
    gl_FragColor = vec4(vec3(sum / max(weight, 1e-4)), 1.);
  }`

/** Shades towards violet rather than black, and leaves lamps alone. */
const TINT = `
  vec4 tinted(vec4 c, float open) {
    float bright = smoothstep(1.2, 2.5, dot(c.rgb, vec3(.3, .6, .1)));
    return vec4(c.rgb * mix(mix(vec3(.16, .08, .24), vec3(1.), pow(open, 1.4)), vec3(1.), bright), 1.);
  }`

export const MIX = `
  varying vec2 vUv;
  uniform sampler2D shade, picture;
  ${TINT}
  void main() { gl_FragColor = tinted(texture2D(picture, vUv), texture2D(shade, vUv).x); }`

/** For a picture larger than its shade: takes it only from neighbours that lie as far away, so that none leaks past an edge. */
export const FINE_MIX = `${LENS}
  uniform sampler2D shade, picture;
  ${TINT}
  void main() {
    vec2 at = vUv / texel - .5, base = floor(at), f = at - base;
    float z = deep(vUv), open = 0., total = 0.;
    for (int i = 0; i < 4; i++) {
      vec2 by = vec2(i & 1, i >> 1), q = (base + by + .5) * texel, near = mix(1. - f, f, by);
      float k = (near.x * near.y + 1e-3) / (1e-3 + abs(deep(q) - z) / -z);
      open += texture2D(shade, q).x * k;
      total += k;
    }
    gl_FragColor = tinted(texture2D(picture, vUv), open / total);
  }`
