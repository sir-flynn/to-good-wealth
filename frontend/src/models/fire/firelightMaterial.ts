import { AdditiveBlending, DoubleSide, type IUniform, ShaderMaterial, Vector3 } from 'three'
import { waterTime } from '../materials/solid'
import type { FireLine } from './fireLines'
import { FIRELIGHT_FRAGMENT, FIRELIGHT_VERTEX } from './firelight.glsl'

/** The light seems to come from the thick of the flames rather than from the bed. */
const HEART = 0.3

/**
 * Lights a sculpture by its fire, drawn over it with the same geometry. A real light would do the same, but adding one to
 * the scene has every other shader made again.
 */
export function createFirelightMaterial(lamps: number, { at: [x, y, z], length, height, shades }: FireLine, burn: IUniform<number>): ShaderMaterial {
  return new ShaderMaterial({
    defines: { LAMPS: lamps, SHADES: shades.length },
    uniforms: {
      uFire: { value: new Vector3(x, y + height * HEART, z) },
      uLength: { value: length },
      uShades: { value: shades.map(({ y: level, z: [back, front] }) => new Vector3(level, back, front)) },
      uBurn: burn,
      uTime: waterTime,
    },
    vertexShader: FIRELIGHT_VERTEX,
    fragmentShader: FIRELIGHT_FRAGMENT,
    vertexColors: true,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    // the same surfaces drawn again: a few steps nearer, so that rounding never hides it
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
  })
}
