import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { Baker } from './bake'
import { far } from './far'
import { floor, gardenLight, laid, planting } from './garden'
import { house } from './house'
import { light, rooms } from './inside'
import { land, ours, TURN } from './measures'
import { pool } from './water'
import { crew, paintWild, wild } from './wild'

/** A folded house of concrete over dark water, on bare foothills above a plain full of lights. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-60, -50, 60, 75)) }],
  finer: { step: 4.5, reach: 45 },
  ground: (u, v, y) => {
    const share = ours(u, v)
    return share ? y + (land(u, v) - y) * share : y
  },
  look: { land: { base: ['#a08b75', 0.84], tufts: ['98,82,54', '120,84,64', '176,140,104', '92,70,58', '204,170,134'] } },
  near: { x: -150, z: -150, span: 300 },
  build(work) {
    const { detail, random, to } = work
    const baker = new Baker(random, detail.garden === 'whole' ? 1.3 : detail.shadows ? 1.9 : 2.1)
    light(baker)
    gardenLight(baker)
    house(work, baker)
    rooms(work, baker)
    pool(work, baker)
    laid(work, baker)
    baker.raise(to)
    floor(work)
    planting(work)
    wild(work)
    if (work.whole) crew(work)
    far(work)
  },
  paint: paintWild,
}
