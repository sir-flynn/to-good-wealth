import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { downs } from './queensdownHouse/downs'
import { entranceFront } from './queensdownHouse/entranceFront'
import { gallop } from './queensdownHouse/gallop'
import { garden } from './queensdownHouse/garden'
import { gardenFront } from './queensdownHouse/gardenFront'
import { shell } from './queensdownHouse/shell'

/** A 1930s country house on the chalk: cream render under a sweeping tiled roof, with racehorses going up the gallop beside the lawn. */
export const buildQueensdownHouse: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  downs(solid, high, seeded(37))
  shell(solid, high)
  gardenFront(solid, high)
  entranceFront(solid, high)
  garden(solid, high, seeded(73))
  gallop(solid, high)
}
