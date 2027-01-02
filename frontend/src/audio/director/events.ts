import { cardCues, declineCues } from './cards'
import { companyCues } from './company'
import { crazeCues } from './craze'
import { honourCues } from './honours'
import type { Change, Cue } from './cue'
import { moneyCues } from './money'
import { movementCues } from './movement'
import { raceCues } from './race'
import { rowCues } from './rows'
import { speechCues } from './speech'
import { stampCues } from './stamps'
import { travelOf } from './travel'
import { turnCues } from './turns'
import { worldCues } from './world'

/** Two musical phrases at once is a muddle, so only the most important is kept. */
const STINGS = [
  'sting-win', 'sting-other-wins', 'sting-escape', 'sting-fresh-start', 'sting-dream-ready', 'sting-redundancy', 'sting-baby',
  'sting-honour', 'sting-honour-lost', 'sting-setback', 'sting-giving', 'sting-deal', 'sting-stamp', 'sting-turn',
]

export interface Moment { cues: Cue[]; arriveAt: number; rolled: boolean }

/** Everything worth hearing in the step from one state to the next. */
export function momentOf(change: Change): Moment {
  const { before, after } = change
  if (after.phase === 'lobby') return { cues: companyCues(change), arriveAt: 0, rolled: false }
  if (before.phase === 'lobby') return { cues: [{ id: 'sting-start', at: 0 }], arriveAt: 0, rolled: false }
  const travel = travelOf(change)
  const arriveAt = travel?.arriveAt ?? 0
  const cues = [
    ...companyCues(change),
    ...(travel ? movementCues(change, travel) : []),
    ...cardCues(change, arriveAt),
    ...declineCues(change, arriveAt),
    ...stampCues(change, arriveAt),
    ...speechCues(change, arriveAt),
    ...crazeCues(change, arriveAt),
    ...honourCues(change, arriveAt),
    ...worldCues(change, arriveAt),
    ...rowCues(change, arriveAt),
    ...raceCues(change, arriveAt),
    ...moneyCues(change, travel, arriveAt),
    ...turnCues(change, arriveAt),
  ]
  return { cues: withOneSting(cues), arriveAt, rolled: travel !== null }
}

function withOneSting(cues: Cue[]): Cue[] {
  const present = STINGS.find((id) => cues.some((cue) => cue.id === id))
  return cues.filter((cue) => !cue.id.startsWith('sting-') || cue.id === present)
}
