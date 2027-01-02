import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { ceremony } from './ceremony'
import * as distance from './far'
import { hall } from './hall'
import * as harbour from './harbour'
import { paint, paving, shaped } from './land'
import { market } from './market'
import { OURS, TURN } from './measures'
import { posies, town } from './town'
import { turret } from './turret'

/** The Old Town Hall on its market place, on the afternoon its new mayor went out for bread. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-OURS.u, OURS.v0, OURS.u, OURS.v1)) }, ...distance.clears, ...harbour.clears],
  finer: { step: 4.5, reach: 72 },
  ground: (u, v, given) => harbour.dredged(u, v, shaped(u, v, given)),
  look: {
    town: { walls: ['#77503f', '#80584a', '#cbc0a8', '#d2cec3', '#6b473a', '#9a8267', '#846250', '#b9ab92'], roofs: ['#8b563f', '#82503c', '#94624a', '#774c3c', '#8a5a46', '#626468'], tiles: 'pantile', storey: 2.45, bays: 0.66, trim: '#e6e1d4', shops: 0.2, flat: '#8c8880', pitched: 1, chimneys: true },
    land: { base: ['#6f7d48', 0.5], road: '#6d6862', pavement: '#a2978a', kinds: { paved: ['#9a8f7e', 0.85] } },
    trees: [{ kind: 'broad', share: 0.6 }, { kind: 'bush', share: 0.4, high: [0, 4] }],
  },
  near: { x: -70, z: -70, span: 140 },
  build(work) {
    paving(work)
    hall(work)
    turret(work)
    town(work)
    posies(work)
    ceremony(work)
    market(work)
    distance.far(work)
    harbour.harbour(work)
  },
  paint,
}
