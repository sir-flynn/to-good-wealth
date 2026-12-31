import type { GameState } from '../../net/protocol'
import type { Director, Visit } from '../camera/director'
import { isNeeded } from '../world/needed'
import type { TownNews } from './changes'
import { RANKS } from './weights'

/** Whose changes a player wants to be taken to see. */
export type Wanted = 'all' | 'mine' | 'none'

/** `full` and `short` go right up to it. `back` looks at the whole town from the water. `glide` leans towards it with the board still in the picture. */
export type Manner = 'full' | 'short' | 'back' | 'glide'

export interface Trip {
  playerId: string
  /** What it is about, or null for the whole town. */
  block: number | null
  manner: Manner
  why: 'mine' | 'theirs' | 'asked'
  /** With the way there, until the camera sets off home. Without it they stay until they have seen enough. */
  seconds?: number
}

/** How long before what there is to see begins, while the camera is on its way. */
export const ON_THE_WAY = 0.8
const SECONDS: Record<Manner, number> = { full: 5.8, short: 3.4, back: 4, glide: 3 }
/** Something waits this long for the camera, and then goes on at home. */
const PATIENCE_MS = 8000

/** The change that the camera should look at: what the light falls on, or else the first there is to see. */
const heartOf = ({ changes }: TownNews) => (changes.find(({ beacon }) => beacon) ?? changes.find(({ block }) => block !== null))?.block ?? null

/** What the camera does about news from a town. Most of it is seen from the seat, and nobody is ever taken to see what somebody else has lost. */
export function tripFor(news: TownNews, myId: string | null, wanted: Wanted): Trip | null {
  const mine = news.playerId === myId
  if (wanted === 'none' || (!mine && wanted === 'mine')) return null
  const has = (...what: string[]) => news.changes.some((change) => what.includes(change.what))
  const rose = RANKS.indexOf(news.rank.now) > RANKS.indexOf(news.rank.was)
  const great = news.first || rose || has('floated')
  const trip = (manner: Manner, block = heartOf(news)): Trip => ({ playerId: news.playerId, block, manner, why: mine ? 'mine' : 'theirs', seconds: SECONDS[manner] })
  if (news.freshStart) return mine ? trip('back', null) : null
  if (!mine) return great || news.good ? trip('glide') : null
  if (great) return trip('full')
  return has('bought', 'grown', 'done') ? trip('short') : null
}

/** What the page knows that has a say in where the camera may go. */
export interface Circumstances {
  state: GameState | null
  myId: string | null
  /** Dice or a piece are on their way. */
  moving: boolean
  /** They are typing, or have a panel open. */
  busy: boolean
  /** Unix ms. */
  now: number
}

/** Whether a card is up that nobody has answered yet. One that has been is only there to be read, and what it bought may be looked at meanwhile. */
const isOpen = ({ phase, card, waiting, turnId }: GameState) => phase === 'choose' || (phase === 'card' && !(card?.taken && waiting.every((id) => id === turnId)))

/**
 * Whether anything at the table comes before looking at a town. Somebody who has asked to look goes on doing so while others throw and read;
 * what they did not ask for makes way for those too. `since` is the turn on which they set off: it does not call them, but the next of
 * their own does.
 */
export function isCalled({ state, myId, moving, busy, now }: Circumstances, { asked, since }: { asked: boolean; since: number | null }): boolean {
  if (!state) return true
  const { phase, turnId, turnNo, call, pause } = state
  if (phase === 'lobby' || phase === 'over' || call || pause) return true
  if ((turnId === myId && phase === 'roll' && turnNo !== since) || isNeeded(state, myId, now)) return true
  return asked ? turnId === myId && (moving || isOpen(state)) : moving || busy || isOpen(state)
}

interface Booked extends Trip { turnNo: number; until: number }

/**
 * Takes this player to see what has happened in a town, and brings them back. It has one lease of the camera at a time and one trip that waits
 * for it. Nothing at the table waits for either, and the server never hears of them.
 */
export class Visits {
  private lease: { visit: Visit; trip: Booked } | null = null
  private waiting: Booked | null = null
  /** The last round in which the camera went to a town of somebody else's. */
  private lastTheirs = -1

