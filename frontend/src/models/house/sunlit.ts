import type { MeshStandardMaterial } from 'three'
import { day } from './daylight'

// The sun stands behind the house all day, so its front would be seen in the lilac of the shade. This is the light that the sky and the water
// before it send there: less the deeper something lies under a roof, and none from dusk on, when uDaySky is 0.
const HEAD = /* glsl */ `
uniform vec3 uDaySky;

/** How much of the sky can be seen past the edge of a roof. */
float pastEdge(float inward, float up) { return .5 - .5 * inward / length(vec2(inward, max(up, .02))); }

float openSky(vec3 at, vec3 face) {
  float open = 1.;
  at += face * .03;
  if (at.x < 2.35) {
    if (at.y < 1.4) open = pastEdge(-1.15 - at.z, 1.4 - at.y);
    else if (at.y < 2.53) open = pastEdge(-.72 - at.z, 2.53 - at.y);
  }
  else if (at.y < 1.4) open = pastEdge(-1.25 - at.z, 1.4 - at.y);
  if (at.y > 1.) return open;
  vec2 parasol = abs(at.xz - vec2(2.455, -.88));
  return open * (.4 + .6 * smoothstep(.2, .66, max(parasol.x, parasol.y)));
}

/**
 * The pool seen through its surface: pale tiles, steps at the shallow end, and the colour of the water that lies between. It fills much of the
 * picture for whoever is close, so there is no loop in it and nothing is worked out that cannot be seen. Waves are so flat that an arrow up
 * through them is as good as one of length 1.
 */
vec3 throughWater(vec3 at, vec3 ray, vec2 waves, float threads) {
  vec3 down = refract(ray, vec3(waves.x, 1., waves.y), .75);
  float steep = -1. / down.y;
  vec3 tread = step(vec3(-.36, -.62, -.88), at.x + down.x * steep * vec3(.13, .26, .39)); // the shallowest that the ray meets
  float deep = mix(mix(mix(.5, .39, tread.z), .26, tread.y), .13, tread.x);
  float far = deep * steep, wall = ((down.z < 0. ? -1.75 : -.03) - at.z) / down.z;
  bool side = at.y < .4 && wall < far;
  vec3 hit = at + down * (side ? max(wall, 0.) : far);
  vec2 tiles = (side ? hit.xy : hit.xz) / .085, pixel = fwidth(tiles);
  float joints = 0.;
  if (min(pixel.x, pixel.y) < .5) { // or they are finer than the picture
    vec2 joint = smoothstep(.47 - pixel, vec2(.5), abs(fract(tiles) - .5)) * (1. - smoothstep(.15, .5, pixel));
    joints = max(joint.x, joint.y);
  }
  vec3 tile = vec3(.82, .84, .84) * ((1. - .1 * joints) * (side ? .8 : 1.) * (.9 + .16 * threads));
  return tile * exp(-vec3(4.6, .95, .5) * (at.y - hit.y + min(far, 1.2) * .5));
}
`

/** Stone that is violet in the evening is rose and sand by day. */
export const ROSE = /* glsl */ `
{
  float pale = dot(diffuseColor.rgb, vec3(.35, .5, .15));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.46, .93, .8) * (pale * .88 + .07), .78 * min(1., uDaySky.r));
}
`

/** Where the sun itself falls there is light enough. In the shade its lilac gives way to the light of the day. */
export const GIVES_WAY = /* glsl */ `
float sunny = min(1., dot(reflectedLight.directDiffuse, vec3(1.)) / (dot(diffuseColor.rgb, vec3(1.)) + .01) * 1.1);
float lilac = 1. - .65 * (1. - sunny) * min(1., uDaySky.r);
reflectedLight.directDiffuse *= lilac;
reflectedLight.indirectDiffuse *= lilac;
`

const LIGHT = /* glsl */ `
if (uDaySky.r > 0.) {
  if (pattern == 3) {
    bool above = vLocalNormal.y > .5;
    float open = pastEdge(-1.15 - vLocal.z, 1.37 - vLocal.y); // what openSky comes to all over the pool
    vec3 ray = -(vec4(geometryViewDir, 0.) * viewMatrix).xyz; // three has worked out the way to the eye
    vec2 waves = vec2(dot(normal, viewMatrix[0].xyz), dot(normal, viewMatrix[2].xyz));
    float along = 1. - abs(dot(normal, geometryViewDir)), flat2 = along * along, flat5 = flat2 * flat2 * along;
    vec3 water;
    if (above) water = throughWater(vLocal, ray, waves, caustic);
    else water = vec3(.15, .38, .45) * (.72 + 1.3 * vLocal.y);
    water = mix(vec3(dot(water, vec3(.3, .5, .2))), water, .84); // no louder than the board beside it
    float shows = min(1., uDaySky.r);
    reflectedLight.directDiffuse *= 1. - shows;
    reflectedLight.indirectDiffuse *= 1. - shows;
    totalEmissiveRadiance += mix(water * (.4 + .35 * open), vec3(.5, .46, .55), (above ? .7 : .3) * flat5) * uDaySky;
  } else {
    vec3 face = normalize(vLocalNormal);
    float open = openSky(vLocal, face);
    ${GIVES_WAY}    float towards = .62 + .38 * dot(face, vec3(0., .5, .87));
    // the undersides of the roofs have it back from the stone and the water
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uDaySky * ((.34 + .9 * open) * towards * (1. - .8 * sunny) + vec3(.5, .4, .34) * max(0., -face.y));
  }
}
`

/** Has the building take the light of the day. Call it once the material is otherwise finished. */
export function sunlit(material: MeshStandardMaterial): void {
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey.bind(material)]
  material.customProgramCacheKey = () => `${key()} sunlit`
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.uDaySky = day.sky
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${HEAD}\nvoid main() {`)
      .replace('#include <roughnessmap_fragment>', `if (uDaySky.r > 0. && (pattern == 1 || pattern == 8)) ${ROSE}#include <roughnessmap_fragment>`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHT}`)
  }
}
