import type { Material } from 'three'

/** The brightest a highlight may get. More, and midday sun on polished stone hides the icons from a phone's steep view. */
const MOST = 0.25

const SOFTEN = /* glsl */ `
vec3 sunShine = reflectedLight.directSpecular;
reflectedLight.directSpecular = sunShine / (1. + max(sunShine.r, max(sunShine.g, sunShine.b)) / ${MOST});
`

/** Keeps a material's sheen but not its glare. */
export function softenShine<M extends Material>(material: M): M {
  material.customProgramCacheKey = () => 'soft-shine'
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${SOFTEN}`)
  }
  return material
}
