import type { Made } from '../kind'
import { castle } from './castle'
import { copter } from './copter'
import { ring, rocks, smoke, tracks, trees } from './grounds'
import { ground, onPath } from './land'
import { massif } from './massif'
import { PAD, TURN } from './measures'
import { smooth } from '../../kit/noise'
import { noise } from './noise'
import { skiers } from './skiers'
import { sheetsOf, snow, topOf } from './snow'
import { cleared, density, light, village } from './village'

/** An old castle of ours on a shoulder above Zermatt, on a winter morning, with the Matterhorn across the valley. */
export const made: Made = {
  turn: TURN,
  // all trees are ours, as those of the map have no snow on them
  clears: [{ at: [0, 0], within: 9000, of: ['trees', 'hedges', 'water'] }, { at: [0, 0], within: 190 }, { at: PAD, within: 60 }, ...cleared.map((each) => ({ ...each, of: ['houses' as const] }))],
  finer: { step: 4.5, reach: 84 },
  ground,
  has: ['ground'], // it lies under our snow
  look: {
    land: { base: ['#dfe7f3', 1], tufts: ['223,231,243'] },
    town: { walls: ['#5f4634', '#6b4f3a', '#54402f', '#8d7a63', '#7a5c44', '#63493a', '#a3937c'], roofs: ['#e3e9f4', '#dbe3f0', '#d3dcec'], flat: '#dde5f1', pitched: 1, snow: 0.62, trim: '#cdbfa6', shutters: { colour: '#4a3526', share: 0.5 } },
  },
  build(work) {
    const sheets = sheetsOf(work)
    const top = topOf(sheets, work.at)
    const thick = density(work.at)
    const near = trees(work, top, thick)
    // trodden along the path and in the court, and dark under the trees
    const trodden = (u: number, v: number) => {
      const [far, along] = onPath(u, v)
      const path = along > 0.01 && Math.hypot(u - PAD[0], v - PAD[1]) > 9 ? 0.5 * (1 - smooth(0.9, 1.9, far)) : 0
      return Math.max(path, Math.abs(u) < 17 && v > -11 && v < 2.6 ? 0.14 : 0) * (0.6 + 0.8 * noise(u * 1.3, v * 1.3))
    }
    snow(work, sheets, (u, v) => trodden(u, v) + near.reduce((sum, [a, b]) => sum + 0.6 * Math.exp(-((u - a) ** 2 + (v - b) ** 2) / 7), 0))
    massif(work)
    castle(work)
    copter(work, top)
    rocks(work, top)
    const lines = tracks(work, top)
    ring(work, top)
    skiers(work, top, lines)
    smoke(work)
    village(work, top)
    light(work)
  },
}
