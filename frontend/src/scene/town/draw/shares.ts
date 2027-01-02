// Who has which part of a block. It is settled by the block alone, so that nothing a player owns moves when the rest of the town changes. On the
// block itself each building has a place that goes by its plot: the first dozen at one end and later ones at the other, whatever stands beside
// them. Only a good deal gives way: it has the whole front while it is alone, and what is left of it when it is not.
// More than twenty-four things would have to share the far ends, and move up for one another there.
import type { Block, Building } from '../describe'
import type { Bag } from '../kit/bag'
import type { Lot } from '../plans/plan'
import { BLOCKS } from '../weights'

/** Metres of street that a small and a big deal take. */
const SHARE = { small: 7.2, big: 9.6 }
/** What the far end always has, even beside a big one, for the second thing on a block. */
const FAR_END = 5
/** Metres kept along the back for a row of houses that looks the other way. */
const BACK_ROW = 3.7

/** A stretch of the front. */
export interface Stretch { x0: number; x1: number }
/** Where one building stands: how far back its ground goes, and the end of it that looks to the middle of the block, -1 left or 1 right. */
export interface Share extends Stretch { deep: number; lean: -1 | 1 }
export interface Shares {
  /** What each owned building has, in the order the block names them. */
  owned: Share[]
  /** What grows on a block that nothing has been built on. */
  open: Stretch | null
  /** Kept for neighbours from the start: a garden until they come, or for good where it is too narrow for a house. */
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
  /** From `from` to `to` metres along, counted from the end where the first building stands. */
  const stretch = (from: number, to: number): Stretch => (side > 0 ? { x0: -wide / 2 + from, x1: -wide / 2 + to } : { x0: wide / 2 - to, x1: wide / 2 - from })
  const back = deep > 9.4 ? BACK_ROW : 0
  if (!buildings.length) return { owned: [], open: stretch(0, SHARE.small), kept: stretch(SHARE.small, wide), side, deep, back }

  const isGood = ({ deal }: Building) => deal === 'good'
  const isFirst = ({ plot }: Building) => plot < BLOCKS
  const big = Math.min(SHARE.big, wide - FAR_END)
  const first = buildings.find(isFirst)
  const later = buildings.filter((building) => !isFirst(building))
  // where the first ends and the later ones begin
  let [end, begin] = [first ? (first.deal === 'big' ? big : SHARE.small) : 0, later.length ? big : wide]
  if (first && isGood(first)) end = later.some(isGood) ? wide / 2 : begin
  if (later.some(isGood)) begin = end
  const each = (wide - begin) / later.length
  const owned = buildings.map((building): Share => {
    const i = later.indexOf(building)
    const ground = i < 0 ? stretch(0, end) : stretch(begin + each * i, begin + each * (i + 1))
    return { ...ground, deep: isGood(building) ? deep : deep - back, lean: i < 0 ? side : side > 0 ? -1 : 1 }
  })
  return { owned, open: null, kept: begin - end > 0.01 ? stretch(end, begin) : null, side: first ? side : side > 0 ? -1 : 1, deep, back: buildings.some(isGood) ? 0 : back }
}

/** How far the middle of a front that bends lies behind its ends, at `x`. */
export const curve = (x: number, wide: number, bow: number) => bow * (1 - ((2 * x) / wide) ** 2)
/** Draws something with its middle at `x` along a front that may bend. */
export const onFront = (bag: Bag, x: number, { wide, bow }: Pick<Lot, 'wide' | 'bow'>, draw: () => void) => bag.at(x, 0, -curve(x, wide, bow), -Math.atan((8 * bow * x) / (wide * wide)), draw)
