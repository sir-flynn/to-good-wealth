import { CatmullRomCurve3, Euler, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import { limb } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { silhouette } from '../kit/people/silhouette'
import { place } from '../kit/placing/place'
import { placed } from '../kit/placing/placed'
import { drum } from '../kit/shapes/solids'
import { castillo } from './sevenWonders/castillo'
import { colosseum } from './sevenWonders/colosseum'
import { greatWall } from './sevenWonders/greatWall'
import { airliner, bicycle, camel, felucca } from './sevenWonders/journey'
import { corcovado, machuPicchu } from './sevenWonders/peaks'
import { petra } from './sevenWonders/petra'
import { taj } from './sevenWonders/taj'

const GROUND = 0.09
const PATHS = [
  [[-0.7, 0.3], [-0.35, 0.22], [0, -0.12], [0.36, 0.1], [0.72, 0.2]],
  [[0, -0.12], [-0.06, 0.3], [-0.12, 0.62], [-0.06, 0.92]],
  [[-0.42, 0.95], [-0.22, 0.78], [-0.09, 0.62], [0.12, 0.66], [0.36, 0.74]],
] as const

/** Seven wonders in one garden: the Treasury at Petra in its cliff, the other six around it, joined by one lit path. */
export const buildSevenWonders: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.06, GROUND], [-1.42, 1.42], P.desertSand)

  placed(solid, place(0, GROUND, -0.84), (s) => petra(s, high))
  placed(solid, place(-1.06, GROUND, -0.6, 0, 0.94), (s) => corcovado(s, high))
  placed(solid, place(1.0, GROUND, -0.95), (s) => machuPicchu(s, high))
  placed(solid, place(-1.05, GROUND, 0.13, 0.4), (s) => colosseum(s, high))
  placed(solid, place(1.09, GROUND, -0.04), (s) => greatWall(s, high))
  placed(solid, place(-0.9, GROUND, 0.95, 0.12), (s) => castillo(s, high))
  placed(solid, place(0.82, GROUND, 0.82), (s) => taj(s, high))

  // stepping stones of lamplit paving from one wonder to the next
  for (const path of PATHS) {
    const curve = new CatmullRomCurve3(path.map(([x, z]) => new Vector3(x, 0, z)))
    const stones = Math.round(curve.getLength() / (high ? 0.062 : 0.19))
    for (let i = 0; i <= stones; i++) {
      const p = curve.getPointAt(i / stones)
      const ahead = curve.getTangentAt(i / stones)
      const matrix = place(p.x, 0, p.z, Math.atan2(ahead.x, ahead.z))
      box(solid, [-0.034, 0.034], [GROUND - 0.01, GROUND + 0.006], [-0.022, 0.022], P.litPaving, { matrix })
    }
  }

  // by boat: an inlet with a quay, open to the front
  box(solid, [-0.4, 0.3], [0.06, GROUND + 0.01], [0.94, 1.44], P.paleStone, { bevel: high ? 0.004 : 0 })
  box(solid, [-0.37, 0.27], [0.07, GROUND + 0.013], [0.97, 1.445], P.poolWater)
  placed(solid, place(-0.05, GROUND + 0.012, 1.2, -1.15, 1.25), (s) => felucca(s, high))
  // by camel, across the sand to the Treasury
  placed(solid, place(0.3, GROUND, -0.2, -2.3), (s) => camel(s, high))
  silhouette(solid, new Vector3(0.18, GROUND, -0.28), 0.1, P.linen)
  // by one regrettable bicycle
  placed(solid, place(0.2, GROUND, 0.42, 0.5, 1.25), (s) => bicycle(s, high))
  silhouette(solid, new Vector3(0.08, GROUND, 0.34), 0.1, P.upholstery)
  // by plane, on a pale stand like a desk model
  const flight = new Vector3(0.44, 0.62, 0.42)
  drum(solid, [flight.x, GROUND, flight.z], 0.036, 0.032, 0.012, high ? 18 : 10, P.plaster)
  limb(solid, new Vector3(flight.x, GROUND, flight.z), flight, 0.0042, 0.0042, 6, P.plaster)
  placed(solid, place(flight.x, flight.y + 0.012, flight.z, new Euler(-0.18, 0.95, 0.16, 'YXZ')), (s) => airliner(s, high))
}
