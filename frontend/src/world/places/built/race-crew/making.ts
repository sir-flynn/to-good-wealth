import type { Made } from '../kind'
import { crew } from './crew'
import { deck } from './deck'
import { hull } from './hull'
import { afloat, BOATS, SEA, TURN } from './measures'
import { sails, spars } from './rig'
import { shore } from './shore'
import { Solid } from '../../kit/building/Solid'
import { water } from './water'

/** Two twelve metre yachts side by side, hard on the wind off Fremantle. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 0], within: 40_000 }],
  /**
   * All of the map's ground goes under the water: at two miles its grid is too wide to draw a port and a beach with, so both are made in
   * shore.ts. Cameras are counted from this floor: see SEA.
   */
  ground: (u, v) => -SEA - Math.max(0, Math.hypot(u, v) - 1200) * 0.01,
  near: { x: -50, z: -50, span: 100 },
  build(work) {
    const { to, whole, detail: { mouldings: fine } } = work
    for (const boat of BOATS) {
      const s = new Solid(fine ? 8 : 5)
      s.ride = [boat.at[0], boat.at[1], 0.3, 0.35]
      s.place = afloat(boat)
      hull(s, boat.varnished ? '#8a4b2c' : '#f2f1ec', fine)
      deck(s, s.place, whole, fine)
      const thin = new Solid()
      thin.ride = s.ride
      thin.place = s.place
      spars(s, thin, fine)
      sails(s, fine)
      crew(s, s.place, boat.seed, whole, fine)
      s.raise(to, 'boat')
      thin.raise(to, 'boat ropes', { casts: false })
    }
    water(work)
    shore(work)
  },
}
