import type { GameState, Player } from '../../net/protocol'
import { isNeeded } from './needed'

/** The most journeys that begin by themselves in one game, and the fewest rounds from one to the next. */
export const MOST = 5
export const APART = 4
/** A moment that found no quiet time by the end of the next round has passed. */
const KEPT_ROUNDS = 1

/** What has just happened to a player that is worth going to see: a dream or a stake bought, a move into a hotel, or the first time out. */
export type MomentKind = 'dream' | 'stake' | 'stay' | 'outing'
/** `place` is the id of the place or the dream, which is also that of its maps. */
export interface Moment { kind: MomentKind; place: string; round: number }

/** The journeys of one game so far: those that began by themselves, and every place that has been seen. `round` is when it was last written in. */
export interface Journal { code: string; round: number; flown: { place: string; round: number }[]; been: string[] }

type Table = Pick<GameState, 'code' | 'phase' | 'turnId' | 'turnNo' | 'players' | 'race'>
type Asking = Pick<GameState, 'phase' | 'turnId' | 'turnNo' | 'waiting' | 'deadline' | 'players' | 'pause' | 'call' | 'result'>

export const roundOf = ({ race, turnNo, players }: Pick<GameState, 'race' | 'turnNo' | 'players'>) => race?.round ?? Math.ceil(turnNo / Math.max(1, players.length))

const mine = ({ players }: Pick<GameState, 'players'>, myId: string) => players.find(({ id }) => id === myId)
const hotels = ({ holdings }: Player) => holdings.filter(({ kind, placeId }) => kind === 'hotel' && placeId)

/**
 * What has happened to this player since the state before. It looks at nobody else, so that nothing about another player can be learnt from
 * whether a journey is offered. A page that has only just arrived has no state before, and nothing has happened to it.
 */
export function momentOf(before: Table | null, now: Table, myId: string | null): Moment | null {
  if (!myId || !before || before.code !== now.code || before.phase === 'lobby' || now.phase === 'lobby' || now.turnNo < before.turnNo) return null
  const [was, me] = [mine(before, myId), mine(now, myId)]
  if (!was || !me) return null
  const moment = (kind: MomentKind, place: string | undefined): Moment | null => (place ? { kind, place, round: roundOf(now) } : null)
  if (me.dreamTurn && !was.dreamTurn) return moment('dream', me.dreamId)
  const stake = hotels(me).find(({ id }) => !was.holdings.some((held) => held.id === id))
  if (stake) return moment('stake', stake.placeId)
  if (me.residency && me.residency.place.id !== was.residency?.place.id) return moment('stay', me.residency.place.id)
  return was.stamps.length === 0 && me.stamps.length > 0 ? moment('outing', me.stamps[0].placeId) : null
}

export const hasPassed = ({ round }: Moment, now: number) => now > round + KEPT_ROUNDS

/** The newest moment there is still time for, at a place that can be visited. A newer one at any other place does not stand in its way. */
export const latestAt = (moments: Moment[], places: { id: string }[], round: number): Moment | null =>
  moments.findLast(moment => !hasPassed(moment, round) && places.some(({ id }) => id === moment.place)) ?? null

/** The journal to go on with. Another game begins an empty one, and so does a rematch in the same room. */
export function journalFor(kept: Journal | null, state: Pick<GameState, 'code' | 'phase' | 'race' | 'turnNo' | 'players'>): Journal {
  const goesOn = kept?.code === state.code && state.phase !== 'lobby' && kept.round <= roundOf(state)
  return goesOn ? kept : { code: state.code, round: 0, flown: [], been: [] }
}

/** Whether a game has room for one more journey that nobody asked for. */
export const mayBeginItself = ({ place }: Moment, { flown, been }: Journal, round: number) =>
  flown.length < MOST && !been.includes(place) && flown.every((last) => round - last.round >= APART)

/** A journey that nobody asked for has begun, which counts even if it is cut short. */
export const begun = (journal: Journal, place: string, round: number): Journal => ({ ...journal, round, flown: [...journal.flown, { place, round }] })

/** The place has been seen, however they came to see it. */
export const seen = (journal: Journal, place: string, round: number): Journal =>
  ({ ...journal, round, been: journal.been.includes(place) ? journal.been : [...journal.been, place] })

/** A question or a vote that somebody else waits on, on anybody's turn. */
const isAsked = ({ pause, call, result, phase, turnId, waiting }: Asking, myId: string) =>
  Boolean(pause && !pause.on && !pause.agreed.includes(myId)) || Boolean(call?.waiting.includes(myId)) || Boolean(result?.carryOn?.waiting.includes(myId))
  || (phase === 'card' && turnId !== myId && waiting.includes(myId))

const isTheirMove = ({ phase, turnId, waiting }: Asking, myId: string) =>
  phase === 'card' ? waiting.includes(myId) : (phase === 'roll' || phase === 'choose') && turnId === myId

/** Bots do not mind waiting. */
const isWaitedFor = ({ players }: Asking, myId: string) => players.some(({ id, bot, connected }) => id !== myId && !bot && connected)

/** Which turn of their own a player set off on, if they did. */
export const turnLeft = (state: Asking, myId: string) => (isTheirMove(state, myId) ? state.turnNo : null)

export type Call = 'asked' | 'clock' | 'turn'

/**
 * What brings a player home at once, or keeps them there: a question or a vote, little time left on a clock of theirs, or their turn once
 * it has come and another person waits for them. With only bots at the table it is theirs to say, and they are told. `left` is from `turnLeft`.
 */
export function callHome(state: Asking | null, myId: string | null, now: number, left: number | null): Call | null {
  if (!state || !myId) return null
  if (isAsked(state, myId)) return 'asked'
  if (isNeeded(state, myId, now)) return 'clock'
  return isTheirMove(state, myId) && state.turnNo !== left && isWaitedFor(state, myId) ? 'turn' : null
}

/** What else is going on in this player's page. */
export interface Around {
  /** Dice or a piece on their way, a journey already, or anything else that has the camera or holds it. */
  busy: boolean
  /** A sheet is open, or something is being typed. */
  reading: boolean
  /** The tab is out of sight, or the connection has gone. */
  absent: boolean
}

/** Whether a journey may begin by itself at this moment: nothing is asked of the player, moving, open or being typed. */
export const isAtLeisure = (state: Asking, myId: string, { busy, reading, absent }: Around) =>
  !busy && !reading && !absent && !state.pause && ['roll', 'choose', 'card'].includes(state.phase) && !isTheirMove(state, myId) && !isAsked(state, myId)

/** After the last result, whoever has their dream may see it once more, when they have seen how it ended. */
export function lastLook({ phase, players, result }: Pick<GameState, 'phase' | 'players' | 'result'>, myId: string | null): string | null {
  const me = players.find(({ id }) => id === myId)
  return phase === 'over' && me?.dreamTurn && !result?.watching?.includes(me.id) ? me.dreamId : null
}
