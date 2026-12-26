import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { surface } from '../../kit/shapes/surface'
import type { Sheet } from '../../kit/shapes/surface'
import { DECK, MAST_X } from './hull'

const canvas = finish('#e6dbe2', 0.8, { glow: 0.06 })
const seam = finish('#b9a7bd', 0.85)
const draughtStripe = finish('#9c5a56', 0.8)
const spar = finish('#c9b9ae', 0.35, { metalness: 0.25 })
const wire = finish('#8f7f98', 0.4, { metalness: 0.5 })

export const MASTHEAD = 24.6
const BOOM = 2.1
const FOOT = 7.4
const HOUNDS = 19.2 // the class rule holds the headsail to three quarters of the rig
const TACK = new Vector3(18.7, 1.35, 0)
/** Everything is set to leeward, which is -z. */
const LEE = -1

/** A sail as a sheet: u from luff to leech, v from foot to head. */
function sail(luffFoot: Vector3, head: Vector3, foot: number, headboard: number, trim: readonly [low: number, high: number], roach: number, rise: number): Sheet {
  return (u, v) => {
    const chord = foot * (1 - v) + headboard * v + roach * Math.sin(Math.PI * v ** 0.85)
    const angle = trim[0] + (trim[1] - trim[0]) * v
    const belly = chord * 0.11 * Math.sin(Math.PI * u ** 0.75)
    const point = luffFoot.clone().lerp(head, v)
    point.x -= Math.cos(angle) * chord * u
    point.z += LEE * (Math.sin(angle) * chord * u + belly)
    point.y += rise * u * (1 - v)
    return point
  }
}

const mainsail = sail(new Vector3(MAST_X - 0.15, BOOM + 0.1, 0), new Vector3(MAST_X - 0.35, MASTHEAD - 0.2, 0), FOOT, 0.3, [0.08, 0.26], 0.55, 0)
const genoa = sail(TACK, new Vector3(MAST_X + 0.25, HOUNDS, 0), 10, 0.1, [0.17, 0.3], -0.35, 0.55)

/** A narrow band of cloth lying on both faces of a sail, between two points on it. */
function band(s: Sculptor, sheet: Sheet, from: readonly [number, number], to: readonly [number, number], width: number, steps: number, cloth = seam, faces = [-1, 1]): void {
  const steep = Math.abs(to[1] - from[1]) * MASTHEAD > Math.abs(to[0] - from[0]) * FOOT
  for (const side of faces) {
    surface(s, steps, 1, (t, w) => {
      const off = (w - 0.5) * width
      const point = sheet(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t)
      return point.add(new Vector3(steep ? off : 0, steep ? 0 : off, side * 0.045))
    }, cloth)
  }
}

/** The figure twelve over a bar that the class wears near the head of the mainsail. */
function classMark(s: Sculptor): void {
  for (const face of [-1, 1]) {
    // the figures read the right way round from either side, so they run towards the luff on one of them
    const across = (u: number) => (face < 0 ? u : 1 - u) * 0.44 + 0.3
    const stroke = (a: readonly [number, number], b: readonly [number, number]) =>
      band(s, mainsail, [across(a[0]), a[1]], [across(b[0]), b[1]], 0.17, 1, draughtStripe, [face])
    stroke([0.14, 0.756], [0.14, 0.8])
    stroke([0.36, 0.8], [0.86, 0.8])
    stroke([0.86, 0.8], [0.86, 0.78])
    stroke([0.86, 0.78], [0.36, 0.757])
    stroke([0.36, 0.756], [0.86, 0.756])
    stroke([0, 0.745], [1, 0.745])
  }
}

export function sails(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const lit = (_u: number, v: number) => 0.05 + 0.3 * (1 - v) ** 4
  surface(s, high ? 12 : 6, high ? 22 : 10, mainsail, canvas, { glow: lit })
  surface(s, high ? 12 : 6, high ? 18 : 9, genoa, canvas, { glow: lit })
  const steps = high ? 10 : 6
  for (const v of [0.22, 0.45, 0.68]) band(s, mainsail, [0, v], [1, v], 0.12, steps, draughtStripe)
  for (const v of [0.3, 0.6]) band(s, genoa, [0, v], [1, v], 0.12, steps, draughtStripe)
  if (!high) return
  classMark(s)
  for (const v of [0.11, 0.34, 0.565, 0.72, 0.86]) band(s, mainsail, [0, v], [1, v], 0.05, steps)
  for (const v of [0.15, 0.45, 0.75]) band(s, genoa, [0, v], [1, v], 0.05, steps)
  for (const v of [0.16, 0.36, 0.58, 0.8]) band(s, mainsail, [0.66, v], [1, v], 0.13, 3)
}

export function spars(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const sides = high ? 8 : 5
  const mast = (y: number) => new Vector3(MAST_X - 0.35 * (y / MASTHEAD) ** 2, y, 0)
  limb(s, mast(DECK - 0.2), mast(12), 0.17, 0.15, sides, spar)
  limb(s, mast(12), mast(MASTHEAD), 0.15, 0.08, sides, spar)
  const clew = mainsail(1, 0).add(new Vector3(-0.2, -0.12, 0))
  limb(s, new Vector3(MAST_X - 0.1, BOOM, 0), clew, 0.14, 0.12, sides, spar)

  // spreaders hold the shrouds away from the mast
  const levels = [[7.2, 1.35], [13, 1.15], [18.6, 0.85]] as const
  const line = (from: Vector3, to: Vector3, r = 0.03) => limb(s, from, to, r, r, 3, wire)
  for (const side of [-1, 1]) {
    let last = new Vector3(MAST_X - 0.2, DECK, side * 1.6)
    for (const [y, reach] of levels) {
      const tip = mast(y).add(new Vector3(-0.25, 0.08, side * reach))
      limb(s, mast(y), tip, 0.07, 0.04, 4, spar)
      line(last, tip)
      last = tip
    }
    line(last, mast(MASTHEAD - 0.6))
    line(new Vector3(1.4, DECK, side * 0.9), mast(HOUNDS), 0.025) // running backstay
  }
  line(TACK, mast(HOUNDS), 0.04)
  line(new Vector3(0.3, DECK, 0), mast(MASTHEAD))
  line(new Vector3(4.2, DECK, 0), clew, 0.05) // mainsheet
  line(new Vector3(6.4, DECK, -1.35), genoa(1, 0), 0.04)
  limb(s, mast(MASTHEAD), mast(MASTHEAD).add(new Vector3(0, 0.22, 0)), 0.16, 0.1, 6, P.bulb)
}
