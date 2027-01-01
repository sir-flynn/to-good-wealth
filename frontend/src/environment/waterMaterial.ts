import { DepthTexture, Matrix4, ShaderMaterial, UnsignedIntType, type CircleGeometry, type Texture } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { SKY_BOOST, uniforms } from './atmosphere'
import { waterFragment, waterVertex } from './shaders/water'

const shared = () => ({ ...uniforms, boost: { value: SKY_BOOST } })

export const createSkyWater = (ripples: boolean) =>
  new ShaderMaterial({
    defines: ripples ? { CLOUD_OCTAVES: 2, RIPPLES: 1 } : { CLOUD_OCTAVES: 0 },
    uniforms: { ...shared(), tDiffuse: { value: null as Texture | null }, textureMatrix: { value: new Matrix4() } },
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
  })

/** How finely the mirror is drawn: samples to smooth its edges, taps to soften it, and whether each ripple bends it by the distance of what it shows. */
export interface MirrorFinish {
  samples: number
  taps: number
  fine: boolean
}

/** A mirror that renders the scene once a frame however many passes draw it. */
export function createMirrorWater(geometry: CircleGeometry, { samples, taps, fine }: MirrorFinish) {
  const mirror = new Reflector(geometry, {
    textureWidth: 4,
    textureHeight: 4,
    multisample: samples,
    clipBias: 0.002,
    shader: {
      name: 'StillWater',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    },
  })
  const material = mirror.material as ShaderMaterial
  material.defines = { CLOUD_OCTAVES: 0, RIPPLES: 1, MIRROR: 1, TAPS: taps, ...(fine && { FINE: 1 }) }
  const target = mirror.getRenderTarget()
  const toMirror = new Matrix4()
  const fromMirror = new Matrix4()
  if (fine) target.depthTexture = new DepthTexture(4, 4, UnsignedIntType)
  Object.assign(material.uniforms, shared(), fine && { tDepth: { value: target.depthTexture }, toMirror: { value: toMirror }, fromMirror: { value: fromMirror } })

  let stale = true
  const reflect = mirror.onBeforeRender
  mirror.onBeforeRender = (...args) => {
    if (!stale) return
    stale = false
    reflect.apply(mirror, args)
    const seenBy = mirror.getReflectionCamera(args[2])
    toMirror.multiplyMatrices(seenBy.projectionMatrix, seenBy.matrixWorldInverse)
    fromMirror.copy(toMirror).invert()
  }
  const refresh = () => { stale = true }
  mirror.userData.refresh = refresh
  return {
    mirror,
    refresh,
    dispose() {
      target.depthTexture?.dispose()
      mirror.dispose()
      mirror.geometry.dispose()
    },
  }
}
