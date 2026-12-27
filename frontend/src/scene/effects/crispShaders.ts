/**
 * Gathers a picture drawn larger than the screen into one of the screen's size, with a filter (Catmull and Rom's) that keeps
 * fine lines fine. It averages light rather than its code values, and never leaves the range of the pixels in the middle, so lamps
 * and icons get no halo.
 */
export const GATHER = `
  uniform sampler2D source;
  uniform vec2 sourceSize, size;
  float weigh(float x) {
    x = abs(x);
    return x < 1. ? (1.5 * x - 2.5) * x * x + 1. : x < 2. ? ((-.5 * x + 2.5) * x - 4.) * x + 2. : 0.;
  }
  void main() {
    vec2 ratio = sourceSize / size, at = gl_FragCoord.xy * ratio - .5;
    ivec2 from = ivec2(ceil(at - 2. * ratio)), to = ivec2(floor(at + 2. * ratio)), last = ivec2(sourceSize) - 1;
    vec3 sum = vec3(0.), low = vec3(1.), high = vec3(0.);
    float total = 0.;
    for (int y = from.y; y <= to.y; y++) {
      float across = weigh((float(y) - at.y) / ratio.y);
      for (int x = from.x; x <= to.x; x++) {
        vec3 c = texelFetch(source, clamp(ivec2(x, y), ivec2(0), last), 0).rgb;
        c *= c;
        float k = weigh((float(x) - at.x) / ratio.x) * across;
        sum += c * k;
        total += k;
        if (k > .1) { low = min(low, c); high = max(high, c); }
      }
    }
    gl_FragColor = vec4(sqrt(clamp(sum / total, low, high)), 1.);
  }`

/**
 * Sharpens each pixel only as far as its neighbours leave room for (after AMD's contrast adaptive sharpening): stone and
 * timber gain bite, while an edge that is already stark is left as it is.
 */
export const SHARPEN = `
  uniform sampler2D source;
  uniform float sharpness;
  vec3 tap(ivec2 by) { return texelFetch(source, clamp(ivec2(gl_FragCoord.xy) + by, ivec2(0), textureSize(source, 0) - 1), 0).rgb; }
  void main() {
    vec3 a = tap(ivec2(-1, 1)), b = tap(ivec2(0, 1)), c = tap(ivec2(1, 1));
    vec3 d = tap(ivec2(-1, 0)), e = tap(ivec2(0)), f = tap(ivec2(1, 0));
    vec3 g = tap(ivec2(-1, -1)), h = tap(ivec2(0, -1)), i = tap(ivec2(1, -1));
    vec3 low = min(min(min(d, e), min(f, b)), h), high = max(max(max(d, e), max(f, b)), h);
    low += min(low, min(min(a, c), min(g, i)));
    high += max(high, max(max(a, c), max(g, i)));
    vec3 room = sqrt(clamp(min(low, 2. - high) / max(high, vec3(1e-4)), 0., 1.));
    vec3 k = -room * mix(.125, .2, sharpness);
    gl_FragColor = vec4(clamp(((b + d + f + h) * k + e) / (1. + 4. * k), 0., 1.), 1.);
  }`
