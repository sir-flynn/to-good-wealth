import type { IUniform, MeshStandardMaterial, WebGLProgramParametersWithUniforms } from 'three'
import { patch } from '../../kit/finishes/patch'

/** Towards the sun of a place's day, as it stands at this latitude: east, up and south. */
const SUN = '-.747,.66,.079'

/**
 * Light for what lies in shade by day. The sea, the sky low down and the pale ground all shine on it here, of which the lights of a place know
 * nothing, and her side would be one grey plane. `share` is how much, and `tone` its colour.
 */
export function byDay(material: MeshStandardMaterial, uLit: IUniform, share: number, tone = '1.,.95,.87'): MeshStandardMaterial {
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    shader.uniforms.uLit = uLit
    shader.fragmentShader = patch(shader.fragmentShader, {
      ...(!shader.fragmentShader.includes('uniform float uLit') && { '#include <common>': '#include <common>\nuniform float uLit;' }),
      '#include <lights_fragment_begin>': `{vec3 day=(vec4(normal,0.)*viewMatrix).xyz;totalEmissiveRadiance+=diffuseColor.rgb*vec3(${tone})*(${share.toFixed(2)}*(1.-uLit)*(1.-.85*smoothstep(-.1,.55,dot(day,vec3(${SUN}))))*(.8+.2*day.z));}\n#include <lights_fragment_begin>`,
    })
  }
  material.customProgramCacheKey = () => `${key} by day ${share}`
  return material
}
