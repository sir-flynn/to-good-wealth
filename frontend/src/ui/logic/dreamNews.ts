import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { lastTurn, standingNow, turnsLeft } from './closing'
import { nextPoints } from './race'
import { named, whenNext } from './relying'
import { scoreOf } from './standings'

/** A number that matters and what it is, to be read at a glance. */
export interface Fact { figure: string; words: string }

const WAYS_SHOWN = 3 // the nearest of what there is still to earn. All of it is in the race's own sheet

/** How long there is, and near the end of it, whether this player gets another turn. */
export function timeLeft(state: GameState, me: Player): Fact[] {
  const { closing } = state
  if (!closing) return []
  const last = lastTurn(state, me)
  if (last) return [{ figure: '1', words: last.replace('Last round.', 'round left.') }]
  return [{ figure: `${closing.left}`, words: `rounds left, counting this one.${turnsLeft(state, me) === 0 ? ' You have had your last turn.' : ''}` }]
}

/** What their dream brings besides the press, and what to keep back for it. */
function firstProblem(state: GameState, me: Player): Fact[] {
  const { next } = me
  return next && whenNext(state, me) ? [{ figure: `${next.in}`, words: `turns to your first problem: ${named(next)}${next.cost ? `, ${shortMoney(next.cost)}` : ''}.` }] : []
}

/** What somebody can still do for more points, and what each thing is worth. */
export const stillToEarn = (state: GameState, me: Player): Fact[] =>
  nextPoints(state, me).slice(0, WAYS_SHOWN).map(({ points, words }) => ({ figure: `${points}`, words }))

/** For whoever has just won their dream: where they stand, what they can still earn and how long there is. */
export function forTheBuyer(state: GameState, me: Player): Fact[] {
  const mine = scoreOf(state, me.id)
  if (!mine) return timeLeft(state, me)
  const rival = state.scores?.find(({ playerId }) => playerId !== me.id)
  return [
    { figure: `${mine.total}`, words: `points, ${standingNow(state, me.id)}${rival ? `. ${rival.name} has ${rival.total}` : ''}.` },
    ...stillToEarn(state, me),
    ...firstProblem(state, me),
    ...timeLeft(state, me),
  ]
}

/** For everybody else: where that leaves them, what they can still do about it, and how long there is. */
export function forTheRest(state: GameState, me: Player, buyer: Player): Fact[] {
  const [mine, theirs] = [scoreOf(state, me.id), scoreOf(state, buyer.id)]
  return [
    ...(mine && theirs ? [{ figure: `${theirs.total}`, words: `points for ${buyer.name}. You have ${mine.total}, ${standingNow(state, me.id)}.` }] : []),
    ...stillToEarn(state, me),
    ...timeLeft(state, me),
  ]
}

/** For everybody, as the last lap is called: where they stand, what they can still earn and how long there is. */
export function forTheTable(state: GameState, me: Player): Fact[] {
  const mine = scoreOf(state, me.id)
  return [
    ...(mine ? [{ figure: `${mine.total}`, words: `points so far, ${standingNow(state, me.id)}.` }] : []),
    ...stillToEarn(state, me),
    ...timeLeft(state, me),
  ]
}
