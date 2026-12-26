import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { cabin } from './lakeCabin/cabin'
import { beach, dock, fish } from './lakeCabin/dock'
import { floatPlane } from './lakeCabin/floatPlane'
import { shore, WATER } from './lakeCabin/shore'
import { at } from '../kit/placing/at'

/** Flathead Lake with the meetings a long way off: a log cabin under the pines, a dock, a canoe and a float plane. */
export const buildLakeCabin: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(47)
  shore(solid, high, random)
  cabin(solid, high, random)
  dock(solid, high)
  beach(solid, high)
  fish(solid, high)
  floatPlane(solid, at(0.8, WATER, 0.56, 0.083, { yaw: -0.22 }), high)
}
