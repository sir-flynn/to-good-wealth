import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { avenue, AVENUE, avenueRing, paintAvenue } from './avenue'
import { south } from './far'
import { neighbours, OFFICES } from './neighbours'
import { cloth } from './flag'
import { garden, paintGarden } from './garden'
import { house } from './house'
import { DRIVE, EAST, GRASS, NORTH, NORTH_FOUNTAIN, ROOF, SOUTH, SOUTH_FENCE, SOUTH_FOUNTAIN, WEST } from './measures'
import { wings } from './wings'

/** The grass rises evenly from the fountain to the house. The true one sags between them, and would lay the drive bare across the view. */
const lawn = (v: number) => GRASS - 0.5 - 6.9 * smooth(24, 152, v)
/** Far down the river the survey is a point every few hundred metres, and every bank between two of them a hill. They are low and flat there. */
const river = (y: number) => (y < -17.6 ? -19.8 : Math.min(y, -17.2))

/** The White House from its South Lawn: the house, its wings, its gardens, and the Monument far off. */
export const made: Made = {
  // the grounds from the street in the north to the fence in the south are ours; what is left of the map begins outside
  clears: [{ ring: flat([[-118, -98], [118, -98], ...SOUTH_FENCE.toReversed()]) }, { ring: flat(avenueRing) },
    // the guards' small houses in the streets on either side, whose roofs would stand before a camera that is turned
    { ring: flat(rect(-144, -150, 150, 132)), of: ['houses'] },
    { at: [117, 909], within: 46, of: ['houses', 'trees'] }, { at: [4, 1813], within: 60, of: ['houses', 'trees', 'streets'] },
    ...Object.values(OFFICES).map(([u0, v0, u1, v1]) => ({ ring: flat(rect(u0 - 4, v0 - 4, u1 + 4, v1 + 4)) }))],
  finer: { step: 3, reach: 63 },
  /** The house stands on a slope: its north door is a storey higher than its south door. */
  ground(u, v, given, was) {
    if (v > 1000) return v > 5000 || Math.abs(u) > 4000 ? given : river(given)
    let y = given + (lawn(v) - given) * smooth(96, 56, Math.abs(u)) * smooth(24, 50, v) * smooth(232, 196, v)
    for (const [[a, b], r] of [[SOUTH_FOUNTAIN, 21], [NORTH_FOUNTAIN, 12]] as const) y = was(a, b) + (y - was(a, b)) * smooth(r, r + 16, Math.hypot(u - a, v - b)) // the pools lie level
    { // the avenue lies level from side to side
      const { near, far, end } = AVENUE
      const share = smooth(end - 9, end, v) * smooth(-86, -96, v) * smooth(190, 170, Math.abs(u))
      y += (was(u, (near + far) / 2) - y) * share
    }
    const apart = Math.hypot(Math.max(WEST - u, 0, u - EAST), Math.max(NORTH - 13 - v, 0, v - SOUTH - 12))
    const level = GRASS + (DRIVE - GRASS) * (1 - smooth(NORTH, NORTH + 11, v))
    const low = v > -6 && Math.abs(u) < 118 && v < 40 ? Math.min(y, GRASS - 0.1) : y // the gardens beside the house lie as low as its lawn
    return level + (low - level) * smooth(3, 24, apart)
  },
  look: {
    land: { base: ['#6d7a42', 0.55], road: '#57565a', pavement: '#b9b3a6', kinds: { park: ['#64803c', 0.85], paved: ['#b3aa9a', 0.9], parking: ['#6c6a6a', 0.9] } },
    trees: [{ kind: 'broad', share: 0.78 }, { kind: 'magnolia', share: 0.08, high: [0, 14] }, { kind: 'broad', share: 0.09, tint: [1.5, 0.92, 0.5] }, { kind: 'fir', share: 0.05 }],
  },
  near: { x: -172, z: -138, span: 344 },
  build(work) {
    house(work)
    wings(work)
    garden(work)
    avenue(work)
    neighbours(work)
    south(work)
    const { to } = work
    to.crowd(to.shape('stars and stripes', cloth), [{ at: [0, ROOF + 10.4, -4], turn: 0.35 }], { name: 'own flag', frame: 'building', finish: 'starsAndStripes', casts: true })
  },
  paint(pen) {
    paintGarden(pen)
    paintAvenue(pen)
  },
}
