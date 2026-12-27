import type { Spot } from '../../spaces'
import { LAMPLIGHT, PLASTER } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, oneOf, outwards, times } from './scatter'

const LANDS = 0.2

/** A scalloped ring pressed on the space, with a neat scatter from under it as it lands. */
export function stamp(stage: Stage, spot: Spot, mine: boolean) {
  const { at, half } = groundOf(spot)
  const count = Math.round(stage.shell * (mine ? 0.4 : 0.22))
  stage.patch({ kind: 'press', at, half: half * (mine ? 1.55 : 1.3), life: 1.5, colour: LAMPLIGHT, turn: 0.2, strength: 1.2 })
  times(count, () => {
    const way = outwards(between(0.5, 1.1))
    stage.spark({
      from: at.clone().addScaledVector(way.clone().setY(0), half * 1.1), velocity: way.multiplyScalar(between(1.8, 3)), wait: LANDS, life: between(0.5, 0.85), drag: 3.2, fall: 3.4,
      size: 0.045, tail: 0.07, colour: oneOf([PLASTER, LAMPLIGHT]),
    })
  })
}
