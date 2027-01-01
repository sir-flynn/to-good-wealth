import type { GameState, Mine, Player } from '../../../net/protocol'
import type { ThingName } from '../things'
import { bookSlips } from './book'
import { dreamSlips } from './dream'
import { flagSlips } from './flag'
import { keysSlips } from './keys'
import { passportSlips } from './passport'
import { plateSlips } from './plate'
import { postSlips } from './post'
import { seatsSlips } from './seats'
import { sharesSlips } from './shares'

/** What comes first where one thing has more to say than fits. Advice, which can wait for another turn, is last of all. */
export const ORDER = ['roll', 'due', 'cost', 'brought', 'advice'] as const

/** A piece of news that sticks out from behind a thing. */
export interface Slip {
  key: string
  /** Why it comes before or after another: the roll takes it away, it falls due, it cost something, it brought something, or it is only advice. */
  rank: (typeof ORDER)[number]
  /** The whole of it, for its name and for the page it is filed on. */
  words: string
  /** Two lines of 28 letters on a laptop, and one of 14 on a phone. A sum stands first, with its sign. */
  laptop: string
  phone: string
  /** There is something to open or to settle, which the square in lamplight says. */
  mark?: boolean
  /** How long it stays out: until this player rolls again, for a round, until it is opened, or until it is settled. */
  until: 'roll' | 'round' | 'opened' | 'settled'
}

/** On somebody's place card, where everybody reads it. */
export interface SeatSlip extends Slip { playerId: string; /** The turn it is from, as the newest two show. */ turn: number }

/** News of a player's own things may draw on what only they know. */
export type OwnSlips = (state: GameState, me: Player, mine: Mine | null) => Slip[]
/** News for place cards and the flag. It is never given what only one player knows, so it cannot tell it. */
export type PublicSlips<Kind extends Slip = Slip> = (state: GameState) => Kind[]

const SOURCES: Record<ThingName | 'post', OwnSlips> = {
  dream: dreamSlips, book: bookSlips, keys: keysSlips, passport: passportSlips, shares: sharesSlips, plate: plateSlips, post: postSlips,
}

export type SlipPlace = ThingName | 'post' | 'flag'
export interface AllSlips extends Record<SlipPlace, Slip[]> { seats: SeatSlip[] }

/** Those that matter most first, and otherwise in the order they were told. */
export const inOrder = <Kind extends Slip>(slips: Kind[]): Kind[] => [...slips].sort((a, b) => ORDER.indexOf(a.rank) - ORDER.indexOf(b.rank))

/** All that is new, by the thing it belongs to. */
export function slipsFor(state: GameState, me: Player, mine: Mine | null): AllSlips {
  const own = Object.fromEntries(Object.entries(SOURCES).map(([place, tell]) => [place, inOrder(tell(state, me, mine))])) as Record<ThingName | 'post', Slip[]>
  return { ...own, flag: inOrder(flagSlips(state)), seats: seatsSlips(state) }
}

/** What one slip on a thing says: the first of them, and how many more are inside. */
export function onTop(slips: Slip[]): { slip: Slip; more: string | null } | null {
  const [slip] = inOrder(slips)
  return slip ? { slip, more: slips.length > 1 ? `and ${slips.length - 1} more` : null } : null
}

const SEATS_SHOWN = 2

/** Place cards have room for two between them, the newest. The rest is only in what has happened. */
export const onSeats = (slips: SeatSlip[]): SeatSlip[] => slips.map((slip, i) => ({ slip, i })).sort((a, b) => b.slip.turn - a.slip.turn || b.i - a.i).slice(0, SEATS_SHOWN).map(({ slip }) => slip)

/** Where a slip goes once it has run its time. A letter is kept with the letters, and what everybody saw in what has happened. */
export type Filed = 'cash' | 'passport' | 'shares' | 'name' | 'letters' | 'log' | null
const FILES: Record<SlipPlace | 'seats', Filed> = { book: 'cash', keys: 'cash', passport: 'passport', shares: 'shares', plate: 'name', post: 'letters', flag: 'log', seats: 'log', dream: null }
export const filedUnder = (place: SlipPlace | 'seats'): Filed => FILES[place]

/** How many things are new, said once for somebody who does not see them. */
export function newsCount({ seats: _, ...places }: AllSlips): string | null {
  const count = Object.values(places).filter((slips) => slips.length > 0).length
  return count === 0 ? null : count === 1 ? '1 thing is new' : `${count} things are new`
}
