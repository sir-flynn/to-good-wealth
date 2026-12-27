import { HALVED } from '../../board/plainBillMark'
import { LAMPLIGHT } from '../colours'
import type { Stage } from '../stage/Stage'
import { PEALS, peal } from './bell'
import { overTheTable } from './display'
import { atTheLandmark, groundOf } from './ground'

const FROM_THE_TOP = 1.1
const WARMS = 0.3

/** Three peals from the landmark, the spaces that have changed lighting up in turn, and then fireworks for the whole table. */
export function legacy(stage: Stage) {
  const { at, half } = atTheLandmark()
  const mouth = at.clone().setY(FROM_THE_TOP)
  for (const wait of PEALS) {
    stage.patch({ kind: 'ripple', at, half: half * 1.6, wait, life: 1.5, colour: LAMPLIGHT, strength: 0.9 })
    peal(stage, mouth, 0.7, wait)
  }
  HALVED.forEach((spot, i) => {
    const space = groundOf(spot)
    stage.patch({ kind: 'tile', at: space.at, half: space.half, wait: WARMS + i * WARMS, life: 3.4, colour: LAMPLIGHT, strength: 1.3 })
  })
  overTheTable(stage)
}
