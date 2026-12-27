import { ShaderChunk } from 'three'

const BLOCKERS = 8
/** A wide blur takes more of them, or the pattern they are taken in would show as grain. */
const TAPS = { few: 12, many: 20 }
/** In the lake, whose ripples blur it all again, and which is seen by an eye below the water. */
const MIRRORED = { blockers: 4, taps: 7 }

/**
 * A shadow that is sharp where things touch and softens with the gap between them, as a real one does. It looks for whatever
 * stands in the light's way, then blurs by how far above the surface that is. The light's shadow radius says how fast it softens.
 */
const CONTACT_SHADOW = /* glsl */ `
float shadowSpin() {
  return 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
}
vec2 shadowTap(int i, int count, float spin) {
  float turn = float(i) * 2.39996323 + spin;
  return vec2(cos(turn), sin(turn)) * sqrt((float(i) + .5) / float(count));
}
float contactShadow(sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord) {
  vec3 at = shadowCoord.xyz / shadowCoord.w;
  // how the surface leans away from the light, so a wide blur does not take the surface's own slope for something in the way
  vec3 dx = dFdx(at), dy = dFdy(at);
  float area = dx.x * dy.y - dx.y * dy.x;
  vec2 lean = abs(area) < 1e-12 ? vec2(0.) : vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / area;
  lean *= min(1., 1.5 / max(length(lean), 1e-4));
  if (at.x <= 0. || at.x >= 1. || at.y <= 0. || at.y >= 1. || at.z >= 1.) return 1.;
  float texel = 1. / shadowMapSize.x, reach = max(shadowRadius * .1, 3. * texel), spin = shadowSpin();
  float nearest = at.z + shadowBias, above = 0., found = 0.;
  bool mirrored = cameraPosition.y < 0.;
  int blockers = mirrored ? ${MIRRORED.blockers} : ${BLOCKERS};
  for (int i = 0; i < blockers; i++) {
    vec2 o = shadowTap(i, blockers, spin) * reach;
    float depth = textureLod(shadowMap, at.xy + o, 0.).r;
    if (depth < nearest + dot(lean, o)) { above += depth; found += 1.; }
  }
  if (found < .5) return 1.;
  if (found > float(blockers) - .5) return 1. - shadowIntensity;
  float radius = clamp((at.z - above / found) * shadowRadius, 1.4 * texel, reach), lit = 0.;
  int taps = mirrored ? ${MIRRORED.taps} : radius > 3. * texel ? ${TAPS.many} : ${TAPS.few};
  for (int i = 0; i < taps; i++) {
    vec2 o = shadowTap(i, taps, spin) * radius;
    lit += step(nearest + dot(lean, o), textureLod(shadowMap, at.xy + o, 0.).r);
  }
  return mix(1., lit / float(taps), shadowIntensity);
}
`

// Goes after three's own lookup and takes its name, for the plainest kind of map only: every other level keeps three's. Whatever
// faces away from the light is dark without being asked about, which spares about half of everything drawn.
ShaderChunk.shadowmap_pars_fragment += `
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_BASIC)
${CONTACT_SHADOW}
#define getShadow(map, size, strength, bias, radius, coord) (dot(geometryNormal, directLight.direction) > 0. ? contactShadow(map, size, strength, bias, radius, coord) : 1.)
#endif
`
