import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { barn } from './barn'
import { church } from './church'
import { garden } from './garden'
import { smooth } from '../../kit/noise'
import { paint } from './ground'
import { northRoadAt, southRoadAt } from './measures'
import { paddock } from './paddock'
import { planting } from './planting'
import { pond } from './pond'
import { skyline } from './skyline'
import { town } from './town'
import { trod } from './trodden'
import { yard } from './yard'

/** From the pavement in the north to the one in the south, and from the park to the road in the east. */
const PLOT = flat([[-58, northRoadAt(-58) + 8], [55, northRoadAt(55) + 8], [55, southRoadAt(55) - 6], [-58, southRoadAt(-58) - 6]])
const HOUSES = ['houses', 'trees'] as const

/** A farm of three acres in the East End of London: a red barn and its goats, with terraces, flats, an old church and the docks looking on. */
export const made: Made = {
  clears: [
    { ring: PLOT },
    // the flats, the terrace, the church and the school are built here at their true height
    { ring: flat([[-100, northRoadAt(-100) - 8], [150, northRoadAt(150) - 8], [150, -120], [-100, -160]]), of: HOUSES }, { ring: flat(rect(68, -42, 96, -4)), of: HOUSES }, { ring: flat(rect(68, 4, 190, 96)), of: HOUSES },
    { ring: flat([[-30, southRoadAt(-30) + 6], [96, southRoadAt(96) + 6], [96, 118], [-30, 128]]), of: HOUSES }, { ring: flat(rect(-150, -80, -58, 92)), of: ['houses', 'trees', 'hedges'] },
    // and the towers of the docks and the City
    { at: [1640, 1440], within: 560, of: ['houses'] }, { at: [-2700, 330], within: 420, of: ['houses'] }, { at: [-2966, 1447], within: 90, of: ['houses'] },
  ],
  /** Level where the farm stands, and as it is beyond its roads. */
  ground: (u, v, y, was) => was(0, 0) + (y - was(0, 0)) * smooth(56, 92, Math.max(Math.abs(u), Math.abs(v))),
  look: {
    land: { base: ['#6c7547', 0.5], road: '#5d5b5c', pavement: '#aaa294', kinds: { park: ['#6a8040', 0.85], village: ['#8a8068', 0.35] } },
    trees: [{ kind: 'broad', share: 0.5 }, { kind: 'birch', share: 0.28, tint: [0.85, 0.95, 0.9] }, { kind: 'maple', share: 0.22, high: [0, 11], tint: [0.62, 1.75, 0.95] }],
    town: { walls: ['#a08763', '#8f7357', '#a8927a', '#7d6250', '#b09a74', '#96806a'], roofs: ['#5b5c61', '#66625f', '#6f5a4e', '#54565b'], flat: '#7f7b74', pitched: 0.9, storey: 2.9, chimneys: true, spires: true, lamps: true },
  },
  near: { x: -66, z: -82, span: 160 },
  build(work) {
    trod(work)
    barn(work)
    paddock(work)
    garden(work)
    yard(work)
    pond(work)
    planting(work)
    town(work)
    church(work)
    skyline(work)
  },
  paint,
}
