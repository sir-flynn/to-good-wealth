import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { BED, bearing, dry, laid } from './measures'
import { basin } from './harbour'
import { boats } from './boats'
import { books } from './books'
import { deck } from './deck'
import { hall } from './hall'
import { paintWest } from './paint'
import { play } from './play'
import { quayside } from './quayside'
import { sky } from './sky'
import { slice } from './slice'
import { story } from './story'
import { town } from './town'

export const made: Made = {
  // the library's quay, and wherever a building stands that we have made ourselves
  clears: [
    { ring: flat(rect(-97, -94, 112, 105)) }, { ring: flat(rect(112, 126, 182, 158)), of: ['houses', 'trees'] }, { at: bearing(298, 168), within: 30, of: ['houses', 'trees'] },
    { at: bearing(337.5, 166), within: 26, of: ['houses', 'trees'] }, { at: bearing(343, 262), within: 24, of: ['houses', 'trees'] }, { at: bearing(333, 425), within: 38, of: ['houses', 'trees'] },
    { at: bearing(260, 665), within: 52, of: ['houses', 'trees'] }, { at: bearing(224, 490), within: 24, of: ['houses', 'trees'] },
  ],
  /** The ground falls away behind the walls of the quay, under the slabs that lie on it. The harbour's bed is ours too, as the views stand on it: the true one lies 6 m deeper. */
  ground(u, v, given) {
    const d = dry(u, v)
    if (Math.hypot(u, v) > 420) return given
    if (d < 0) return BED
    if (u < -100 && d > 14) return given
    return laid(u, v)
  },
  look: {
    land: { base: ['#6d7353', 0.7], road: '#5d5d60', pavement: '#b3afa4', kinds: { park: ['#667a46', 0.85], wood: ['#414f30', 0.95], paved: ['#b5b0a3', 0.9], parking: ['#6c6a6a', 0.9] } },
    town: { walls: ['#d6ccb4', '#c9c1b2', '#c9a99c', '#ded8c9', '#b2917c', '#bfb497', '#cfc0a6'], roofs: ['#98543f', '#854a38', '#a2654e', '#7c5447', '#6a5d59'], pitched: 1, chimneys: true, tiles: 'pantile', spires: true, storey: 3.1, trim: '#e6dfcf', shops: 0.35, flat: '#8f8c86', lamps: true },
    trees: [{ kind: 'broad', share: 0.8, tint: [1.15, 1.15, 0.8] }, { kind: 'birch', share: 0.12 }, { kind: 'fir', share: 0.08 }],
  },
  near: { x: -220, z: -140, span: 260 },
  paint: paintWest,
  build(work) {
    basin(work)
    slice(work)
    hall(work)
    deck(work)
    books(work)
    story(work)
    play(work)
    quayside(work)
    boats(work)
    town(work)
    sky(work)
  },
}
