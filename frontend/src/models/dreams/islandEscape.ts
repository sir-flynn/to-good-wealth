import { Matrix4 } from 'three'
import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { beach } from './islandEscape/beach'
import { bungalow, FLOOR } from './islandEscape/bungalow'
import { forest } from './islandEscape/forest'
import { jetty } from './islandEscape/jetty'
import { lagoonWater } from './islandEscape/lagoon'
import { LEVEL, motu, mountain } from './islandEscape/land'
import { BUNGALOWS, JETTY_Y } from './islandEscape/plan'

const METRE = (JETTY_Y - LEVEL) / FLOOR

/** Bora Bora: Mount Otemanu over the lagoon, thatched bungalows on their jetty, and a hammock on the sand. */
export const buildIslandEscape: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  lagoonWater(solid, high ? 26 : 16)
  mountain(solid, detail)
  forest(solid, detail, seeded(17))
  motu(solid, detail)
  jetty(solid, detail)
  const hut = new Sculptor()
  bungalow(hut, detail)
  for (const { x, z, facing } of BUNGALOWS) {
    solid.append(hut, new Matrix4().makeRotationY(facing).setPosition(x, LEVEL, z).multiply(new Matrix4().makeScale(METRE, METRE, METRE)))
  }
  beach(solid, detail, seeded(29))
}
