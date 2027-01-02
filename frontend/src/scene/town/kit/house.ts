import type { Bag } from './bag'
import type { Dice } from './dice'
import { K, OPENING, PALE, STONE, ink, type Ink } from './inks'
import { balcony, opening, pot, sidesOf, slab, windowBox, type Side } from './openings'
import { roofOver } from './roofs'
import { shopFront, type Shop } from './shop'

export const FORMS = ['eaves', 'gable', 'step', 'bell', 'hoist', 'hip', 'mansard', 'flat'] as const
export type Form = (typeof FORMS)[number]

/** One house. It stands with its front along z = 0, facing +z, and its middle at x = 0. */
export interface House {
  wide: number
  deep: number
  floors: number
  /** From one floor to the next. */
  storey: number
  wall: Ink
  roof: Ink
  form: Form
  pitch: number
  /** Wall above the top floor's ceiling. */
  knee?: number
  trim: string
  door: string
  /** Which sides it shares with the house next door: left, right. */
  party: readonly [boolean, boolean]
  /** How far its walls go down below the street. */
  foot?: number
  shop?: Shop | null
  /** One of OPENING, for its ordinary windows. */
  windows?: number
  /** Metres of wall to a window. */
  every?: number
  shutters?: string | null
  /** The share of its windows with flowers. */
  boxes?: number
  hue?: string
  dormers?: number
  balcony?: boolean
  bays?: boolean
  /** Stone over each window, and a band at each floor. */
  heads?: boolean
  bands?: boolean
  base?: Ink | null
  porch?: boolean
  chimneys?: boolean
  /** Fewer of its lights are on. */
  dim?: boolean
  /** No door at the front, for part of something larger. */
  noDoor?: boolean
}

export const SHOP_HIGH = 3.3

/** Four numbers that tell the shader to set rows of windows in a wall: metres to each, storey, a number of its own, and how many floors of which sort. */
export const windowed = (every: number, storey: number, id: number, type: number, floors: number, dim = false) =>
  [every, storey, id, type + floors * 16 + (dim ? 128 : 0)] as const

/** Draws a house. Returns the heights of its eaves and of its top. */
export function house(bag: Bag, o: House, luck: Dice): { eaves: number; top: number } {
  const r = luck.apart()
  const { wide, deep, floors, storey, wall, trim, door, party, shop, foot = 1, windows = OPENING.sash, hue = '#d3435a', dim = false } = o
  const ground = shop ? SHOP_HIGH : storey
  const eaves = ground + (floors - 1) * storey + (o.knee ?? 0.35)
  const [x0, x1] = [-wide / 2, wide / 2]
  const sides = sidesOf(x0, x1, -deep, 0)
  const across = Math.max(1, Math.round((wide - 0.4) / (o.every ?? 2.1)))
  const id = Math.floor(r() * 60)

  bag.as('walls', () => {
    const face = (side: Side, count: number, skip: number, n: number) => {
      const up = skip ? ground + (skip - 1) * storey : 0
      const by = { ...wall, info: count && floors > skip ? windowed(side.long / count, storey, id + n * 0.25, windows, floors - skip, dim) : ([0, 0, id, 0] as const) }
      bag.quad(side.at(0, -foot), side.at(side.long, -foot), side.at(side.long, eaves), side.at(0, eaves), by, [[0, -foot - up], [side.long, -foot - up], [side.long, eaves - up], [0, eaves - up]])
    }
    face(sides.front, across, shop ? 1 : 0, 0)
    face(sides.back, Math.max(1, across - (across > 2 ? 1 : 0)), shop ? 1 : 0, 1)
    // a shared wall has windows from the third floor up, where it may stand clear of the house next door
    face(sides.left, Math.max(1, Math.round(deep / 3.6)), party[0] ? 2 : shop ? 1 : 0, 2)
    face(sides.right, Math.max(1, Math.round(deep / 3.6)), party[1] ? 2 : shop ? 1 : 0, 3)
    if (o.base) for (const [name, side] of Object.entries(sides)) if (!(name === 'left' && party[0]) && !(name === 'right' && party[1])) slab(bag, side, 0, side.long, -foot, 0.55, 0, 0.1, o.base)
  })
  let top = 0
  bag.as('roof', () => { top = roofOver(bag, o, eaves, sides, wall, r) })

  bag.as('fittings', () => {
    const [every, sill] = [wide / across, 0.95]
    const middle = (i: number) => (i + 0.5) * every
    const [w, h] = windowSize(every, storey)
    const doorAt = across > 1 ? (r.chance(0.5) ? 0 : across - 1) : 0
    const dress = (s: number, y: number) => {
      if (!bag.shows(0.5)) return
      slab(bag, sides.front, s - w / 2 - 0.12, s + w / 2 + 0.12, y - 0.13, y, 0, 0.17, PALE)
      if (o.heads) slab(bag, sides.front, s - w / 2 - 0.1, s + w / 2 + 0.1, y + h + 0.02, y + h + 0.24, 0, 0.1, PALE)
      if (o.shutters && every > w + 0.9) for (const k of [-1, 1]) slab(bag, sides.front, s + k * (w / 2 + 0.27) - 0.22, s + k * (w / 2 + 0.27) + 0.22, y - 0.05, y + h + 0.05, 0.02, 0.09, ink(K.boards, o.shutters, 0.16))
      if (r.chance(o.boxes ?? 0)) windowBox(bag, sides.front, s, y - 0.32, w + 0.3, hue)
    }
    if (shop) shopFront(bag, sides.front, wide, shop, door, trim, r)
    else {
      for (let i = 0; i < across; i++) {
        if (i !== doorAt || o.noDoor) {
          if (o.bays && every > 2.2) bay(bag, sides.front, middle(i), ground, trim, o.roof)
          else dress(middle(i), sill)
          continue
        }
        const s = across === 1 ? wide * 0.3 : middle(i)
        if (across === 1) dress(wide / 2, sill)
        opening(bag, sides.front, s, 0.02, Math.max(1.08, across === 1 ? 0 : w + 0.12), 2.6, OPENING.door, door, 0.07)
        slab(bag, sides.front, s - 0.75, s + 0.75, -0.6, 0.02, 0, 0.55, STONE)
        slab(bag, sides.front, s - 0.74, s + 0.74, 2.7, 2.86, 0, o.porch ? 0.9 : 0.28, PALE)
        bag.glow(sides.front.at(s, 0)[0], 0.9, 3.2, 0.42)
      }
    }
    for (let k = 1; k < floors; k++) {
      const y = ground + (k - 1) * storey
      if (o.balcony && k === 1) {
        if (bag.shows(1)) for (let i = 0; i < across; i++) opening(bag, sides.front, middle(i), y + 0.06, w + 0.15, 2.3, windows === OPENING.arched ? windows : OPENING.casement, trim, 0.06, undefined, dim)
        balcony(bag, sides.front, 0.45, wide - 0.45, y + 0.02, hue)
      } else for (let i = 0; i < across; i++) dress(middle(i), y + sill)
      if (o.bands) slab(bag, sides.front, 0, wide, y - 0.1, y + 0.08, 0, 0.09, PALE)
    }
    if (bag.shows(1)) opening(bag, sides.back, wide / 2 / Math.max(1, across - (across > 2 ? 1 : 0)), 0, 0.95, 2.1, OPENING.plainDoor, door)
  })
  bag.shade(x0 - 0.1, x1 + 0.1, -deep - 0.1, 0.1, eaves)
  if (o.form === 'eaves' || o.form === 'hip' || o.form === 'mansard') bag.shade(x0 + (o.form === 'hip' ? deep / 4 : 0), x1 - (o.form === 'hip' ? deep / 4 : 0), -deep * 0.72, -deep * 0.28, (eaves + top) / 2 + 0.2)
  else if (o.form !== 'flat') bag.shade(-wide * 0.22, wide * 0.22, -deep, -0.2, (eaves + top) / 2 + 0.2)
  if (r.chance(0.4) && !shop) pot(bag, (r.chance(0.5) ? -1 : 1) * (wide / 2 - 0.5), 0.55, hue)
  return { eaves, top }
}

