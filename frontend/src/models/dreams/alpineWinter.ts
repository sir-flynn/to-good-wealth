import { Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { castle } from './alpineWinter/castle'
import { snow, spruce } from './alpineWinter/finishes'
import { helipad } from './alpineWinter/helicopter'
import { matterhorn } from './alpineWinter/matterhorn'
import { skiers } from './alpineWinter/skiers'
import { ground, slopes } from './alpineWinter/slopes'
import { conifer } from '../kit/plants/sprays'

const SPRUCES: readonly (readonly [x: number, z: number, height: number])[] = [
  [-1.32, 0.12, 0.44], [-1.16, -0.02, 0.36], [-1.34, -0.2, 0.34], [-1.3, 1.24, 0.36], [-1.12, 1.32, 0.27],
  [-0.3, 1.3, 0.3], [-0.14, 1.36, 0.22], [1.3, 0.34, 0.4], [1.14, 0.24, 0.32], [1.34, 0.08, 0.34], [0.98, 0.1, 0.25],
]

/** Zermatt in deep snow: the Matterhorn, an old castle with its fires lit, a helicopter down and fresh tracks. */
export const buildAlpineWinter: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(29)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  slopes(solid, high)
  matterhorn(solid, high)
  castle(solid, high)
  helipad(solid, high)
  skiers(solid, high)
  for (const [x, z, height] of SPRUCES) {
    conifer(solid, new Vector3(x, ground(x, z) - 0.02, z), height, height * 0.3, { high, finish: spruce, snow }, random)
  }
}
