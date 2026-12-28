import { Vector3 } from 'three'
import type { Spot } from '../../spaces'
import { PLASTER } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, times } from './scatter'

/** Safe for anyone sensitive to flashing light: never more than two in any second, nor close to anything else that opens suddenly. */
const APART = 0.55
const LASTS = 0.42
const LIGHT = PLASTER.clone().multiplyScalar(0.7)

/** Flashbulbs round a piece, one at a time, from wherever the photographers have found to stand. */
export function flashes(stage: Stage, spot: Spot, mine: boolean) {
  const { at, half } = groundOf(spot)
  const start = between(0, Math.PI * 2)
  const size = mine ? 1 : 0.75
  times(mine ? 5 : 4, i => {
    const opens = stage.pace.book(stage.now + i * APART, APART)
    if (opens === null) return
    const wait = opens - stage.now
    // two fifths of the way round each time, so that no two in a row come from the same side
    const angle = start + i * Math.PI * 0.8
    const from = new Vector3(at.x + Math.cos(angle) * half * 1.25, at.y + between(0.35, 0.75), at.z + Math.sin(angle) * half * 1.25)
    const lit = { from, velocity: new Vector3(), wait, life: LASTS, shape: 'glow' as const }
    stage.spark({ ...lit, size: 0.95 * size, tail: 0.14, colour: LIGHT })
    stage.spark({ ...lit, size: 0.24 * size, tail: 0.1, colour: PLASTER })
    stage.patch({ kind: 'pool', at, half: half * 1.2, wait, life: LASTS * 1.6, colour: PLASTER, strength: 0.5 * size })
  })
}
