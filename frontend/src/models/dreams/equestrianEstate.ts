import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { arena } from './equestrianEstate/arena'
import { clockTower } from './equestrianEstate/clockTower'
import { grounds } from './equestrianEstate/grounds'
import { horsebox } from './equestrianEstate/horsebox'
import { stables } from './equestrianEstate/stables'
import { at } from '../kit/placing/at'

/** A Cotswold stable yard at a tenth of a unit to the metre: clock tower, loose boxes, arena, paddock and horsebox. */
export const buildEquestrianEstate: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  grounds(solid, high, seeded(61))
  stables(solid, high)
  clockTower(solid, high)
  arena(solid, high)
  horsebox(solid, at(-0.9, 0.085, 0.92, 1, { yaw: 0.12 }), high)
}
