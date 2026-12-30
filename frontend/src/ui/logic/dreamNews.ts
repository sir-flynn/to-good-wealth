import { hasDream } from '../../net/hasDream'
import type { GameState, Player, Worth } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { lastTurn, placeOf, turnsLeft } from './closing'
import { dreamGap, dreamOf } from './progress'
import { named, whenNext } from './relying'
import { scoreOf } from './standings'
import { listOf, plural } from './words'

/** A number that matters and what it is, to be read at a glance. */
export interface Fact { figure: string; words: string }

/** How long there is, and near the end of it, whether this player gets another turn. */
function timeLeft(state: GameState, me: Player): Fact[] {
  const { closing, players } = state
  if (!closing) return []
  const last = lastTurn(state, me)
  if (last) return [{ figure: '1', words: last.replace('Last round.', 'round left.') }]
  const over = turnsLeft(state, me) === 0 ? ' You have had your last turn.' : ''
  const { least, most } = closing
  const grinding = players.some(({ ring }) => ring === 'inner')
  if (!grinding || least === most) return [{ figure: `${least}`, words: `${least === 1 ? 'round' : 'rounds'} left.${over}` }]
  return least > 1
    ? [{ figure: `${least}`, words: `to ${most} rounds left.${over}` }]
    : [{ figure: `${most}`, words: `rounds left at most.${over}` }]
}

/** Saying nothing after a bad offer is remembered on the day somebody gets their dream. */
const markOf = ({ craze }: Player) => craze?.mark ?? 0

function reputation(points: number, me: Player): Fact {
  const mark = me.fame?.past.length === 0 ? markOf(me) : 0
  return { figure: `${points}`, words: `reputation. It counts point for point.${mark > 0 ? ` Saying nothing about that bad offer cost you ${mark}.` : ''}` }
}

/** What their dream brings besides the press, and what to keep back for it. */
function firstProblem(state: GameState, me: Player): Fact[] {
  const { next } = me
  return next && whenNext(state, me) ? [{ figure: `${next.in}`, words: `turns to your first problem: ${named(next)}${next.cost ? `, ${shortMoney(next.cost)}` : ''}.` }] : []
}

/** For whoever has just won their dream: where they stand, what they can still earn, what is safe and how long there is. */
export function forTheBuyer(state: GameState, me: Player): Fact[] {
  const mine = scoreOf(state, me.id)
  if (!mine) return timeLeft(state, me)
  const rival = state.scores?.find(({ playerId }) => playerId !== me.id)
  const worth = state.closing?.worth
  return [
    { figure: `${mine.total}`, words: `points, ${placeOf(state, me.id)}${rival ? `. ${rival.name} has ${rival.total}` : ''}.` },
    reputation(mine.reputation, me),
    ...(worth && mine.stamps > 0 ? [{ figure: `${mine.stamps}`, words: `for stamps, ${worth.stamp} each. These are safe.` }] : []),
    ...firstProblem(state, me),
    ...timeLeft(state, me),
  ]
}

const newStamp = (worth: Worth, turns: number): Fact =>
  ({ figure: `${worth.stamp}`, words: turns === 1 ? 'for a new stamp, if you land on one.' : 'for each new stamp.' })

/** A dream still within reach: every missing stamp takes a turn, and so does getting there. */
function dreamToCome(state: GameState, me: Player, worth: Worth, turns: number): Fact[] {
  const dream = dreamOf(state, me)
  const points = scoreOf(state, me.id)?.dreamWorth
  if (!dream || !points) return [newStamp(worth, turns)]
  const gap = dreamGap(me, dream)
  if (gap.stamps >= turns || (gap.cash > 0 && turns === 1)) return [newStamp(worth, turns)]
  const dreamFact = (how: string): Fact => ({ figure: `${points}`, words: `for your dream, and ${worth.reputation - markOf(me)} for reputation. ${how}` })
  if (gap.cash === 0 && gap.stamps === 0) return [dreamFact(me.reserved ? 'You can buy it at the start of your turn.' : 'You only have to reach it.')]
  const needs = [gap.cash > 0 ? `${shortMoney(gap.cash)} more` : '', gap.stamps > 0 ? plural(gap.stamps, 'more stamp') : ''].filter(Boolean)
  return [dreamFact(`You need ${listOf(needs)}.`), newStamp(worth, turns)]
}

/** Leaving happens as a turn starts, so whoever is short, or is already on their turn, needs another turn after it. */
function leaving(state: GameState, me: Player, worth: Worth, turns: number): Fact[] {
  const { passive, expenses } = me.finances
  const gap = expenses - passive + 1
  if (turns < 2 && (gap > 0 || state.turnId === me.id)) return []
  return [{ figure: `${worth.freedom}`, words: `for leaving The Grind. ${gap > 0 ? `You need another ${money(gap)} a month.` : 'You leave on your next turn.'}` }]
}

/**
 * What somebody can still do in the turns they have, and what it is worth. Nobody in The Grind is pointed at their dream: hardly any get
 * there before the end.
 */
function nextStep(state: GameState, me: Player, turns: number): Fact[] {
  const worth = state.closing?.worth
  if (turns === 0) return []
  if (hasDream(me)) return me.fame ? [reputation(me.fame.reputation, me)] : []
  if (!worth) return []
  return me.ring === 'inner' ? [...leaving(state, me, worth, turns), newStamp(worth, turns)] : dreamToCome(state, me, worth, turns)
}

/** Nobody has a reputation before their dream, so a number that appears from nowhere needs a word about it. */
function newlyKnown({ name, fame }: Player): Fact[] {
  return fame?.past.length === 0 ? [{ figure: `${fame.reputation}`, words: `of those are the reputation ${name} starts with.` }] : []
}

/** For everybody else: who is ahead, what they can still do about it, and how long there is. */
export function forTheRest(state: GameState, me: Player, buyer: Player): Fact[] {
  const [mine, theirs] = [scoreOf(state, me.id), scoreOf(state, buyer.id)]
  const turns = turnsLeft(state, me)
  return [
    ...(mine && theirs ? [{ figure: `${theirs.total}`, words: `points for ${buyer.name}. You have ${mine.total}, ${placeOf(state, me.id)}.` }, ...newlyKnown(buyer)] : []),
    ...nextStep(state, me, turns),
    ...timeLeft(state, me),
  ]
}
