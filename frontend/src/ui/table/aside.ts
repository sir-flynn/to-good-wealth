// Where the small card stands that is not the card of a move: somebody else's turn, or what there is to read before a roll. It goes by places.ts.
import type { Insets } from '../../scene/camera/framing'
import type { Box, PlaceName, Places } from './places'

export interface AsideNeeds {
  /** It stands over the dice rather than in their place. */
  dice: boolean
  /** There is more to read or to settle than usual. */
  crowded: boolean
  /** How high the headlines are. */
  news: number
}

const [WIDE, WIDER] = [304, 400]
const ROOF = 10
const GAP = 12
const SEATS = 88 // as high as the place card of whoever has the turn
/** The least of an upright phone's board that stays clear beside it. */
const BOARD = 60
const THINGS = ['dream', 'book', 'keys', 'passport', 'shares', 'plate'] as const satisfies readonly PlaceName[]

/** The room there is for it, or nothing while a card is out or the dice have gone. */
export function asidePlace({ form, at }: Places, width: number, height: number, { dice, crowded, news }: AsideNeeds): Box | null {
  const die = at.dice
  if (!die) return null
  if (form === 'laptop') {
    const right = die[2]
    const left = right - (crowded ? WIDER : WIDE)
    const under = THINGS.flatMap((name) => { const box = at[name]; return box && box[2] > left - GAP && box[0] < right ? [box[1]] : [] })
    const foot = Math.min(height - 26, ...under, ...(dice ? [die[1]] : [])) - GAP
    return [left, SEATS + ROOF + (news && news + GAP), right, foot]
  }
  if (form === 'side') {
    const [left, right] = [324, width - 12]
    const top = 64 + news
    if (!dice) return [Math.max(left, right - WIDE), top, right, height - 10]
    return die[0] - GAP - left >= 240 ? [left, top, die[0] - GAP, height - 10] : [left, top, right, die[1] - GAP / 2]
  }
  const foot = at.bay![3]
  return [die[0], 56 + news + BOARD + GAP, die[2], foot]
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
  if (!at.bay) return null
  return { left: at.bay[2] - (width - 32 > 560 ? 560 : width - 32), right: width - at.bay[2], bottom: height - at.bay[3] + (card ? high + 8 : 0) }
}
