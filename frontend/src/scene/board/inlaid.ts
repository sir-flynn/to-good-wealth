import type { MeshStandardMaterial, Texture } from 'three'
import { softenShine } from './softShine'

const HEAD = /* glsl */ `
uniform sampler2D veins;
uniform sampler2D alphaMap;
float proud(vec2 at) { return texture2D(alphaMap, at, 2.5).g; }
`

/** A trace of the marble's own veins, so a large pale icon is not one flat colour. Dark and lit ones barely show it. */
const VEINED = /* glsl */ `
diffuseColor.rgb *= mix(vec3(1.), texture2D(veins, vMapUv * 2.3).rgb * 1.08, .8);
`

/** The rim of each piece is rounded over a little, and catches the light. */
const ROUNDED = /* glsl */ `
vec2 inlayAcross = dFdx(vAlphaMapUv), inlayDown = dFdy(vAlphaMapUv);
float inlayHere = proud(vAlphaMapUv);
vec2 inlayRise = vec2(proud(vAlphaMapUv + inlayAcross) - inlayHere, proud(vAlphaMapUv + inlayDown) - inlayHere) * .006;
vec3 inlayDx = dFdx(-vViewPosition), inlayDy = dFdy(-vViewPosition);
vec3 inlayR1 = cross(inlayDy, normal), inlayR2 = cross(normal, inlayDx);
float inlayArea = dot(inlayDx, inlayR1);
normal = normalize(max(abs(inlayArea), 1e-9) * normal - sign(inlayArea) * (inlayRise.x * inlayR1 + inlayRise.y * inlayR2));
`

/** Polished stone let into the paving, for the finest surfaces. */
export function inlaid(material: MeshStandardMaterial, veins: Texture): MeshStandardMaterial {
  softenShine(material)
  const soften = material.onBeforeCompile
  material.customProgramCacheKey = () => 'inlaid'
  material.onBeforeCompile = (shader, renderer) => {
    soften.call(material, shader, renderer)
    shader.uniforms.veins = { value: veins }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <alphamap_pars_fragment>', '')
      .replace('#include <map_fragment>', `#include <map_fragment>\n${VEINED}`)
      .replace('#include <normal_fragment_maps>', ROUNDED)
  }
  return material
}
