import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { isLastRound, placeOf } from './closing'
import { dreamGap, dreamOf } from './progress'
import { scoreOf } from './standings'
import { listOf, plural } from './words'

/** A number that matters and what it is, to be read at a glance. */
export interface Fact { figure: string; words: string }

function timeLeft(state: GameState): Fact[] {
  const { closing, players } = state
  if (!closing) return []
  if (isLastRound(state)) return [{ figure: '1', words: 'round left. This is the last.' }]
  const { least, most } = closing
  const grinding = players.some(({ ring }) => ring === 'inner')
  if (!grinding || least === most) return [{ figure: `${least}`, words: `${least === 1 ? 'round' : 'rounds'} left.` }]
  return least > 1
    ? [{ figure: `${least}`, words: `to ${most} rounds left.` }]
    : [{ figure: `${most}`, words: 'rounds left at most.' }]
}

const reputation = (points: number): Fact => ({ figure: `${points}`, words: 'reputation. It counts point for point.' })

/** For whoever has just won their dream: where they stand, what they can still earn, what is safe and how long there is. */
export function forTheBuyer(state: GameState, me: Player): Fact[] {
  const mine = scoreOf(state, me.id)
  if (!mine) return timeLeft(state)
  const rival = state.scores?.find(({ playerId }) => playerId !== me.id)
  const worth = state.closing?.worth
  return [
    { figure: `${mine.total}`, words: `points, ${placeOf(state, me.id)}${rival ? `. ${rival.name} has ${rival.total}` : ''}.` },
    reputation(mine.reputation),
    ...(worth && mine.stamps > 0 ? [{ figure: `${mine.stamps}`, words: `for stamps, ${worth.stamp} each. These are safe.` }] : []),
    ...timeLeft(state),
  ]
}

function dreamToCome(state: GameState, me: Player): Fact[] {
  const dream = dreamOf(state, me)
  const worth = state.closing?.worth
  const points = scoreOf(state, me.id)?.dreamWorth
  if (!dream || !worth || !points) return []
  if (me.ring === 'inner') return [{ figure: `${points}`, words: `for your dream after that, and ${worth.reputation} for reputation.` }]
  const gap = dreamGap(me, dream)
  const needs = [gap.cash > 0 ? `${shortMoney(gap.cash)} more` : '', gap.stamps > 0 ? plural(gap.stamps, 'more stamp') : ''].filter(Boolean)
  return [
    { figure: `${points}`, words: `for your dream, and ${worth.reputation} for reputation. ${needs.length > 0 ? `You need ${listOf(needs)}.` : 'You only have to reach it.'}` },
    ...(gap.stamps > 0 ? [{ figure: `${worth.stamp}`, words: 'for each new stamp on the way.' }] : []),
  ]
}

/** The most useful thing somebody can still do, and what it is worth. */
function nextStep(state: GameState, me: Player): Fact[] {
  if (me.fame) return [reputation(me.fame.reputation)]
  const worth = state.closing?.worth
  if (me.ring === 'outer' || !worth) return dreamToCome(state, me)
  const { passive, expenses } = me.finances
  const gap = expenses - passive + 1
  const leaving = { figure: `${worth.freedom}`, words: `for leaving The Grind. ${gap > 0 ? `You need another ${money(gap)} a month.` : 'You leave on your next turn.'}` }
  return [leaving, ...dreamToCome(state, me)]
}

/** For everybody else: who is ahead, what they can still do about it, and how long there is. */
export function forTheRest(state: GameState, me: Player, buyer: Player): Fact[] {
  const [mine, theirs] = [scoreOf(state, me.id), scoreOf(state, buyer.id)]
  return [
    ...(mine && theirs ? [{ figure: `${theirs.total}`, words: `points for ${buyer.name}. You have ${mine.total}, ${placeOf(state, me.id)}.` }] : []),
    ...nextStep(state, me),
    ...timeLeft(state),
  ]
}
