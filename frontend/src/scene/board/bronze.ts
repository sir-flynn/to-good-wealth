import { MeshStandardMaterial } from 'three'
import { wetGlobe } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import type { Preset } from '../../settings/quality'

const BRONZE = { color: '#94776d', roughness: 0.4, metalness: 0.75 }
const BRUSHED = /* glsl */ `
float turn = (length(vTurned.xz) + vTurned.y * .8) * 260.;
float line = floor(turn), between = fract(turn);
float scratch = mix(fract(sin(line * 91.7) * 437.6), fract(sin((line + 1.) * 91.7) * 437.6), between) - .5;
scratch *= 1. - smoothstep(.3, .9, fwidth(turn));
roughnessFactor = clamp(roughnessFactor + scratch * .34, .05, 1.);
diffuseColor.rgb *= 1. + scratch * .3;
`

function brushed(material: MeshStandardMaterial): MeshStandardMaterial {
  material.customProgramCacheKey = () => 'brushed'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTurned;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTurned = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTurned;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${BRUSHED}`)
  }
  return material
}

const plain = wetten(new MeshStandardMaterial(BRONZE), wetGlobe)
/** Cleaner metal, marked all the way round by the lathe. */
const finest = wetten(brushed(new MeshStandardMaterial({ ...BRONZE, roughness: 0.28, metalness: 0.92 })), wetGlobe)

/** The aged metal of the globe's stand and pins and the rail round the dice. Shared for the life of the page. */
export const bronzeFor = (surface: Preset['surface']): MeshStandardMaterial => (surface === 'finest' ? finest : plain)
