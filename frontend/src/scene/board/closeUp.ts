import type { MeshStandardMaterial } from 'three'
import { softenShine } from './softShine'

export interface CloseUp {
  /** How deep the hollows of the relief are, in board units. */
  depth: number
  /** The picture is laid again this many times smaller, for a look from nearby. 0 leaves it out. */
  repeat?: number
  /** How much of the smaller one shows in the colour and in the relief. */
  tint?: number
  relief?: number
}

const VERTEX_HEAD = /* glsl */ `
attribute vec4 slab;
varying vec4 vSlab;
`

const FRAGMENT_HEAD = /* glsl */ `
varying vec4 vSlab;
uniform vec4 closeUp; // depth, repeat, tint, relief
`

// The smallest copy of a picture holds its average. From further off both are the same, so the tint is gone before it could shimmer.
const COLOUR = /* glsl */ `
if (closeUp.y > 0.) {
  vec2 small = vMapUv * closeUp.y + .37;
  vec3 grain = texture2D(map, small).rgb / max(textureLod(map, small, 20.).rgb, vec3(.05));
  diffuseColor.rgb *= mix(vec3(1.), grain, closeUp.z);
}
// dust and damp gather where a slab meets its neighbour, unevenly
if (vSlab.z > 0.) {
  float edge = min(vSlab.z - abs(vSlab.x), vSlab.w - abs(vSlab.y));
  float uneven = sampledDiffuseColor.g * .05;
  diffuseColor.rgb *= 1. - .34 * (1. - smoothstep(0., .085, edge + uneven - .02));
}
`

// Unlike three's own, which measures by the pixel, this relief stays as deep however near the camera comes.
const RELIEF_HEAD = /* glsl */ `
#ifdef USE_BUMPMAP
uniform sampler2D bumpMap;
float heightAt(vec2 at) {
  float height = texture2D(bumpMap, at).x;
  return closeUp.y > 0. ? height + texture2D(bumpMap, at * closeUp.y + .37).x * closeUp.w : height;
}
vec3 relieved(vec3 position, vec3 n, float facing) {
  vec2 across = dFdx(vBumpMapUv), down = dFdy(vBumpMapUv);
  float here = heightAt(vBumpMapUv);
  vec2 rise = vec2(heightAt(vBumpMapUv + across) - here, heightAt(vBumpMapUv + down) - here) * closeUp.x;
  vec3 dx = dFdx(position), dy = dFdy(position);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float area = dot(dx, r1) * facing;
  return normalize(max(abs(area), 1e-9) * n - sign(area) * (rise.x * r1 + rise.y * r2));
}
#endif
`

const RELIEF = /* glsl */ `
#ifdef USE_BUMPMAP
normal = relieved(-vViewPosition, normal, faceDirection);
#endif
`

/** Stone and timber that hold up to a look from nearby: true relief, a second and smaller grain, and weathering along the joints. */
export function closeUp<M extends MeshStandardMaterial>(material: M, { depth, repeat = 0, tint = 0, relief = 0 }: CloseUp): M {
  softenShine(material)
  const soften = material.onBeforeCompile
  material.customProgramCacheKey = () => 'close-up'
  material.onBeforeCompile = (shader, renderer) => {
    soften.call(material, shader, renderer)
    shader.uniforms.closeUp = { value: [depth, repeat, tint, relief] }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSlab = slab;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
      .replace('#include <bumpmap_pars_fragment>', RELIEF_HEAD)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${COLOUR}`)
      .replace('#include <normal_fragment_maps>', RELIEF)
  }
  return material
}
