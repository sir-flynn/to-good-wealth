import { Color, Vector3 } from 'three'
import type { Spot } from '../../spaces'
import { LAMPLIGHT } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, times } from './scatter'

const MARK_OUT = 0.455 / 0.5 // of the way to the edge, where OwnerMarks puts it
const MARK_ABOVE = 0.045

/** The space warms, then takes its new owner's colour, and so does the mark along its edge where it has one. */
export function deal(stage: Stage, spot: Spot, colour: string, marked: boolean, mine: boolean) {
  const { at, half, turn, out } = groundOf(spot)
  const theirs = new Color(colour).lerp(LAMPLIGHT, 0.2)
  const strength = mine ? 1 : 0.7
  stage.patch({ kind: 'tile', at, half, life: 1.1, colour: LAMPLIGHT, strength })
  stage.patch({ kind: 'tile', at, half, wait: 0.45, life: 2.1, colour: theirs, strength })
  if (marked) {
    const mark = new Vector3(at.x + out[0] * half * MARK_OUT, at.y + MARK_ABOVE, at.z + out[1] * half * MARK_OUT)
    stage.patch({ kind: 'mark', at: mark, half: half * 0.95, turn, wait: 0.35, life: 2.6, colour: theirs, strength: 0.9 })
  }
  times(stage.shell * (mine ? 0.16 : 0.08), () => {
    const from = new Vector3(at.x + between(-half, half), at.y, at.z + between(-half, half))
    stage.spark({ from, velocity: new Vector3(0, between(0.5, 1.1), 0), wait: between(0, 0.6), life: between(0.9, 1.5), drag: 1.2, tail: 0.12, size: 0.028, colour: LAMPLIGHT, shape: 'twinkle' })
  })
}