/** The width and height of an ordinary window. The shader works them out the same way. */
export const windowSize = (every: number, storey: number) => [Math.min(1.02, every * 0.52), Math.min(1.62, storey - 1.2)] as const

/** A window that stands out from the ground floor, with a little roof of its own. */
function bay(bag: Bag, side: Side, s: number, ground: number, trim: string, roof: Ink) {
  const [w, out, top] = [1.05, 0.75, ground - 0.35]
  const points = [[-w, 0], [-w * 0.6, out], [w * 0.6, out], [w, 0]]
  const wall = ink(K.plaster, '#e6dcd8')
  for (let i = 0; i < 3; i++) {
    const [[a, ao], [c, co]] = [points[i], points[i + 1]]
    bag.quad(side.at(s + a, -0.5, ao), side.at(s + c, -0.5, co), side.at(s + c, top, co), side.at(s + a, top, ao), wall)
    const long = Math.hypot(c - a, co - ao)
    const [n, m] = [(co - ao) / long, -(c - a) / long]
    const at = (t: number, y: number) => side.at(s + a + (c - a) * t - n * 0.05, y, ao + (co - ao) * t - m * 0.05)
    bag.quad(at(0.1, 0.8), at(0.9, 0.8), at(0.9, 2.35), at(0.1, 2.35), ink(K.window, trim, long * 0.8, 1.55, (s * 7 + i) % 60, OPENING.sash), [[0, 0], [1, 0], [1, 1], [0, 1]])
  }
  const cap = (u: number, y: number, o: number) => side.at(s + u, y, o)
  bag.quad(cap(-w - 0.1, top, 0), cap(-w * 0.6 - 0.08, top, out + 0.12), cap(-w * 0.55, top + 0.5, 0.1), cap(-w * 0.55, top + 0.5, 0), roof)
  bag.quad(cap(-w * 0.6 - 0.08, top, out + 0.12), cap(w * 0.6 + 0.08, top, out + 0.12), cap(w * 0.55, top + 0.5, 0.1), cap(-w * 0.55, top + 0.5, 0.1), roof)
  bag.quad(cap(w * 0.6 + 0.08, top, out + 0.12), cap(w + 0.1, top, 0), cap(w * 0.55, top + 0.5, 0), cap(w * 0.55, top + 0.5, 0.1), roof)
}
