import { Matrix4 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { BRIDGE_AT, swilcanBridge } from './fairwayTour/bridge'
import { clubhouse } from './fairwayTour/clubhouse'
import { BUNKERS, links, PIN, turfAt } from './fairwayTour/links'
import { ball, golfBag, marram, pin, potBunker } from './fairwayTour/play'

/** St Andrews from the eighteenth: the Swilcan Bridge over its burn, the last green, and the clubhouse behind. */
export const buildFairwayTour: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(18)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  links(solid, high)
  for (const bunker of BUNKERS) potBunker(solid, bunker, high)

  clubhouse(solid, new Matrix4().setPosition(-0.05, 0.18, -0.72), high)
  swilcanBridge(solid, new Matrix4().makeRotationY(0.1).setPosition(BRIDGE_AT), high, random)

  pin(solid, PIN[0], PIN[1], high)
  for (const [x, z] of [[-0.56, 0.55], [-0.93, 0.3], [-0.66, 0.27]]) ball(solid, x, turfAt(x, z) + 0.01, z, high)
  golfBag(solid, 0.86, 0.98, 0.3, P.upholstery, high)
  golfBag(solid, 1.02, 0.9, -0.2, P.linen, high)
  golfBag(solid, 1.16, 1.02, -0.6, P.timberDark, high)

  // the scorecard nobody is allowed to see, face down on the bridge under a pencil
  const card = new Matrix4().makeRotationY(0.35).setPosition(BRIDGE_AT.x - 0.02, BRIDGE_AT.y + 0.214, BRIDGE_AT.z + 0.108)
  box(solid, [-0.022, 0.022], [0, 0.004], [-0.016, 0.016], P.linen, { matrix: card })
  box(solid, [-0.018, 0.014], [0.004, 0.008], [-0.002, 0.002], P.timberDark, { matrix: card })

  const tufts = high ? 46 : 18
  for (let i = 0; i < tufts; i++) {
    const [along, wander] = [random(), random()]
    const [x, z] = i % 3 ? [-1.36 + along * 1.3, 1.24 + wander * 0.15] : [-1.38 + wander * 0.16, -0.3 + along * 1.2]
    if (Math.hypot(x + 1.12, z - 1.1) > 0.25) marram(solid, x, z, high ? 9 : 5, random)
  }
}
