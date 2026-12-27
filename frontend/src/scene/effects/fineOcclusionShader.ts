import { LENS } from './occlusionShaders'

/**
 * Finds the horizon on both sides of three slices through each point and measures how much of the sky, weighed as light falls
 * on a surface, is left between them (ground truth ambient occlusion, Jimenez and others, 2016). Steps crowd towards the point, so
 * one wide reach also draws the thin dark line where two things touch.
 */
export const FINE_OCCLUSION = `${LENS}
  #define SLICES 3
  #define STEPS 7
  #define PI 3.14159265
  uniform float radius;
  float weave(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec3 nearer(vec3 a, vec3 b) { return abs(a.z) < abs(b.z) ? a : b; }

  float horizon(vec3 p, vec3 view, vec2 reach, float lowest, float offset) {
    float highest = lowest;
    for (int i = 0; i < STEPS; i++) {
      float f = (float(i) + offset) / float(STEPS);
      vec2 away = reach * f * f;
      vec3 d = seen(vUv + away + sign(away) * texel * .75) - p;
      float far = length(d);
      highest = max(highest, mix(dot(d, view) / far, lowest, smoothstep(.35, 1., far / radius)));
    }
    return acos(clamp(highest, -1., 1.));
  }

  void main() {
    vec3 p = seen(vUv);
    if (-p.z > 90.) { gl_FragColor = vec4(1.); return; }
    vec3 dx = nearer(seen(vUv + vec2(texel.x, 0.)) - p, p - seen(vUv - vec2(texel.x, 0.)));
    vec3 dy = nearer(seen(vUv + vec2(0., texel.y)) - p, p - seen(vUv - vec2(0., texel.y)));
    vec3 n = normalize(cross(dx, dy)), view = normalize(-p);
    p += n * -p.z * 4e-4; // clear of its own surface, whose depth is only so exact
    vec2 reach = min(radius * .5 * vec2(projection[0][0], projection[1][1]) / -p.z, vec2(.25));
    float spin = weave(gl_FragCoord.xy), offset = .15 + .85 * weave(gl_FragCoord.yx + 17.), open = 0.;
    for (int i = 0; i < SLICES; i++) {
      float turn = (float(i) + spin) * PI / float(SLICES);
      vec3 along = vec3(cos(turn), sin(turn), 0.);
      vec3 axis = normalize(cross(along, view));
      vec3 flat_ = n - axis * dot(n, axis);
      float size = max(length(flat_), 1e-4), facing = clamp(dot(flat_, view) / size, 0., 1.);
      float lean = sign(dot(along - view * dot(along, view), flat_)) * acos(facing);
      float right = horizon(p, view, along.xy * reach, cos(lean + PI * .5), offset);
      float left = -horizon(p, view, -along.xy * reach, cos(lean - PI * .5), offset);
      open += size * .25 * (2. * facing + 2. * (left + right) * sin(lean) - cos(2. * left - lean) - cos(2. * right - lean));
    }
    gl_FragColor = vec4(vec3(clamp(open / float(SLICES), 0., 1.)), 1.);
  }`
