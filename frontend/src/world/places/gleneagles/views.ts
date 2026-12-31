import { Vector3 } from 'three'
import type { Hand } from '../about'
import type { View } from '../kit/view'
import { toMap } from './axes'

/** On the hotel's plan, and the height above the ground floor. */
type Place = readonly [u: number, v: number, height: number]

const seen = (at: Place, to: Place, fov: number): View => {
  const put = ([u, v, y]: Place) => {
    const [x, z] = toMap(u, v)
    return new Vector3(x, y, z)
  }
  return { eye: put(at), at: put(to), fov }
}

/** Where the journey ends: the lawn by the south-west corner, looking at the garden front. */
export const DOOR = seen([-38, 128, 3.4], [22, 72, 9.5], 48)
export const VIEWS = {
  door: DOOR,
  arrive: seen([-150, 330, 95], [30, 45, 6], 40),
  garden: seen([40, 172, 5.5], [42, 88, 9.5], 44),
  avenue: seen([-104, 68.6, 2.2], [7, 67.5, 8.5], 34),
  restaurant: seen([134, 132, 4], [70, 72, 8], 44),
  loch: seen([154, 358, -5.5], [58, 92, 4], 34),
  hills: seen([-46, -36, 44], [90, 190, -4], 46),
  above: seen([30, 236, 150], [30, 48, 0], 40),
}

export const HAND: Hand = { round: [-84, 78], up: [-9, 40], away: [16, 750], within: [[-220, 0, -140], [220, 24, 260]], above: 1.7 }
