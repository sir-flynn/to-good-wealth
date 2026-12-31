import { Vector3 } from 'three'
import { audio } from '../../../audio'
import type { DreamId } from '../../../net/protocol'
import { useGame } from '../../../net/store'
import { AQUALOT, DREAM_PLOTS, standingOn } from '../../layout'
import { AT_SEA, seatsIn } from '../../seats'
import type { Stage } from '../stage/Stage'
import { type Firework, firework } from './fireworks'
import { between } from './scatter'

const LOWEST = 2.6
/** How far up the clear part of the window, where the water lies in front of the board. */
const NEAR_SHORE = 0.17

/** Each firework in turn: its kind, when it opens, how far across the clear part of the window and how high up it. */
type Cue = [type: Firework, at: number, across: number, up: number]

const ESCAPE: Cue[] = [['peony', 2.6, -0.35, 0.8], ['ring', 3.2, 0.3, 0.86], ['peony', 3.9, 0, 0.84], ['willow', 4.6, -0.1, 0.86]]
const DREAM: Cue[] = [
  ['willow', 1, 0.3, 0.86], ['peony', 1.9, -0.4, 0.78], ['peony', 2.4, 0.42, 0.8], ['ring', 3.2, -0.3, 0.88], ['peony', 4, 0.3, 0.76], ['peony', 4.5, -0.3, 0.84],
  ['willow', 5.4, -0.34, 0.86], ['willow', 5.9, 0.3, 0.82],
]
/** For a change to the rules, once the bells have rung: as good for everybody as it is for whoever made it. */
const TABLE: Cue[] = [
  ['ring', 2.6, 0, 0.84], ['peony', 3.4, -0.5, 0.8], ['peony', 3.9, 0.5, 0.82], ['willow', 4.8, -0.2, 0.86], ['ring', 5.6, 0.32, 0.82], ['willow', 6.4, 0.1, 0.86],
]
const WIN: Cue[] = [
  ['peony', 1.8, -0.55, 0.78], ['peony', 2.4, 0.5, 0.8], ['willow', 3.1, 0, 0.86], ['ring', 4, -0.3, 0.84], ['ring', 4.4, 0.34, 0.8], ['peony', 5.1, 0.72, 0.76],
  ['peony', 5.6, -0.7, 0.82], ['willow', 6.3, 0.25, 0.86], ['willow', 6.8, -0.35, 0.82], ['peony', 7.6, 0.05, 0.78], ['ring', 8, 0.6, 0.84], ['peony', 8.5, -0.55, 0.8],
  ['peony', 9.1, 0.35, 0.86], ['peony', 9.5, -0.15, 0.8], ['willow', 10.2, -0.62, 0.86], ['willow', 10.6, 0.6, 0.86], ['willow', 11, 0, 0.84],
]

const sound = (stage: Stage, at: number, gain: number) => stage.after(at, () => void audio.play('win-fireworks', { gain }))
/** Two in every three, spread over the same time. */
const fewer = (cues: Cue[]) => cues.filter((_, i) => i % 3 !== 1)

/** Over the far water, as a first taste. */
export function overTheWater(stage: Stage, mine: boolean) {
  for (const [type, at, across, up] of mine ? ESCAPE : fewer(ESCAPE)) {
    firework(stage, at, () => spread(stage, type, across * 0.8, stage.outlook.steep ? NEAR_SHORE : up, mine ? 0.17 : 0.13))
  }
  sound(stage, 2.2, mine ? 0.4 : 0.25)
}

/** Over the whole bay. The winner hears these from the audio director. */
export function overTheBay(stage: Stage, mine: boolean) {
  for (const [type, at, across, up] of WIN) firework(stage, at, () => spread(stage, type, across, up, type === 'willow' ? 0.2 : 0.17))
  if (!mine) sound(stage, 2, 0.4)
}

export function overTheTable(stage: Stage) {
  for (const [type, at, across, up] of TABLE) firework(stage, at, () => spread(stage, type, across, stage.outlook.steep ? NEAR_SHORE : up, 0.16))
  sound(stage, 2.4, 0.4)
}

function spread(stage: Stage, type: Firework, across: number, up: number, share: number) {
  const at = stage.outlook.aim(across + between(-0.06, 0.06), up, between(34, 46), LOWEST)
  return { type, at, radius: stage.outlook.sized(share, at) }
}

/** Behind and above a dream, wherever it stands. */
export function overADream(stage: Stage, dreamId: DreamId, mine: boolean) {
  const dream = placeOf(dreamId)
  for (const [type, at, across, up] of mine ? DREAM : fewer(DREAM)) {
    firework(stage, at, () => {
      const { outlook } = stage
      const point = outlook.aim(Math.min(0.75, Math.max(-0.75, outlook.across(dream) + across)), up, outlook.distance(dream) + between(6, 11), LOWEST)
      return { type, at: point, radius: outlook.sized(mine ? 0.18 : 0.14, point) }
    })
  }
  sound(stage, 0.9, mine ? 0.5 : 0.3)
}

export function placeOf(dreamId: DreamId): Vector3 {
  if (dreamId === AT_SEA) return new Vector3(...AQUALOT.position)
  const seat = seatsIn(useGame.getState().state).indexOf(dreamId)
  return new Vector3(...standingOn(DREAM_PLOTS[Math.max(0, seat)], dreamId).position)
}
