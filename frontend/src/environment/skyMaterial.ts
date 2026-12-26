import { BackSide, ShaderMaterial } from 'three'
import { SKY_BOOST, uniforms } from './atmosphere'
import { skyFragment, skyVertex } from './shaders/sky'

const material = (defines: Record<string, number>, boost: number, detail: number) =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    defines,
    uniforms: { ...uniforms, boost: { value: boost }, detail: { value: detail } },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
  })

export const createSkyMaterial = (detail: 'low' | 'high') =>
  material(detail === 'high' ? { CLOUD_OCTAVES: 4, STARS: 1 } : { CLOUD_OCTAVES: 2, STARS: 1 }, SKY_BOOST, 1)

/** Brighter and without sun, moon or stars, whose light the directional lamp already carries. */
export const createCaptureMaterial = () => material({ CLOUD_OCTAVES: 0 }, 1.6, 0)
