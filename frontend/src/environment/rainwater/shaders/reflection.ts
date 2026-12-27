const STEPS = { clear: 12, blurred: 7 }
/** Any fewer, and a wall close to the water shows in it as a stack of stripes. */
const HALVINGS = 6

/**
 * What a ray from a wet surface meets, looked up in the picture of the frame before: the colour, and in w how sure it is,
 * or below nothing if there is open sky all the way.
 * It goes in growing strides until it passes behind something, then halves its way back to just where that was.
 */
export const waterReflectionGlsl = /* glsl */ `
uniform sampler2D uSeen;
uniform mat4 uSeenFrom;
/** Read exactly: a blend of near and far would be a surface that is not there. */
float waterAway(vec2 uv) { return texelFetch(uSeen, ivec2(uv * vec2(textureSize(uSeen, 0))), 0).a; }
vec4 waterSeen(vec3 at, vec3 ray, bool clear) {
  int steps = clear ? ${STEPS.clear} : ${STEPS.blurred};
  float blur = clear ? .25 : 1.6;
  vec4 from = uSeenFrom * vec4(at, 1.), towards = uSeenFrom * vec4(ray, 0.);
  // nothing on the terrace stands higher than this, so a ray that gets there has only sky ahead
  float furthest = ray.y > .01 ? min(11., (3.2 - at.y) / ray.y) : 11., before = .015;
  for (int i = 0; i < steps; i++) {
    float gone = .03 + 11. * pow((float(i) + .6) / float(steps), 2.1);
    if (gone > furthest) break;
    vec4 clip = from + towards * gone;
    if (clip.w < .1) return vec4(0.);
    vec2 uv = clip.xy / clip.w * .5 + .5;
    if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return vec4(0.);
    float behind = clip.w - waterAway(uv);
    if (behind > .01 && behind < .1 + (gone - before) * 1.4) {
      float near = before, far = gone;
      for (int k = 0; k < ${HALVINGS}; k++) {
        float middle = (near + far) * .5;
        clip = from + towards * middle;
        uv = clip.xy / clip.w * .5 + .5;
        if (clip.w > waterAway(uv) + .01) far = middle;
        else near = middle;
      }
      float edge = smoothstep(0., .06, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));
      // a ray that slips behind the rim of something meets what cannot be seen, which is given only as a blur of what hides it
      clip = from + towards * far;
      float hidden = smoothstep(.02, .06, clip.w - waterAway(clip.xy / clip.w * .5 + .5));
      return vec4(min(textureLod(uSeen, uv, min(blur * (1. + far) + 5. * hidden, 5.)).rgb, vec3(3.)), edge);
    }
    before = gone;
  }
  return vec4(0., 0., 0., -1.);
}
`
