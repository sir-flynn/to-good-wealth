import type { Layout } from '../../ui/useLayout'
import type { Insets } from '../camera/framing'

/** What else lies over the bay, in pixels: news that sticks out above the things of a phone, the strip under the place cards of one on its side, and the line of buttons at the foot of the board, which an upright phone has at the top. */
const [SLIP, STRIP, BUTTONS] = [32, 116, 56]

/** What the table leaves clear for the names. Nothing on a phone on its side with a card out, where the buttons need all that is left beside it. */
export function clearForNames({ top, right, bottom, left }: Insets, layout: Layout, door: boolean): Insets | null {
  if (layout === 'laptop') return { top, right, bottom: bottom + BUTTONS, left }
  if (layout === 'landscape') return right > 0 ? null : { top: Math.max(top, STRIP), right, bottom: bottom + (door ? BUTTONS : SLIP), left }
  return { top: top + (door ? BUTTONS : 0), right, bottom: bottom + SLIP, left }
}

/** The middle of the upper edge of a name, in pixels, and how large it is. */
export interface Name { x: number; y: number; wide: number; high: number }

const AIR = 4
const EDGE = 8
/** How far a name may go from where it belongs to make room for another, nearest first. */
const SHIFTS = [0, 12, -12, 24, -24, 40]

/** Where each name of the bay stands, the first ones first. What is out of view at a side is named at that edge. One that would lie on another, or under the table, is left out: what it names can still be pressed. */
export function placeNames(names: Name[], width: number, height: number, { top, right, bottom, left }: Insets): ({ x: number; y: number } | null)[] {
  const taken: { x: number; y: number; wide: number; high: number }[] = []
  return names.map(({ x, y, wide, high }) => {
    const half = wide / 2
    const [from, to] = [left + EDGE + half, width - right - EDGE - half]
    if (from > to) return null
    const middle = Math.min(to, Math.max(from, x))
    for (const shift of SHIFTS) {
      const at = Math.min(y, height - bottom - AIR - high) + shift // the nearest dream may stand with its foot at the edge of the table
      if (at < top + AIR || at + high > height - bottom - AIR) continue
      if (taken.some((other) => Math.abs(other.x - middle) < (other.wide + wide) / 2 + AIR && at < other.y + other.high + AIR && other.y < at + high + AIR)) continue
      taken.push({ x: middle, y: at, wide, high })
      return { x: middle, y: at }
    }
    return null
  })
}

/** Whose dream it is, as its label says it. One may be the dream of more than one of them, and is this player's all the same. */
export function whoseIs(dreamId: string, players: { id: string; name: string; dreamId: string }[], myId: string | null): { more: string | null; mine: boolean } {
  const whose = players.filter((player) => player.dreamId === dreamId)
  return { more: whose.map(({ id, name }) => (id === myId ? 'Yours' : name)).join(', ') || null, mine: whose.some(({ id }) => id === myId) }
}
