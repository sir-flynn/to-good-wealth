import { Color, Vector3 } from 'three'
import type { Spot } from '../../spaces'
import { CROSS_MS } from '../../timing'
import { GOLD, LAMPLIGHT } from '../colours'
import { reachedBy } from '../stage/Ribbon'
import { ribbonAt } from '../stage/ribbonPath'
import type { Stage } from '../stage/Stage'
import { overTheWater } from './display'
import { groundOf } from './ground'
import { between, times } from './scatter'

const LANDS = CROSS_MS / 1000
const SHEDS_FOR = LANDS + 2.6

/** Leaving The Grind: a ribbon runs out with the piece and on round the outer ring, shedding sparks, and fireworks open over the water. */
export function escape(stage: Stage, from: Spot, colour: string, mine: boolean) {
  const { at, half } = groundOf({ ring: 'outer', pos: 0 })
  stage.ribbonFrom(from, colour, mine ? 0.13 : 0.09)
  const theirs = new Color(colour)
  times(stage.shell * (mine ? 1.6 : 0.8), i => {
    const wait = between(0, SHEDS_FOR)
    const velocity = new Vector3(between(-0.35, 0.35), between(0.1, 0.7), between(-0.35, 0.35))
    stage.spark({
      from: ribbonAt(from, reachedBy(wait)), velocity, wait, life: between(0.7, 1.5), drag: 1.4, fall: 0.9, tail: 0.1, size: 0.034, colour: i % 3 ? GOLD : theirs, shape: 'twinkle',
    })
  })
  stage.patch({ kind: 'tile', at, half, wait: LANDS, life: 2.6, colour: LAMPLIGHT, strength: 1.4 })
  overTheWater(stage, mine)
}
