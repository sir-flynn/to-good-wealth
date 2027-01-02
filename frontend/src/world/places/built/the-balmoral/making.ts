import { flat, rect } from '../curves'
import type { Spot } from '../../kit/building/Faces'
import type { Made } from '../kind'
import { bridge, station } from './bridge'
import { far } from './far'
import { hotel } from './hotel'
import { market, steps } from './market'
import { smooth } from '../../kit/noise'
import { BRIDGE, CALTON, CASTLE, GILES, MARKET, MONUMENT, POST, REGISTER, SHED, SPIRAL, SPIRE, STATION, STREET, TURN, UNDER, WATERLOO } from './measures'
import { neighbours } from './neighbours'
import { fromStreet } from './rise'
import { street } from './street'
import { tower } from './tower'
import { traffic } from './traffic'

/** How far a spot lies outside a box. */
const beyond = (u: number, v: number, [u0, v0, u1, v1]: readonly [number, number, number, number]) => Math.hypot(Math.max(u0 - u, 0, u - u1), Math.max(v0 - v, 0, v - v1))

export const made: Made = {
  turn: TURN,
  clears: [
    { ring: flat(rect(STREET.from, STREET.north - 46, 150, SHED.south + 4)) },
    { ring: flat(rect(150, STREET.shops - 22, STREET.to, WATERLOO.south + 20)) },
    { ring: flat(rect(REGISTER.middle - REGISTER.half - 2, REGISTER.front - REGISTER.deep - 4, REGISTER.middle + REGISTER.half + 2, STREET.north)) },
    { ring: flat(rect(BRIDGE.west - 2, 100, BRIDGE.east + 2, BRIDGE.south)) },
    { ring: flat(rect(-334, 144, 152, 268)), of: ['houses', 'trees'] }, // the ridge of the old town
    ...[[MONUMENT, 20], [CASTLE, 175], [CALTON.tower, 20], [CALTON.temple, 26], [GILES, 34], [SPIRE, 14], [SPIRAL, 30]].map(([at, within]) => ({ at: at as Spot, within: within as number, of: ['houses' as const, 'trees' as const] })),
  ],
  /** The street lies level, and the ground falls from it on the other three sides to the floor of the valley. */
  ground(u, v, given, was) {
    const street = was(0, -42)
    const level = street - UNDER
    const along = smooth(-250, -190, u) * smooth(STREET.to + 60, STREET.to + 8, u)
    const edge = u < -46 && u > MARKET.west ? 12 : 0 // under the market it stays level for longer, where whoever arrives may stand
    const upon = smooth(-92, -76, v) * smooth(-22 + edge, -27 + edge, v) * along
    const floor = street + STATION - 0.6
    const low = smooth(8, 1, beyond(u, v, [MARKET.west + 2, -20, POST[2] - 2, SHED.south]))
    let y = given + (floor - given) * low
    y += (level - y) * upon
    return y
  },
  look: {
    land: { base: ['#67704a', 0.5], road: '#3f434c', pavement: '#8c8a84', kinds: { park: ['#5f7c3c', 0.85], paved: ['#7b818c', 0.9] } },
    town: { walls: ['#a8977c', '#9c8c74', '#b5a68b', '#8d8070', '#aa9d88'], roofs: ['#4d5057', '#565960', '#474a50'], flat: '#6b6d70', pitched: 0.95, chimneys: true, spires: true, lamps: true, storey: 3.7, dressed: true, attics: true },
    trees: [{ kind: 'broad', share: 0.8 }, { kind: 'birch', share: 0.1 }, { kind: 'broad', share: 0.1, tint: [1.25, 0.9, 0.95] }],
  },
  near: { x: -190, z: -150, span: 340 },
  build(work) {
    fromStreet(work, (site) => {
      hotel(site)
      tower(site)
      street(site)
      market(site)
      steps(site)
      bridge(site)
      station(site)
      neighbours(site)
      far(site)
      traffic(site)
    })
  },
  /** Courts and yards behind the street, which no pack paves, and the cinders of the valley. */
  paint(pen) {
    for (const [u, v, wide, deep, colour] of [[-190, -124, 346, 68, '#7f7b74'], [-130, -24, 286, 172, '#66635d']] as const) {
      pen.fillStyle = colour
      pen.fillRect(u, v, wide, deep)
    }
  },
}
