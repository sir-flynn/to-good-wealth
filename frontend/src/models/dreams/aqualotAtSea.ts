import { Matrix4 } from 'three'
import type { ModelBuilder } from '../sculpt/model'
import { Sculptor } from '../sculpt/Sculptor'
import { HULL, LENGTH } from './yachtHull'
import { sculptYacht } from './yachtSculpture'
import type { Fine } from './yachtSkin'
import { tender } from './yachtTender'

/** Where her tender lies alongside, in metres from her stern and from her middle line: on the side that the board sees. */
const TENDER = [3.5, -10.9] as const

/** Aqualot at the size of the main house, for the open water: centred, bow towards +x, waterline at y = 0. */
export const atSea = (solid: Sculptor, glass: Sculptor, fine: Fine) => {
  const k = HULL / LENGTH
  const place = new Matrix4().makeScale(k, k, k).setPosition(-HULL / 2, 0, 0)
  const [yacht, clear, boat] = [new Sculptor(), new Sculptor(), new Sculptor()]
  sculptYacht(yacht, clear, fine)
  solid.append(yacht, place)
  if (!clear.isEmpty) glass.append(clear, place)
  tender(boat, fine === 'high' ? 'high' : 'low')
  solid.append(boat, place.clone().multiply(new Matrix4().makeTranslation(TENDER[0], 0, TENDER[1])))
}

export const buildAqualotAtSea: ModelBuilder = (solid, glass, detail) => atSea(solid, glass, detail)
