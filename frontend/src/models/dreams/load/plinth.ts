import { box } from '../../sculpt/box'
import type { ModelBuilder } from '../../sculpt/model'
import { darkStone, paleStone } from '../../sculpt/palette'

/** The bare stone that waits for a dream. */
export const buildPlinth: ModelBuilder = (solid) => {
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.07, 0.1], [-1.42, 1.42], paleStone, { bevel: 0.01 })
}
