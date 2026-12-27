import type { IUniform } from 'three'
import { Vector3, Vector4 } from 'three'
import type { GroundWater } from './groundWater'
import { createHollows } from './hollows'

/** Long enough that no one sees the drops start again, short enough to stay exact on a phone. */
const CLOCK_WRAPS = 600

/** Shared by reference between every wet material, so rain only ever changes numbers and never a shader. */
export const waterUniforms = {
  /** The film, the depth of the puddles, the rain falling now, and a clock in seconds. */
  uRainwater: { value: new Vector4() } satisfies IUniform<Vector4>,
  /** How low the ground lies, for the puddles to gather in. */
  uHollows: { value: createHollows() },
  /** The light in the windows of the house, for puddles to reflect. */
  uWindowLight: { value: new Vector3() } satisfies IUniform<Vector3>,
}

export interface Shower extends GroundWater { falling: number; seconds: number; lamps: number }

export function pourWater({ film, depth, falling, seconds, lamps }: Shower) {
  waterUniforms.uRainwater.value.set(film, depth, falling, seconds % CLOCK_WRAPS)
  waterUniforms.uWindowLight.value.set(0.95, 0.42, 0.16).multiplyScalar(lamps)
}
