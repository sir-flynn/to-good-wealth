import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { courtyards } from './fincaCortesin/courtyards'
import { gardens } from './fincaCortesin/gardens'
import { hotel } from './fincaCortesin/hotel'

/** The white cortijo above Casares: two courtyards under one tiled roof, the long dark pool, old olives and the last green. */
export const buildFincaCortesin: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(83)
  gardens(solid, high, random)
  hotel(solid, high)
  courtyards(solid, high, random)
}
