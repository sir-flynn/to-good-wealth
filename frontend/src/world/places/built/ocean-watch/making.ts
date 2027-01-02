import type { Made } from '../kind'
import { crew } from './crew'
import { gear } from './gear'
import { house } from './house'
import { hull } from './hull'
import { island } from './island'
import { SEA, TURN } from './measures'
import { Solid } from '../../kit/building/Solid'
import { water } from './water'
import { whales } from './whales'

/** A research ship among sperm whales off Pico, with the mountain behind her. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 0], within: 40_000 }],
  /**
   * All of the map's ground goes under the water. It carries neither the mountain, which lies beyond its edge, nor anything else near
   * enough to be looked at, and the island is drawn whole in island.ts. Cameras are counted from this floor: see SEA.
   */
  ground: (u, v) => -SEA - Math.max(0, Math.hypot(u, v) - 1200) * 0.01,
  near: { x: -50, z: -50, span: 100 },
  build(work) {
    const ship = new Solid(work.detail.mouldings ? 8 : 5)
    hull(ship, work)
    house(work, ship)
    gear(work, ship)
    crew(work, ship)
    ship.raise(work.to, 'own ship')
    whales(work)
    water(work)
    island(work)
  },
}
