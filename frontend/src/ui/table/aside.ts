// Where the small card stands that is not the card of a move: somebody else's turn, or what there is to read before a roll. It goes by places.ts.
import type { Insets } from '../../scene/camera/framing'
import { type Box, type PlaceName, type Places, SEAT_HIGH } from './places'

export interface AsideNeeds {
  /** It stands over the dice rather than in their place. */
  dice: boolean
  /** There is more to read or to settle than usual. */
  crowded: boolean
  /** How high the headlines are. */
  news: number
  /** Something is asked of the whole table above it, for which an upright phone gives up its board. */
  asked?: boolean
  /** The picture has a slip that rises above it. */
  slip?: boolean
}

const [WIDE, WIDER] = [304, 400]
const ROOF = 10
const GAP = 12
/** The least of an upright phone's board that stays clear beside it. */
const BOARD = 60
const LOW = { under: 600, board: 44 } // no more than the button that puts the card away, or there is no room for the card
const THINGS = ['dream', 'book', 'keys', 'passport', 'shares', 'plate'] as const satisfies readonly PlaceName[]

/** On a phone on its side there is not always room beside the dice. Then the card stands over them, and they lie flat. */
export const liesFlat = (width: number) => width - 542 < 240
const FLAT = 66

/** The room there is for it, or nothing while a card is out or the dice have gone. */
export function asidePlace({ form, at }: Places, width: number, height: number, { dice, crowded, news, asked, slip }: AsideNeeds): Box | null {
  const die = at.dice
  if (!die) return null
  if (form === 'laptop') {
    const right = die[2]
    const left = right - (crowded ? WIDER : WIDE)
    const under = THINGS.flatMap((name) => { const box = at[name]; return box && box[2] > left - GAP && box[0] < right ? [box[1]] : [] })
    const foot = Math.min(height - 26, ...under, ...(dice ? [die[1]] : [])) - GAP
    return [left, SEAT_HIGH + ROOF + (news && news + GAP), right, foot]
  }
  if (form === 'side') {
    const [left, right] = [324, width - 12]
    const top = 64 + news
    if (!dice) return [Math.max(left, right - WIDE), top, right, height - 10]
    return liesFlat(width) ? [left, top, right, height - 10 - FLAT - GAP] : [left, top, die[0] - GAP, height - 10]
  }
  const foot = Math.min(at.bay![3], at.dream![1] - (slip ? 32 : 0))
  const top = 56 + news + (asked ? 0 : height < LOW.under ? LOW.board : BOARD) + GAP
  const meets = die[2] > at.ways![0] && top < at.ways![3] + 8
  if (meets && height < LOW.under) return [die[0], top, at.ways![0] - 4, foot] // beside the ways to look, and under them where there is more room
  return [die[0], meets ? at.ways![3] + 8 : top, die[2], foot]
}

/** Every edge that is covered, with the small card out. `high` is how much of its room it takes. */
export function clearBeside({ form, clear }: Places, width: number, height: number, aside: Box | null, high: number, news: number): Insets {
  const top = clear.top + (form === 'laptop' ? 0 : news)
  if (!aside || !high) return { ...clear, top }
  if (form === 'upright') return { ...clear, top, bottom: height - aside[3] + high + 8 }
  return { ...clear, top, right: width - aside[0] + (form === 'laptop' ? 20 : 14) }
}

/** Where the line of small buttons stands at the foot of the board: from the left, to the right, and at which height. */
export function footPlace({ form, at, clear }: Places, width: number, height: number, aside: Box | null, high: number, news: number): { left: number; right: number; bottom?: number; top?: number } | null {
  if (at.strip) return null
  const card = at.card ?? (high ? aside : null)
  if (form === 'laptop') {
    const margin = width < 1024 ? 16 : 32
    return { left: margin, right: card ? width - card[0] + 40 : margin, bottom: clear.bottom + 8 }
  }
  if (form === 'side') return card ? { left: 12, right: width - card[0] + 24, top: 60 + news } : { left: 320, right: 12, bottom: height - at.bay![3] }
  const top = at.bay && (card ? aside![3] - high - 8 : at.bay[3]) - 44
  if (!at.bay || top! < clear.top + news) return null // the card has all of the board
  const right = top! < at.ways![3] ? Math.max(width - at.bay[2], width - at.ways![0] + 4) : width - at.bay[2] // beside the ways to look
  return { left: at.bay[2] - (width - 32 > 560 ? 560 : width - 32), right, bottom: height - at.bay[3] + (card ? high + 8 : 0) }
}
