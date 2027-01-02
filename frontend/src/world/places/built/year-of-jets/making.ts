import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { apron } from './apron'
import { standing } from './draw'
import { far, others } from './far'
import { alive } from './field'
import { grounds, paintGround } from './grounds'
import { hangars } from './hangars'
import { jet } from './jet'
import { lunch } from './lunch'
import { from, GRASS, JET, TOWER, TURN } from './measures'
import { atTheJet } from './stand'
import { terminal } from './terminal'
import { tower } from './tower'

/** The corners of the field, which lies level: clockwise as seen from above. */
const FIELD = [[-760, -130], [160, -130], [680, 1180], [-1340, 110]] as const
/** Metres from the level field to a spot, and nought within it. */
const beyond = (u: number, v: number) => Math.max(0, ...FIELD.map(([a, b], i) => {
  const [c, d] = FIELD[(i + 1) % FIELD.length]
  return ((u - a) * (d - b) - (v - b) * (c - a)) / Math.hypot(c - a, d - b)
}))

/** A private airfield on a morning in May: the jet, the three arches, the terminal like a wing, the tower, and the field. */
export const made: Made = {
  turn: TURN,
  clears: [
    { ring: flat(rect(-705, -66, 130, 66)) }, { ring: flat(rect(-705, 60, 130, 110)), of: ['trees', 'houses', 'streets', 'hedges'] }, { ring: flat(rect(10, -122, 200, -20)) },
    { at: TOWER, within: 34 }, { at: from(131, 445), within: 60 }, { ring: flat(rect(-430, 90, 130, 760)), of: ['trees', 'hedges'] },
  ],
  ground: (u, v, y) => GRASS + (y - GRASS) * smooth(0, 320, beyond(u, v)),
  look: {
    land: { base: ['#4a7038', 0.88], road: '#58595b', pavement: '#a8a59c', kinds: { park: ['#557a3c', 0.8], paved: ['#a8a59c', 0.85], parking: ['#67686a', 0.9], wood: ['#4a5a30', 0.7] } },
    trees: [{ kind: 'broad', share: 0.5, tint: [0.72, 1, 0.75] }, { kind: 'birch', share: 0.2 }, { kind: 'broad', share: 0.16, tint: [0.8, 1.1, 0.75] }, { kind: 'fir', share: 0.14 }],
    town: { walls: ['#b9b7b0', '#a9755a', '#c9c5ba', '#9c6a52', '#b4b9bb'], roofs: ['#6d5148', '#5d5f62', '#7a5a4d'], flat: '#8b8f92', pitched: 0.9, chimneys: true, lamps: true, storey: 3.5, trim: '#dcd9d0' },
  },
  paint: paintGround,
  build(work) {
    const { k, whole } = work
    k.group = 'own jet'
    jet(standing(k, JET.at, 0, JET.turn), whole ? 2 : 1, undefined, true)
    hangars(work)
    terminal(work)
    tower(work)
    apron(work)
    atTheJet(work)
    lunch(work)
    others(work)
    grounds(work)
    far(work)
    alive(work)
  },
}
