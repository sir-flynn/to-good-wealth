import { MeshStandardMaterial } from 'three'
import { wetGlass } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'

/** Clear when looked through, reflective when seen along its surface. Shared by every model. */
export const glassMaterial = new MeshStandardMaterial({ color: '#cbb6d6', roughness: 0.04, transparent: true, opacity: 0.09, depthWrite: false })

glassMaterial.customProgramCacheKey = () => 'model-glass'
glassMaterial.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float facing = abs(dot(normal, normalize(vViewPosition)));
    diffuseColor.a = mix(diffuseColor.a, .62, pow(1. - facing, 3.));
    #include <opaque_fragment>`,
  )
}
wetten(glassMaterial, wetGlass)
