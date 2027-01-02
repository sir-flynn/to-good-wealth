import { useMemo, useSyncExternalStore } from 'react'
import type { Ring } from '../net/protocol'
import { type Insets, NO_INSETS } from '../scene/camera/framing'
import { placesFor, tableForm } from '../ui/table/places'
import type { Size } from '../ui/table/usePlaces'

/** The window, and what is left of it inside the safe edges of a phone. */
export interface Framed extends Size { inner: Size; safe: Insets }

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const onResize = (tell: () => void) => { addEventListener('resize', tell); return () => removeEventListener('resize', tell) }

/** As words, so that the same window is the same thing. */
function windowNow(): string {
  const style = getComputedStyle(document.documentElement)
  return [innerWidth, innerHeight, ...SIDES.map((side) => parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0)].join(' ')
}

export function frameOf(width: number, height: number, [top = 0, right = 0, bottom = 0, left = 0]: number[] = []): Framed {
  return { width, height, inner: { width: width - left - right, height: height - top - bottom }, safe: { ...NO_INSETS, top, right, bottom, left } }
}

export function useFrame(): Framed {
  const now = useSyncExternalStore(onResize, windowNow)
  return useMemo(() => {
    const [width, height, ...safe] = now.split(' ').map(Number)
    return frameOf(width, height, safe)
  }, [now])
}

/** An upright phone with the bars of its browser, where every line has to be worth its room. */
export const isLow = ({ width, height }: Size) => tableForm(width, height) === 'upright' && height < 700

const HEAD = 84
const LOW_HEAD = 60
const SEATS = 56 // what the table of an upright phone keeps free above the board, for the place cards of a game
const WORDS = { laptop: 170, side: 76 }

/** On an upright phone the words take more than the place cards of a game, so the table begins that much lower. Never so low that it would lie as on a phone on its side. */
export const headOf = (inner: Size) => (tableForm(inner.width, inner.height) === 'upright' ? Math.min(isLow(inner) ? LOW_HEAD : HEAD, inner.height - inner.width) : 0)

const PICTURE = 96
const LEAST_CARD = 300
const USUAL_CARD = 470
const ROUND = 14 + 44 + 10 + 8 // what stands above and below the card of an upright phone when it is tight: one line of things, and the gaps

/** The most that a card of an upright phone may take, so that the piece behind it is always in the picture. Its words are scrolled to before that. Only a story, whose words are the point, may have more. */
export const cardRoom = (inner: Size, story = false) => Math.min(story ? Infinity : USUAL_CARD, Math.max(LEAST_CARD, inner.height - headOf(inner) - SEATS - ROUND - (story ? 60 : PICTURE)))

/** What lies on the table: the things, and a card that is or will be dealt. */
export interface Lies { ring: Ring; dealt: boolean }

/**
 * What stands in front of the reel's picture. For a card it is the same whatever its height, so that a tall one coming after a short one finds the
 * piece and its space already out of its way.
 */
export function reelInsets({ inner, safe }: Framed, lies: Lies | null): Insets {
  const form = tableForm(inner.width, inner.height)
  const head = headOf(inner)
  const high = cardRoom(inner)
  const places = lies && placesFor(inner.width, inner.height - head, { ...lies, seats: 0, need: high, least: high })
  const clear = places && (lies.dealt && isLow(inner) ? { right: 0, bottom: inner.height - head - places.edge } : places.clear) // where there is little to see, as far as the edge of the table and not only to the top of the things
  return { ...NO_INSETS, top: safe.top + (form === 'upright' ? head + SEATS + 2 : WORDS[form]), left: safe.left, right: safe.right + (clear?.right ?? 0), bottom: safe.bottom + (clear?.bottom ?? 24) }
}

/** The same once the reel is over and its last card is out. */
export function endingInsets({ inner, safe }: Framed): Insets {
  const upright = tableForm(inner.width, inner.height) === 'upright'
  const { at: { card } } = placesFor(inner.width, inner.height, { dealt: true, story: true })
  return { ...NO_INSETS, top: safe.top + 60, left: safe.left, right: safe.right + (upright ? 0 : inner.width - card![0]), bottom: safe.bottom + (upright ? 330 : 24) }
}
