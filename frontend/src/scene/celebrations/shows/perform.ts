import type { Celebration } from '../celebration'
import { DULL } from '../colours'
import type { Stage } from '../stage/Stage'
import { bell } from './bell'
import { deal } from './deal'
import { overADream, overTheBay } from './display'
import { escape } from './escape'
import { flashes } from './flashes'
import { groundOf } from './ground'
import { legacy } from './legacy'
import { payday } from './payday'
import { makeWay, speech } from './speech'
import { stamp } from './stamp'

/** Puts a celebration on the stage. */
export function perform(stage: Stage, celebration: Celebration) {
  const { mine } = celebration
  makeWay(stage, celebration)
  switch (celebration.kind) {
    case 'payday': return payday(stage, celebration.spot, mine)
    case 'stamp': return stamp(stage, celebration.spot, mine)
    case 'deal': return deal(stage, celebration.spot, celebration.colour, celebration.marked, mine)
    case 'setback': {
      const { at, half } = groundOf(celebration.spot)
      return stage.patch({ kind: 'dull', at, half, life: 1.7, colour: DULL, strength: mine ? 1 : 0.7 })
    }
    case 'bell': return bell(stage, celebration.spot, mine)
    case 'escape': return escape(stage, celebration.from, celebration.colour, mine)
    case 'flashes': return flashes(stage, celebration.spot, mine)
    case 'speech': return speech(stage, celebration.spot, celebration.colour, celebration.phrases, mine)
    case 'legacy': return legacy(stage)
    case 'dream': return overADream(stage, celebration.dreamId, mine)
    case 'win': return overTheBay(stage, mine)
  }
}
