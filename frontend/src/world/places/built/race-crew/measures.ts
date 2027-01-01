import { Euler, Matrix4 } from 'three'
import type { Spot } from '../../kit/building/Faces'

// Two boats of the twelve metre class, which is the name of a rule: they are 19.5 metres long. The shape of hull, rig and deck is that of
// the board's model, in its metres: x from the stern to the bow, y up from the water when she floats upright, z to starboard. Of the
// place's own axes u runs the way they sail, v to starboard, which is to windward.

export const RAD = Math.PI / 180
/** They sail to 185 degrees: so far anticlockwise from east. */
export const TURN = -95
/** Cameras are counted from the ground, which lies this far under the water here. */
export const SEA = 2.5
export const LONG = 19.5
export const [HEEL, BOW_UP, SINKS] = [21 * RAD, 1 * RAD, 0.2]
export const MAST = { x: 11.2, head: 24.6, hounds: 19.2, bend: 0.35 }
export const BOOM = 2.1

export interface Boat { /** Where her middle is. */ at: Spot; /** Varnished, of the older sort, or white. */ varnished: boolean; seed: number }
export const BOATS: readonly Boat[] = [{ at: [0, 0], varnished: true, seed: 3 }, { at: [2.4, -13.7], varnished: false, seed: 8 }]
export const MARK: Spot = [25, -6]
export const LAUNCH: Spot = [-92, 16]

/** A spot so many metres off at a true bearing. */
export const off = (bearing: number, metres: number): Spot => {
  const turn = (bearing - 90 + TURN) * RAD
  return [Math.cos(turn) * metres, Math.sin(turn) * metres]
}
/** From a boat's own metres to where she lies, heeled to leeward. */
export const afloat = ({ at: [u, v] }: Pick<Boat, 'at'>) => new Matrix4().makeTranslation(u, -SINKS, v)
  .multiply(new Matrix4().makeRotationFromEuler(new Euler(0, 0, BOW_UP)))
  .multiply(new Matrix4().makeRotationX(-HEEL))
  .multiply(new Matrix4().makeTranslation(-LONG / 2, 0, 0))

export const [SAIL, SPAR, WIRE, TEAK, BRONZE, STEEL, WHITE] = ['#dcd3c0', '#bfc3c4', '#b4b8ba', '#a98058', '#9a6a35', '#b9bdbf', '#e6e3da']
export const [NAVY, RED, LINEN] = ['#26324d', '#7d3038', '#e4e0d4']
