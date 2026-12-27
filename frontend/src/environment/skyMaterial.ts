import { BackSide, ShaderMaterial } from 'three'
import type { Preset } from '../settings/quality'
import { SKY_BOOST, uniforms } from './atmosphere'
import { skyFragment, skyVertex } from './shaders/sky'

type Lighting = Preset['lighting']

const VISIBLE: Record<Lighting, Record<string, number>> = {
  simple: { CLOUD_OCTAVES: 2, STARS: 1 },
  soft: { CLOUD_OCTAVES: 4, STARS: 1 },
  full: { CLOUD_OCTAVES: 4, STARS: 1 },
  cinematic: { CLOUD_OCTAVES: 5, STARS: 1, RICH: 1 },
}
const CAPTURED: Record<Lighting, Record<string, number>> = {
  simple: { CLOUD_OCTAVES: 0 },
  soft: { CLOUD_OCTAVES: 0 },
  full: { CLOUD_OCTAVES: 0, BOUNCE: 1 },
  cinematic: { CLOUD_OCTAVES: 3, RICH: 1, BOUNCE: 1 },
}

const material = (defines: Record<string, number>, boost: number, detail: number) =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    defines,
    uniforms: { ...uniforms, boost: { value: boost }, detail: { value: detail } },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
  })

export const createSkyMaterial = (lighting: Lighting) => material(VISIBLE[lighting], SKY_BOOST, 1)

/** Brighter and without sun, moon or stars, whose light the directional lamp already carries. */
export const createCaptureMaterial = (lighting: Lighting) => material(CAPTURED[lighting], 1.6, 0)
