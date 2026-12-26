import { Vector3 } from 'three'
import { finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { bunting } from '../kit/dressing/bunting'
import { placer } from '../kit/placing/placer'
import { lampPost, mayorsTable } from './townHall/ceremony'
import { clockTurret } from './townHall/clockTurret'
import { cottage } from './townHall/cottage'
import { hall } from './townHall/hall'
import { harbour } from './townHall/harbour'
import { setts } from './townHall/setts'

const bedding = finish('#66546f', 0.95)
const HALL_X = -0.3
const SQUARE = { x: [-1.14, 0.54], z: [0.4, 1.21] } as const

function isOpenGround(x: number, z: number): boolean {
  const inSquare = x > SQUARE.x[0] - 0.04 && x < SQUARE.x[1] + 0.04 && z > SQUARE.z[0] && z < SQUARE.z[1]
  const underHall = Math.abs(x - HALL_X) < 0.46 && z > -1.2 && z < 0.2
  const underCottage = x < -0.93 && z < -0.38
  return !inSquare && !underHall && !underCottage
}

/** Whitby's Old Town Hall of 1788: a stone room lifted on Tuscan columns over the market, with a clock and bell above, dressed for its new mayor. */
export const buildTownHall: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const put = placer(solid, high ? 0.006 : 0)

  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.42, 0.98], [0.05, 0.095], [-1.42, 1.42], bedding)
  setts(solid, high, isOpenGround)
  // smoother flags mark out the old market square in front of the steps
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) {
    const x = SQUARE.x[0] + i * 0.28
    const z = SQUARE.z[0] + k * 0.27
    put([x, x + 0.272], [0.09, 0.105], [z, z + 0.262], P.paleStone, { bevel: 0 })
  }

  hall(solid, HALL_X, high)
  clockTurret(solid, new Vector3(HALL_X, 0, -0.62), high)
  harbour(solid, high)
  cottage(solid, high)
  mayorsTable(solid, new Vector3(-0.3, 0.1, 0.74), high)

  const posts = [new Vector3(-1.28, 0.1, 1.24), new Vector3(0.72, 0.1, 1.24)]
  for (const post of posts) lampPost(solid, post, high)
  const eaves = [new Vector3(HALL_X - 0.5, 1.0, 0), new Vector3(HALL_X + 0.5, 1.0, 0)]
  const flags = high ? 15 : 9
  posts.forEach((post, i) => bunting(solid, eaves[i], post.clone().setY(0.78), 0.1, flags, 0.065))
  bunting(solid, posts[0].clone().setY(0.78), posts[1].clone().setY(0.78), 0.12, high ? 20 : 12, 0.065)
}
