// Who has which part of a block. It is settled by the block alone, so that nothing a player owns moves when the rest of the town changes.
import type { Block } from '../describe'
import type { Bag } from '../kit/bag'
import type { Lot } from '../plans/plan'

/** Metres of street that a small and a big deal take. A good one takes the whole front. */
const SHARE = { small: 7.2, big: 9.6, good: 99 }
/** Less street than this is no use to a neighbour, so the owned building has it too. */
const LEAST_KEPT = 2.6
/** Metres kept along the back for a row of houses that looks the other way. */
const BACK_ROW = 3.7

/** A stretch of the front. */
export interface Stretch { x0: number; x1: number }
export interface Shares {
  /** What each owned building has, in the order they were bought. The first is at the end of the block, so that a second does not move it. */
  owned: Stretch[]
  /** What grows on a block that nothing has been built on. */
  open: Stretch | null
  /** Kept for neighbours from the start: a garden until they come. */
  kept: Stretch | null
  /** Which side of the owned buildings the neighbours are on: -1 left, 1 right. */
  side: -1 | 1
  /** How far back the block goes, behind the deepest part of a front that bends, and how much of that is kept for the back row. */
  deep: number
  back: number
}

export function sharesOf({ buildings, look }: Block, { wide, deep: whole, bow }: Lot): Shares {
  const side = look % 2 ? -1 : 1
  const deep = whole - bow
  /** From `from` to `to` metres along, counted from the owned end. */
  const stretch = (from: number, to: number): Stretch => (side > 0 ? { x0: -wide / 2 + from, x1: -wide / 2 + to } : { x0: wide / 2 - to, x1: wide / 2 - from })
  const shares = buildings.length ? buildings.map(({ deal }) => Math.min(SHARE[deal], wide)) : [Math.min(SHARE.small, wide)]
  const total = shares.reduce((sum, share) => sum + share, 0)
  const taken = wide - total > LEAST_KEPT ? total : wide
  let at = 0
  const each = shares.map((share) => stretch(at, (at += (share * taken) / total)))
  const good = buildings.some(({ deal }) => deal === 'good')
  return { owned: buildings.length ? each : [], open: buildings.length ? null : each[0], kept: taken < wide ? stretch(taken, wide) : null, side, deep, back: !good && deep > 9.4 ? BACK_ROW : 0 }
}

/** How far the middle of a front that bends lies behind its ends, at `x`. */
export const curve = (x: number, wide: number, bow: number) => bow * (1 - ((2 * x) / wide) ** 2)
/** Draws something with its middle at `x` along a front that may bend. */
export const onFront = (bag: Bag, x: number, { wide, bow }: Pick<Lot, 'wide' | 'bow'>, draw: () => void) => bag.at(x, 0, -curve(x, wide, bow), -Math.atan((8 * bow * x) / (wide * wide)), draw)