  constructor(private readonly director: Pick<Director, 'ask' | 'visit'>) {}

  /** Where the camera is, or is on its way to. */
  get trip(): Trip | null { return this.lease?.trip ?? null }
  /** Whose town the camera is about to look at closely, or does already. */
  get about(): string | null { return this.lease ? this.lease.trip.playerId : this.waiting?.playerId ?? null }
  /** Whether what has happened in a town should wait for the camera before it is shown. */
  awaits(playerId: string) { return this.waiting?.playerId === playerId }

  /** Puts the best of this in line. What was waiting goes on at home, and so does the rest of it. */
  hear(news: TownNews[], wanted: Wanted, circumstances: Circumstances) {
    const { state, myId, now } = circumstances
    if (!state) return
    const trips = news.flatMap((each) => tripFor(each, myId, wanted) ?? []).filter((trip) => !this.hadEnough(trip, state))
    const best = trips.find(({ why }) => why === 'mine') ?? trips[0]
    if (!best || (best.why === 'theirs' && this.waiting?.why === 'mine')) return
    this.waiting = { ...best, turnNo: state.turnNo, until: now + PATIENCE_MS }
    this.look(circumstances)
  }

  /** Somebody has pressed a town, or a player's row. They stay as long as they like, or until the table calls. False if it does already. */
  go(playerId: string, circumstances: Circumstances, block: number | null = null): boolean {
    const { state, now } = circumstances
    if (!state?.players.some(({ id }) => id === playerId)) return false
    const trip: Booked = { playerId, block, manner: block === null ? 'back' : 'full', why: 'asked', turnNo: state.turnNo, until: now }
    if (isCalled(circumstances, termsOf(trip))) return false // on a turn of their own they may look round before they roll
    this.waiting = null
    return this.begin(trip, state)
  }

  /** To be asked whenever anything has changed, and before every picture. Sets off if the table lets it, and comes home if it does not. */
  look(circumstances: Circumstances) {
    const { state, now, myId } = circumstances
    const here = ({ playerId }: Trip) => Boolean(state?.players.some(({ id }) => id === playerId))
    if (this.lease && (!here(this.lease.trip) || isCalled(circumstances, termsOf(this.lease.trip)))) this.end()
    const next = this.waiting
    if (!next || !state) return
    const theirTurnCame = state.turnId === myId && state.turnNo !== next.turnNo
    if (now >= next.until || !here(next) || theirTurnCame || this.hadEnough(next, state)) this.waiting = null
    else if ((!this.lease || (this.lease.trip.why === 'theirs' && next.why === 'mine')) && !isCalled(circumstances, termsOf(next))) {
      this.waiting = null
      this.begin(next, state)
    }
  }

  /** A press on the picture, or a key: what they did not ask for makes way at once. */
  touched() {
    this.waiting = null
    if (this.lease && this.lease.trip.why !== 'asked') this.end()
  }

  /** Home, now. */
  end() {
    const { lease } = this
    this.lease = null
    lease?.visit.end()
  }

  /** After the table has gone, or while nobody is looking. */
  clear() {
    this.waiting = null
    this.end()
    this.lastTheirs = -1
  }

  /** One look at somebody else's town is enough for a round. */
  private hadEnough({ why }: Trip, state: GameState) { return why === 'theirs' && roundOf(state) === this.lastTheirs }

  private begin(trip: Booked, state: GameState): boolean {
    const { playerId, block, why, seconds } = trip
    const visit = this.director.ask({ kind: 'town', playerId, ...(block !== null && { plot: block }) }, why, seconds)
    if (this.director.visit !== visit) { // something else has the camera, and this is not worth waiting in its line for
      visit.end()
      return false
    }
    const lease = { visit, trip }
    this.lease = lease
    if (why === 'theirs') this.lastTheirs = roundOf(state)
    void visit.ended.then(() => { if (this.lease === lease) this.lease = null })
    return true
  }
}

const roundOf = ({ race }: GameState) => race?.round ?? 0
const termsOf = ({ why, turnNo }: Booked) => ({ asked: why === 'asked', since: why === 'theirs' ? null : turnNo })
