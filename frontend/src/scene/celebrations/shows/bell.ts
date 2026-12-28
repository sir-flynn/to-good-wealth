import { Vector3 } from 'three'
import type { Spot } from '../../spaces'
import { GOLD, LAMPLIGHT, PLASTER } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, oneOf, times } from './scatter'

export const PEALS = [0, 0.55, 1.1]

/** Three peals, each a ripple over the paving and a fountain of light that comes down as a shower. */
export function bell(stage: Stage, spot: Spot, mine: boolean) {
  const { at, half } = groundOf(spot)
  const size = mine ? 1 : 0.75
  for (const wait of PEALS) {
    stage.patch({ kind: 'ripple', at, half: half * 2 * size, wait, life: 1.5, colour: LAMPLIGHT, strength: 0.9 })
    peal(stage, at, size, wait)
  }
  stage.patch({ kind: 'tile', at, half, life: 2.8, colour: LAMPLIGHT, strength: 1.2 })
}

/** One fountain of light. */
export function peal(stage: Stage, from: Vector3, size: number, wait: number) {
  times(stage.shell * 0.7 * size, () => {
    const angle = between(0, Math.PI * 2)
    const wide = between(0.2, 1.9) * size
    stage.spark({
      from, velocity: new Vector3(Math.cos(angle) * wide, between(5, 7.4) * size, Math.sin(angle) * wide), wait: wait + between(0, 0.35), life: between(1.3, 1.9), drag: 1.5,
      fall: 5.4, tail: 0.09, size: 0.05, colour: oneOf([GOLD, LAMPLIGHT, PLASTER]), shape: 'twinkle',
    })
  })
}
