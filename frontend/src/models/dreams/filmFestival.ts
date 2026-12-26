import { Vector3 } from 'three'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { palm, rosette } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'
import { placer } from '../kit/placing/placer'
import { croisette } from './filmFestival/croisette'
import { palais } from './filmFestival/palais'
import { pressLine } from './filmFestival/pressLine'
import { redSteps } from './filmFestival/redSteps'
import { screen } from './filmFestival/screen'

/** The Palais on the Croisette on opening night: twenty-four red steps under a deep white canopy, a screen above, and palms along the sea. */
export const buildFilmFestival: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const put = placer(solid, high ? 0.006 : 0)
  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.42, 1.42], [0.05, 0.1], [-1.42, 1.42], P.paleStone, { bevel: 0 })

  palais(solid, glass, high)
  redSteps(solid, high)
  screen(solid, high)
  pressLine(solid, high)
  croisette(solid, high)

  const random = seeded(19)
  const leaf = high ? 'high' : 'low'
  palm(solid, new Vector3(-1.04, 0.1, 0.3), 1.2, leaf, random)
  palm(solid, new Vector3(-1.1, 0.1, 0.92), 0.95, leaf, random)
  palm(solid, new Vector3(1.17, 0.1, 0.5), 0.88, leaf, random)
  for (const [x, z] of [[-1.04, 0.3], [-1.1, 0.92], [1.17, 0.5]]) {
    put([x - 0.09, x + 0.09], [0.1, 0.125], [z - 0.09, z + 0.09], P.terraceStone)
    rosette(solid, new Vector3(x, 0.125, z), 0.09, high ? 12 : 6)
  }
}
