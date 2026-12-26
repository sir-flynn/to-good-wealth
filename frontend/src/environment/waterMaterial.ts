import { Matrix4, ShaderMaterial, type CircleGeometry, type Texture } from 'three'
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

/** A mirror that renders the scene once a frame however many passes draw it. */
export function createMirrorWater(geometry: CircleGeometry, samples: number, taps: number) {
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
  material.defines = { CLOUD_OCTAVES: 0, RIPPLES: 1, MIRROR: 1, TAPS: taps }
  Object.assign(material.uniforms, shared())

  let stale = true
  const reflect = mirror.onBeforeRender
  mirror.onBeforeRender = (...args) => {
    if (!stale) return
    stale = false
    reflect.apply(mirror, args)
  }
  return { mirror, refresh: () => { stale = true } }
}
