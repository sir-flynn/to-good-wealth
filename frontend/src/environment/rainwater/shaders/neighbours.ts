import { GLOBE, HOUSE_POSITION, HOUSE_SCALE } from '../../../scene/layout'

const glsl = (value: number) => value.toFixed(4)
/** Where the front windows of the house stand, in its own units; the two floors are close enough to share one plane. */
const WINDOWS_Z = -2

/**
 * What a puddle sees besides the sky: the lit windows of the house and the globe. A second mirror pass for the height of the
 * board would cost as much as the first; two shapes met by a ray cost next to nothing.
 */
export const waterNeighboursGlsl = /* glsl */ `
float waterBand(float x, float from, float to, float soft) {
  return smoothstep(from - soft, from + soft, x) * smoothstep(to + soft, to - soft, x);
}
vec3 waterNeighbours(vec3 at, vec3 ray, vec3 sky) {
  vec3 seen = sky;
  float reach = (${glsl(HOUSE_POSITION[2] + WINDOWS_Z * HOUSE_SCALE)} - at.z) / min(ray.z, -1e-3);
  if (ray.z < -.02 && reach > 0. && reach < 16.) {
    vec2 hit = ((at + ray * reach).xy - vec2(${glsl(HOUSE_POSITION[0])}, 0.)) / ${glsl(HOUSE_SCALE)};
    float soft = .05 + reach * .02;
    float ground = waterBand(hit.y, .36, 1.38, soft) * (waterBand(hit.x, -2.6, 2.3, soft) + waterBand(hit.x, 3., 5.7, soft));
    float upper = waterBand(hit.y, 1.64, 2.52, soft) * waterBand(hit.x, -5.3, 1.9, soft);
    float body = max(waterBand(hit.y, -1., 2.66, soft) * waterBand(hit.x, -6., 2.7, soft), waterBand(hit.y, -1., 1.52, soft) * waterBand(hit.x, 2.6, 6.4, soft));
    float posts = 1. - .55 * smoothstep(.46, .49, abs(fract(hit.x / .8) - .5));
    seen = mix(seen, sky * .42, body);
    // rooms are brightest under their ceilings, and nobody's furniture is quite the same
    float rooms = (.35 + .75 * fract((hit.y - .36) / 1.28)) * (.55 + .6 * waterNoise(vec2(hit.x * 1.7, hit.y * 2.3)));
    seen = mix(seen, sky * .25 + uWindowLight * posts * rooms, min(ground + upper, 1.));
  }
  vec3 toGlobe = vec3(${GLOBE.position[0].toFixed(3)}, ${glsl(GLOBE.centre)}, ${glsl(GLOBE.position[2])}) - at;
  float along = dot(toGlobe, ray);
  float miss = length(toGlobe - ray * along) / ${glsl(GLOBE.radius)};
  return mix(seen, sky * vec3(.22, .18, .34), step(0., along) * smoothstep(1.03, .97, miss));
}
`
