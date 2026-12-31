import { Color, Vector3 } from 'three'
import { HALVED } from '../../board/plainBillMark'
import type { Spot } from '../../spaces'
import type { Celebration } from '../celebration'
import { DULL, LAMPLIGHT, PLASTER } from '../colours'
import type { Patch } from '../stage/Patches'
import type { Stage } from '../stage/Stage'
import { placeOf } from './display'
import { atTheLandmark, groundOf } from './ground'
import { makeWay, stillSpeech } from './speech'

const SMALL = 3.5
const LARGE = 8

/** For players who have asked for less motion: a glow in the same place that comes slowly, keeps still, and fades. */
export function still(stage: Stage, celebration: Celebration) {
  const on = (spot: Spot, kind: Patch['kind'], colour: Color, strength = 1) => {
    const { at, half, turn } = groundOf(spot)
    stage.patch({ kind, at, half, turn, life: SMALL, colour, strength })
  }
  makeWay(stage, celebration)
  switch (celebration.kind) {
    case 'payday': return on(celebration.spot, 'pool', LAMPLIGHT, 0.6)
    case 'stamp': return on(celebration.spot, 'press', LAMPLIGHT)
    case 'deal': return on(celebration.spot, 'tile', new Color(celebration.colour), 1.3)
    case 'setback': return on(celebration.spot, 'dull', DULL)
    case 'bell': return on(celebration.spot, 'tile', LAMPLIGHT, 1.4)
    case 'escape':
      on({ ring: 'outer', pos: 0 }, 'tile', LAMPLIGHT, 1.4)
      return glow(stage, stage.outlook.aim(0, 0.8, 40, 3), 0.6)
    case 'flashes': return on(celebration.spot, 'pool', PLASTER, 1.2)
    case 'speech': return stillSpeech(stage, celebration.spot, celebration.phrases)
    case 'legacy':
      stage.patch({ kind: 'pool', ...atTheLandmark(), life: LARGE, colour: LAMPLIGHT, strength: 1.2 })
      for (const spot of HALVED) on(spot, 'tile', LAMPLIGHT, 1.2)
      return glow(stage, stage.outlook.aim(0, 0.8, 40, 3), 0.8)
    case 'dream': return glow(stage, placeOf(celebration.dreamId).setY(1.6), 0.8)
    case 'win': return glow(stage, stage.outlook.aim(0, 0.8, 40, 3), 0.9)
  }
}

const glow = (stage: Stage, from: Vector3, share: number) =>
  stage.spark({ from, velocity: new Vector3(), life: LARGE, size: stage.outlook.sized(share, from), tail: 0.35, shape: 'glow', colour: LAMPLIGHT.clone().multiplyScalar(0.16) })
