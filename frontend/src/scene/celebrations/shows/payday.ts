import { Vector3 } from 'three'
import type { Spot } from '../../spaces'
import { GOLD, LAMPLIGHT } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, times } from './scatter'

/** Coins of light that rise from the space and, for their owner, drift across to the money panel. */
export function payday(stage: Stage, spot: Spot, mine: boolean) {
  const { at, half } = groundOf(spot)
  const goal = mine ? stage.outlook.money(at) : undefined
  const size = Math.max(0.15, stage.outlook.sized(0.022, at)) * (mine ? 1 : 0.8)
  stage.patch({ kind: 'pool', at, half: half * 0.95, life: 1.3, colour: LAMPLIGHT, strength: 0.45 })
  times(mine ? Math.min(14, 5 + stage.shell / 10) : 5, i => {
    const from = new Vector3(at.x + between(-0.3, 0.3), at.y + 0.05, at.z + between(-0.3, 0.3))
    const velocity = new Vector3(between(-0.9, 0.9), between(1.8, 3.2), between(-0.9, 0.9))
    stage.spark({ from, velocity, wait: i * 0.06, life: mine ? 1.55 : 1.1, drag: 2.4, fall: mine ? 0 : 1.2, size, colour: GOLD, shape: 'coin', goal })
  })
}
