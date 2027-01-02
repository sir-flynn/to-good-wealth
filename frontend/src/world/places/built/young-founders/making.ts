import { flat, rect } from '../curves'
import type { Made } from '../kind'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import { shade } from '../../plain/paint'
import { far } from './far'
import { halls } from './halls'
import { DEANSGATE, GARDEN, LIMES, STREET, TURN, UPPER } from './measures'
import { school } from './school'
import { street } from './street'
import { town } from './town'
import { yard } from './yard'

/** All that is ours to draw: from the west end of the street to beyond Deansgate, and from the flats to the warehouses. */
const OURS = rect(-178, -134, 218, 156)
/** Metres inside an oblong, less than nothing outside. */
const within = (u: number, v: number, u0: number, v0: number, u1: number, v1: number) => Math.min(u - u0, u1 - u, v - v0, v1 - v)

/** Lawns, courts and yards between the blocks. The streets near by are built, and lie on top of this. */
function paint(pen: Pen) {
  const fill = (colour: string, u0: number, v0: number, u1: number, v1: number) => {
    pen.fillStyle = colour
    pen.fillRect(u0, v0, u1 - u0, v1 - v0)
  }
  fill('#7d776c', -178, -150, 218, 178)
  for (let v = -118; v < -50; v += 28) fill('#56652f', -124, v + 20, 52, v + 31) // the courts of the flats
  fill('#8c8577', -130, -66, 56, -62)
  for (const v of [-145, 69, 126]) fill('#4a494b', -178, v, 218, v + 7)
  for (const u of [-135, 133]) fill('#4a494b', u, -150, u + 7, 178)
  fill('#4a494b', DEANSGATE[0], -150, DEANSGATE[1], 178)
  const { u0, v0, u1, v1 } = GARDEN
  fill('#5c7336', u0, v0, u1, v1)
  for (let u = u0, i = 0; u < u1; u += 2.1, i++) if (i % 2) fill('rgba(160,180,90,.08)', u, v0, Math.min(u1, u + 2.1), v1)
  fill('#a89d88', -42.5, v0, -38.5, v1)
  fill('#a89d88', u0, 54, u1, 57)
  fill('#43372a', u0 + 1, v0 + 1, -43, v0 + 3.2)
  fill('#43372a', -37.5, v0 + 1, u1 - 1, v0 + 3.2)
  for (const [u, v] of LIMES) shade(pen, u, v, 5, 0.4)
}

/** The young founders school between its two market halls, on a Friday after lessons, when a shower has just gone over. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(OURS) }, { at: [155, 38], within: 34 }],
  /** The town is all but flat here. What is built lies at nought, with the ground let down under its streets. */
  ground(u, v, y) {
    const level = y * (1 - smooth(-30, 6, within(u, v, -140, -110, 150, 120)))
    const streets = Math.max(within(u, v, STREET.west + 2, UPPER.v0 - 22, STREET.east + 14, STREET.fronts + 5), within(u, v, DEANSGATE[0] - 4, -130, DEANSGATE[1] + 4, 154))
    return level + 0.1 - 0.5 * smooth(0, 4, streets)
  },
  look: {
    town: { walls: ['#9a5a46', '#8a4f40', '#b09a78', '#a89a84', '#7f6a5c', '#8f8c88', '#a8705a'], roofs: ['#55575e', '#5f5a58', '#4d5058'], pitched: 0.4, chimneys: true, spires: true, lamps: true, storey: 3.4, trim: '#cfc6b2', shops: 0.3, flat: '#77757a', attics: true },
    land: { base: ['#77736a', 0.6], road: '#4a494b', pavement: '#918b80', kinds: { park: ['#5c7336', 0.85], paved: ['#8f897d', 0.9], parking: ['#6a6765', 0.9] } },
    trees: [{ kind: 'broad', share: 0.7 }, { kind: 'birch', share: 0.3 }],
  },
  near: { x: -150, z: -150, span: 300 },
  build(work) {
    school(work)
    halls(work)
    yard(work)
    street(work)
    town(work)
    far(work)
  },
  paint,
}
