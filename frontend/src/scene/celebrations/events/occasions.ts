import { hasDream } from '../../../net/hasDream'
import { find, hasWon, isOver, type Change } from '../../../audio/director/cue'
import { speechIn } from '../../../audio/director/speech'
import { ring, type Travel, travelOf } from '../../../audio/director/travel'
import type { GameState, Player } from '../../../net/protocol'
import type { Spot } from '../../spaces'
import type { Celebration } from '../celebration'
import { hadTrouble } from './trouble'

export interface Occasion {
  celebration: Celebration
  /** Milliseconds from now, with the dice and the piece allowed for. */
  at: number
}

export interface Occasions { found: Occasion[]; arriveAt: number }

/** When the passport sound lands, for its owner and for everyone else. */
const STAMP_LANDS = { mine: 1000, theirs: 400 }
const TOGETHER = 250

const playing = ({ phase }: GameState) => phase !== 'lobby' && phase !== 'over'
const spotOf = ({ ring, pos }: Player): Spot => ({ ring, pos })

/**
 * Everything worth celebrating in the step from one state of the game to the next. `inTown` says whose town stands on the board: what they buy that
 * has a building is shown there, by scene/town/beacon, and not on the space.
 */
export function occasionsIn(change: Change, inTown: (playerId: string) => boolean = () => false): Occasions {
  const { before, after, myId } = change
  const nothing = { found: [], arriveAt: 0 }
  // Not over the finale, which it would give away, and not again when a table that played on goes back to its result.
  if (after.phase === 'over') return before.phase !== 'lobby' && !before.encore && isOver(after, myId) && !isOver(before, myId) ? { found: [{ celebration: { kind: 'win', mine: hasWon(after, myId) }, at: 0 }], arriveAt: 0 } : nothing
  if (!playing(before) || after.phase === 'lobby') return nothing
  const travel = travelOf(change)
  const arriveAt = travel?.arriveAt ?? 0
  const found = after.players.flatMap(now => {
    const was = find(before, now.id)
    return was ? forPlayer(change, was, now, travel?.roll.playerId === now.id ? travel : null, inTown(now.id)) : []
  })
  return { found: found.map(({ celebration, at }) => ({ celebration, at: at + arriveAt })), arriveAt }
}

/** One player's, the greatest first. Times are from the arrival of the piece. */
function forPlayer(change: Change, was: Player, now: Player, travel: Travel | null, inTown: boolean): Occasion[] {
  const { before, after, myId } = change
  const mine = now.id === myId
  if (now.ring === 'outer' && was.ring === 'inner') return [{ celebration: { kind: 'escape', from: spotOf(was), colour: now.colour, mine }, at: 0 }]
  if (hasDream(now) && !hasDream(was)) return [{ celebration: { kind: 'dream', dreamId: now.dreamId, mine }, at: 0 }]
  if (now.craze?.ended === 'given' && was.craze?.ended !== 'given') return [{ celebration: { kind: 'legacy', mine }, at: 0 }]
  if (hadTrouble(before, after, was, now)) return [{ celebration: { kind: 'setback', spot: spotOf(now), mine }, at: TOGETHER }]
  const bought = purchase(before, after, now)
  const stamped = now.stamps.length > was.stamps.length && bought !== 'bell'
  const speech = speechIn(change)
  const famous = Boolean(now.craze && now.craze.minutes > (was.craze?.minutes ?? 0))
  return [
    ...paydays(after, now, travel).map((spot, i): Occasion => ({ celebration: { kind: 'payday', spot, mine }, at: i * TOGETHER })),
    ...(famous ? [{ celebration: { kind: 'flashes', spot: spotOf(now), mine }, at: TOGETHER } satisfies Occasion] : []),
    ...(bought === 'bell' ? [{ celebration: { kind: 'bell', spot: spotOf(now), mine }, at: 0 } satisfies Occasion] : []),
    ...(bought === 'deal' && !(inTown && hasBuilding(after)) ? [{ celebration: { kind: 'deal', spot: spotOf(now), colour: now.colour, marked: after.card?.kind === 'venture', mine }, at: 0 } satisfies Occasion] : []),
    ...(stamped ? [{ celebration: { kind: 'stamp', spot: spotOf(now), mine }, at: mine ? STAMP_LANDS.mine : STAMP_LANDS.theirs } satisfies Occasion] : []),
    ...(speech?.giver.id === now.id ? [{ celebration: { kind: 'speech', spot: spotOf(now), colour: now.colour, phrases: speech.phrases, mine }, at: speech.begins } satisfies Occasion] : []),
  ]
}

/** What the player whose turn it is has just said yes to, if it is something they now own. */
function purchase(before: GameState, after: GameState, { id }: Player): 'deal' | 'bell' | null {
  const { card } = after
  if (!card?.taken || after.turnId !== id || before.card?.id !== card.id || before.card.taken) return null
  switch (card.kind) {
    case 'company': return card.effect === 'float' ? 'bell' : 'deal'
    case 'property':
    case 'business':
    case 'shares':
    case 'venture': return 'deal'
    default: return null
  }
}

/** Shares have none, and a hotel has its own mark on its space. */
const hasBuilding = ({ card }: GameState) => card?.kind === 'property' || card?.kind === 'business' || card?.kind === 'company'

/** The payday spaces reached or passed in a roll, unless there was nothing left to be paid. */
function paydays(state: GameState, { finances }: Player, travel: Travel | null): Spot[] {
  if (!travel) return []
  const { card } = state
  const paid = card?.kind === 'payday' ? (card.cashflow ?? 0) : finances.cashflow
  if (paid <= 0) return []
  const spaces = ring(state, travel.roll)
  return travel.steps.flatMap(({ space }) => (spaces[space].kind === 'payday' ? [{ ring: travel.roll.ring, pos: space }] : []))
}
