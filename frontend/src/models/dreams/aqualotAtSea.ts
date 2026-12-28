import { Matrix4 } from 'three'
import type { ModelBuilder } from '../sculpt/model'
import { Sculptor } from '../sculpt/Sculptor'
import { HULL, LENGTH } from './yachtHull'
import { sculptYacht } from './yachtSculpture'

/** Aqualot at the size of the main house, for the open water: centred, bow towards +x, waterline at y = 0. */
export const buildAqualotAtSea: ModelBuilder = (solid, _glass, detail) => {
  const yacht = new Sculptor()
  sculptYacht(yacht, detail)
  const k = HULL / LENGTH
  solid.append(yacht, new Matrix4().makeScale(k, k, k).setPosition(-HULL / 2, 0, 0))
}
