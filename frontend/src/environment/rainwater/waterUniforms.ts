import type { IUniform } from 'three'
import { Vector3, Vector4 } from 'three'
import { uniforms } from '../atmosphere'
import type { GroundWater } from './groundWater'
import { createHollows, createLevelGround } from './hollows'

/** Long enough that no one sees the drops start again, short enough to stay exact on a phone. */
const CLOCK_WRAPS = 600

/** Shared by reference between every wet material, so rain only ever changes numbers and never a shader. */
export const waterUniforms = {
  /** The film, the depth of the puddles, the rain falling now, and a clock in seconds. */
  uRainwater: { value: new Vector4() } satisfies IUniform<Vector4>,
  /** How low the ground lies, for the puddles to gather in. Level until `digHollows`. */
  uHollows: { value: createLevelGround() },
  /** The colour low in the sky. */
  uSkyline: uniforms.horizon,
  /** The light in the windows of the house, for puddles to reflect. */
  uWindowLight: { value: new Vector3() } satisfies IUniform<Vector3>,
}

let dug = false

/** Works out the hollows, the first time a level draws puddles: it takes too long to do where they are never seen. */
export function digHollows() {
  if (dug) return
  dug = true
  waterUniforms.uHollows.value = createHollows()
}

export interface Shower extends GroundWater { falling: number; seconds: number; lamps: number }

export function pourWater({ film, depth, falling, seconds, lamps }: Shower) {
  waterUniforms.uRainwater.value.set(film, depth, falling, seconds % CLOCK_WRAPS)
  waterUniforms.uWindowLight.value.set(0.95, 0.42, 0.16).multiplyScalar(lamps)
}
