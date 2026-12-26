import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { glassBox } from './stadiumBox/glassBox'
import { pitch } from './stadiumBox/pitch'
import { stands } from './stadiumBox/stands'
import { boards, floodlight, street } from './stadiumBox/surroundings'

/** A football ground cut open along its near side, with a glazed box of twelve seats on the halfway line. No club in particular. */
export const buildStadiumBox: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.44, 1.44], [0.06, 0.1], [-1.44, 1.44], P.terraceStone)
  pitch(solid, high)
  stands(solid, high, seeded(66))
  glassBox(solid, glass, high)
  boards(solid, high)
  street(solid, glass, high)
  // the near pair of towers went with the near side: they would stand between the player and the box
  for (const x of [-1.33, 1.33]) floodlight(solid, x, -1.33, 1.68, high)
}
