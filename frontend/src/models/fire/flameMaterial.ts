import { AddEquation, CustomBlending, type IUniform, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3 } from 'three'
import { uniforms } from '../../environment/atmosphere'
import type { Preset } from '../../settings/quality'
import { waterTime } from '../materials/solid'
import type { FireLine } from './fireLines'
import { FLAME_FRAGMENT, FLAME_VERTEX } from './flame.glsl'

/**
 * How finely the flames are gathered along each line of sight, how brightly they burn and how much they hide. The still ones, which
 * are solid through and through, burn lower. The deep ones hide more, so that they stay orange before the brighter rooms of the finest light.
 */
const DRAWN: Record<Preset['fire'], { STEPS: number; BRIGHT: string; HIDES: string }> = {
  glow: { STEPS: 0, BRIGHT: '2.4', HIDES: '2.6' }, sheets: { STEPS: 3, BRIGHT: '3.4', HIDES: '3.6' },
  lively: { STEPS: 9, BRIGHT: '3.4', HIDES: '3.6' }, deep: { STEPS: 28, BRIGHT: '4.4', HIDES: '4.6' },
}

/** Fire gives far more light than it hides, but hides enough to keep its colour in front of a bright room or a daylit sky. */
export function createFlameMaterial(fire: Preset['fire'], { length, height, depth }: FireLine, burn: IUniform<number>): ShaderMaterial {
  return new ShaderMaterial({
    defines: DRAWN[fire],
    uniforms: { uSize: { value: new Vector3(length, height, depth) }, uBurn: burn, uTime: waterTime, wind: uniforms.wind, rain: uniforms.rain },
    vertexShader: FLAME_VERTEX,
    fragmentShader: FLAME_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  })
}
