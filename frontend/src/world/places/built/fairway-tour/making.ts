import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { bridge } from './bridge'
import { far, SPIRES } from './far'
import { grounds, paintGrounds } from './grounds'
import { house } from './house'
import { smooth } from '../../kit/noise'
import { eased, links, shaped } from './links'
import { EAST, NORTH, ROW, SOUTH, TERRACE } from './measures'
import { people } from './people'
import { red } from './red'
import { stand } from './stand'
import { rows } from './street'

/** The great golf tour: the last green of the Old Course, with the clubhouse behind it. */
export const made: Made = {
  clears: [
    { ring: flat(rect(-425, -64, 112, ROW + 15)) }, { ring: flat(rect(-16, -76, 92, -30)) }, { ring: flat(rect(88, 30, 300, 124)), of: ['houses', 'trees'] },
    { at: [-690, -24], within: 92, of: ['houses', 'trees'] }, ...SPIRES.map(([u, v]) => ({ at: [u, v + 14] as const, within: 26, of: ['houses', 'trees'] as const })),
  ],
  finer: { step: 14, reach: 430 },
  /** The terrace and its streets lie level, the red building and the row stand on one floor each, and the course has a sheet of its own. */
  ground(u, v, _, was) {
    const land = eased(was)
    const given = land(u, v)
    if (u < TERRACE) return shaped(u, v, given, land)
    const apart = Math.hypot(Math.max(TERRACE - u, 0, u - EAST - 3), Math.max(NORTH - 5 - v, 0, v - SOUTH - 12))
    return given * smooth(0, 20, apart)
  },
  look: {
    land: { base: ['#86904f', 0.8], road: '#6b6964', pavement: '#a39a88', kinds: { course: ['#8a9450', 0.9], fairway: ['#8a9a50', 0.9], rough: ['#a59c5c', 0.85], green: ['#96b062', 1], sand: ['#cdbd95', 0.85] }, tufts: ['120,122,62', '176,164,98', '92,104,48', '196,182,120'] },
    town: { walls: ['#a3967f', '#b5a382', '#968a77', '#c3b494', '#aa9370', '#cfc6b2'], roofs: ['#54565a', '#606164', '#4b4e54', '#6b6259'], pitched: 0.95, chimneys: true, lamps: true, storey: 3.2, trim: '#d8ccb0', shops: 0.15, most: 16 },
    trees: [{ kind: 'broad', share: 0.8 }, { kind: 'birch', share: 0.1 }, { kind: 'fir', share: 0.1 }],
  },
  near: { x: -190, z: -130, span: 300 },
  build(work) {
    links(work)
    house(work)
    bridge(work)
    grounds(work)
    red(work)
    rows(work)
    stand(work)
    people(work)
    far(work)
  },
  paint: paintGrounds,
}
