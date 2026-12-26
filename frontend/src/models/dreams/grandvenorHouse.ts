import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { entranceFront } from './grandvenorHouse/entranceFront'
import { gardenFront } from './grandvenorHouse/gardenFront'
import { grounds } from './grandvenorHouse/grounds'
import { shell } from './grandvenorHouse/shell'

/** The red-brick Georgian house on St Gorgeous Hill: a white pediment on brick pilasters, a columned porch, and pines behind. */
export const buildGrandvenorHouse: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  grounds(solid, high, seeded(61))
  shell(solid, glass, high)
  entranceFront(solid, high)
  gardenFront(solid, high)
}
