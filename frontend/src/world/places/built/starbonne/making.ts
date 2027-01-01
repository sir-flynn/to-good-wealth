import type { Made } from '../kind'
import { flat, rect } from '../curves'
import { Baker } from './bake'
import { court, courtLight } from './court'
import { far } from './far'
import { garden, gardenLight, planting } from './garden'
import { glows, house } from './house'
import { hills, paintHill } from './hill'
import { light, rooms } from './inside'
import { land, ours, TURN } from './measures'
import { pool } from './water'
import { wild } from './wild'

/** A glass house of our own on a hillside over a city, with its terraces, its pool and its fire. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-46, -52, 52, 62)) }],
  finer: { step: 3, reach: 54 },
  ground: (u, v, y) => {
    const share = ours(u, v)
    return share ? y + (land(u, v) - y) * share : y
  },
  look: { land: { base: ['#8f7a4c', 0.5], tufts: ['150,128,76', '176,152,96', '96,100,58', '164,140,88', '120,110,66'] } },
  near: { x: -110, z: -110, span: 220 },
  build(work) {
    const { detail, random, to, people } = work
    const baker = new Baker(random, detail.garden === 'whole' ? 1.3 : detail.shadows ? 2.2 : 3)
    light(baker)
    gardenLight(baker)
    courtLight(baker)
    house(work, baker)
    rooms(work)
    pool(work, baker)
    garden(baker)
    court(work, baker)
    baker.raise(to)
    glows(work, [
      { at: [-1.3, 4.6, 0.95], wide: 6.4, high: 1.9, colour: [1, 0.45, 0.14], strength: 0.3 },
      { at: [2.4, -2.2, 11.4], wide: 15, high: 1.5, colour: [0.15, 0.75, 0.8], strength: 0.16 },
      { at: [2.4, -2.6, 11.6], wide: 14.5, high: 0.8, colour: [0.5, 0.9, 0.95], strength: 0.2 },
    ])
    planting(work)
    hills(work)
    wild(work)
    far(work)
    people([{ u: 7.3, v: -5.3, n: 1, pose: 'glass', turn: 0.3 }], () => 0.03) // somebody at the glass, with a cup
  },
  paint: paintHill,
}
