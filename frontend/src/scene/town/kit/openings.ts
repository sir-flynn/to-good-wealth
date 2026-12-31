import type { Bag, Point } from './bag'
import type { Dice } from './dice'
import { BLOOMS, IRON, K, PALE, POT, ink, plain, type Ink } from './inks'

/** One face of a building: `s` runs from left to right as seen from outside, and `out` away from the wall. */
export interface Side { long: number; at(s: number, y: number, out?: number): Point }

export const sidesOf = (x0: number, x1: number, z0: number, z1: number): Record<'front' | 'back' | 'left' | 'right', Side> => ({
  front: { long: x1 - x0, at: (s, y, out = 0) => [x0 + s, y, z1 + out] },
  back: { long: x1 - x0, at: (s, y, out = 0) => [x1 - s, y, z0 - out] },
  left: { long: z1 - z0, at: (s, y, out = 0) => [x0 - out, y, z0 + s] },
  right: { long: z1 - z0, at: (s, y, out = 0) => [x1 + out, y, z1 - s] },
})

const WHOLE = [[0, 0], [1, 0], [1, 1], [0, 1]] as const

/** A window, door or shop front set on a wall. `type` is one of OPENING; `dim` leaves it dark more often. */
export function opening(bag: Bag, side: Side, s: number, y: number, wide: number, high: number, type: number, frame: string, out = 0.06, id = Math.abs(s * 3.7 + y * 1.3) % 60, dim = false) {
  if (!bag.shows(Math.min(wide, high) * 1.1)) return
  const h = wide / 2
  bag.quad(side.at(s - h, y, out), side.at(s + h, y, out), side.at(s + h, y + high, out), side.at(s - h, y + high, out), ink(K.window, frame, wide, high, id, type + (dim ? 128 : 0)), WHOLE)
}

/** A flat piece standing out from a wall, such as a sill, a cornice or a shutter. */
export function slab(bag: Bag, side: Side, s0: number, s1: number, y0: number, y1: number, in_: number, out: number, by: Ink) {
  const size = Math.max(out - in_, Math.min(y1 - y0, s1 - s0))
  if (!bag.shows(size * 1.4)) return
  const at = side.at
  bag.quad(at(s0, y0, out), at(s1, y0, out), at(s1, y1, out), at(s0, y1, out), by, null, y0)
  bag.quad(at(s0, y1, out), at(s1, y1, out), at(s1, y1, in_), at(s0, y1, in_), by)
  if (!bag.shows(size * 0.7)) return
  bag.quad(at(s0, y0, in_), at(s1, y0, in_), at(s1, y0, out), at(s0, y0, out), by)
  bag.quad(at(s0, y0, in_), at(s0, y0, out), at(s0, y1, out), at(s0, y1, in_), by)
  bag.quad(at(s1, y0, out), at(s1, y0, in_), at(s1, y1, in_), at(s1, y1, out), by)
}

/** A box of flowers under a window. */
export function windowBox(bag: Bag, side: Side, s: number, y: number, wide: number, hue: string) {
  if (!bag.shows(0.36)) return
  const h = wide / 2
  const f = ink(K.flowers, hue, (s * 1.7 + y) % 9)
  bag.as('things', () => {
    slab(bag, side, s - h, s + h, y - 0.02, y + 0.22, 0.05, 0.36, plain('#5a4152'))
    bag.quad(side.at(s - h - 0.05, y + 0.1, 0.46), side.at(s + h + 0.05, y + 0.1, 0.46), side.at(s + h, y + 0.5, 0.3), side.at(s - h, y + 0.5, 0.3), f)
    bag.quad(side.at(s - h, y + 0.5, 0.3), side.at(s + h, y + 0.5, 0.3), side.at(s + h, y + 0.42, 0.04), side.at(s - h, y + 0.42, 0.04), f)
  })
}

/** Flowers in a pot, standing on the ground. */
export function pot(bag: Bag, x: number, z: number, hue: string, big = 1, y = 0) {
  if (!bag.shows(0.8 * big)) return
  bag.as('things', () => {
    bag.lathe(x, z, [[0.2 * big, y], [0.3 * big, y + 0.45 * big], [0.24 * big, y + 0.45 * big]], POT, 7)
    bag.blob([x, y + 0.72 * big, z], [0.42 * big, 0.36 * big, 0.42 * big], ink(K.leaf, '#5f7440'), undefined, 0, 1)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26
      bag.blob([x + Math.sin(a) * 0.3 * big, y + (0.86 + (i % 2) * 0.12) * big, z + Math.cos(a) * 0.3 * big], [0.13 * big, 0.12 * big, 0.13 * big], plain(hue), undefined, 0, 0)
    }
  })
}

export function railing(bag: Bag, side: Side, s0: number, s1: number, y: number, out: number, by: Ink = IRON) {
  slab(bag, side, s0, s1, y + 0.9, y + 0.98, out - 0.07, out, by)
  if (!bag.shows(0.3)) return
  for (let s = s0; s <= s1 + 0.01; s += 0.3) bag.quad(side.at(s - 0.02, y, out - 0.03), side.at(s + 0.02, y, out - 0.03), side.at(s + 0.02, y + 0.92, out - 0.03), side.at(s - 0.02, y + 0.92, out - 0.03), by)
}

export function balcony(bag: Bag, side: Side, s0: number, s1: number, y: number, hue: string) {
  slab(bag, side, s0, s1, y - 0.14, y, 0, 0.95, PALE)
  railing(bag, side, s0, s1, y, 0.95)
  const out: Side = { long: side.long, at: (s, v, o = 0) => side.at(s, v, o + 0.9) }
  for (const share of [0.27, 0.73]) windowBox(bag, out, s0 + (s1 - s0) * share, y + 0.55, Math.min(1.1, (s1 - s0) * 0.36), hue)
}

export const someBloom = (r: Dice) => r.pick(BLOOMS)
