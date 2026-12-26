import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { BoxOptions, Span } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import type { Finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import { boulder } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { rosette } from '../kit/plants/garden'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { seeded } from '../sculpt/random'
import { glazing, wall } from '../sculpt/wall'

const concrete = finish('#c3afb6', 0.75)
const barrelCactus = finish('#a3a06a', 0.8)
const BACK = -1.2

// the upper floor bends inwards at its middle, so both ends reach out over the water
const FOLD: PlanPoint[] = [[-1.4, 0.34], [-0.15, -0.02], [1.4, 0.22]]
const plan = (inset: number): PlanPoint[] => [
  [-1.4 + inset, BACK + inset], ...FOLD.map(([x, z]): PlanPoint => [x * (1 - inset / 1.4), z - inset]), [1.4 - inset, BACK + inset],
]

/** Vegas Modest: a folded concrete band floating over dark water, stone piers, and a bronze suite on top. */
export const buildVegasModest: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(41)
  const put = (x: Span, y: Span, z: Span, material: Finish, options?: BoxOptions) =>
    box(solid, x, y, z, material, { bevel: high ? 0.006 : 0, ...options })

  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.42, 1.42], [0.07, 0.09], [-1.42, 1.42], P.desertSand, { bevel: 0 })
  put([-1.3, 1.34], [0.07, 0.15], [BACK, 0.1], P.litPaving)

  // ground floor: glass rooms between split-stone piers
  put([-0.78, 1.0], [0.15, 0.48], [BACK + 0.02, BACK + 0.06], P.warmWall, { bevel: 0, glow: P.WALL_WASH })
  put([-0.78, 1.0], [0.465, 0.485], [BACK, -0.24], P.warmCeiling, { bevel: 0 })
  put([-0.78, 1.0], [0.15, 0.158], [BACK, -0.24], P.warmFloor, { bevel: 0 })
  glazing(solid, glass, [-0.78, -0.24], [1.0, -0.24], [0.15, 0.48], high ? 7 : 4)
  put([-0.98, -0.78], [0.07, 0.86], [-0.95, -0.06], P.sandstone)
  put([1.0, 1.14], [0.07, 0.5], [-1.05, 0.02], P.sandstone)
  put([0.14, 0.26], [0.15, 0.5], [-0.8, -0.16], P.sandstone)
  put([-1.28, -1.24], [0.09, 0.5], [0.12, 0.16], P.bronze)

  // the folded band: floor, roof and the cheeks that join them
  prism(solid, plan(0), 0.49, 0.54, concrete)
  prism(solid, plan(0.015), 0.482, 0.491, P.timberDeck)
  prism(solid, plan(0), 0.85, 0.905, concrete)
  prism(solid, plan(0.07), 0.838, 0.851, P.warmCeiling)
  prism(solid, plan(0.05), 0.9, 0.912, P.terraceStone)
  wall(solid, [-1.375, 0.33], [-1.375, BACK], [0.5, 0.88], 0.05, concrete)
  wall(solid, [1.375, 0.2], [1.375, BACK], [0.5, 0.88], 0.05, concrete)
  put([-1.38, 1.38], [0.54, 0.85], [BACK, BACK + 0.04], P.warmWall, { bevel: 0, glow: P.WALL_WASH })
  const line = plan(0.18).slice(1, 4)
  glazing(solid, glass, line[0], line[1], [0.54, 0.85], high ? 6 : 3)
  glazing(solid, glass, line[1], line[2], [0.54, 0.85], high ? 7 : 4)
  put([-0.6, -0.55], [0.54, 0.85], [-1.15, -0.3], P.timberDark)
  put([0.62, 0.67], [0.54, 0.85], [-1.15, -0.25], P.timberDark)
  prism(solid, plan(0.2), 0.538, 0.545, P.warmFloor)
  put([-0.35, 0.1], [0.56, 0.62], [-0.8, -0.55], P.upholstery)
  put([0.85, 1.15], [0.56, 0.64], [-0.75, -0.4], P.linen)

  // the suite on the roof, a bronze box open to the view
  put([-0.62, 0.5], [1.2, 1.245], [-1.12, -0.1], P.bronze)
  put([-0.62, 0.5], [0.905, 0.945], [-1.12, -0.2], P.bronze)
  put([-0.62, -0.28], [0.94, 1.2], [-1.12, -0.26], P.bronze)
  put([0.45, 0.5], [0.94, 1.2], [-1.12, -0.16], P.bronze)
  put([-0.28, 0.45], [0.94, 1.2], [-1.1, -1.06], P.warmWall, { bevel: 0, glow: P.WALL_WASH })
  put([-0.28, 0.45], [1.188, 1.201], [-1.1, -0.14], P.warmCeiling, { bevel: 0 })
  glazing(solid, glass, [-0.28, -0.32], [0.45, -0.32], [0.94, 1.2], 3)
  put([-0.28, 0.45], [0.94, 0.95], [-1.08, -0.32], P.warmFloor, { bevel: 0 })
  put([-0.1, 0.25], [0.945, 1.0], [-0.85, -0.5], P.linen)

  // dark reflecting pool running in under the rooms, spilling over its front lip
  put([-0.76, 1.12], [0.07, 0.165], [-0.2, 0.66], P.bronze)
  put([-0.74, 1.1], [0.16, 0.172], [-0.18, 0.65], P.poolWater, { bevel: 0 })
  put([-0.74, 1.1], [0.1, 0.171], [0.655, 0.668], P.poolSpill, { bevel: 0 })
  for (let i = 0; i < 3; i++) put([-0.62 + i * 0.16, -0.5 + i * 0.16], [0.165, 0.182], [0.1 - i * 0.02, 0.5], P.paleStone)

  // open stair from the upper floor down to the water
  const treads = high ? 9 : 5
  for (let i = 0; i < treads; i++) {
    const t = i / treads
    put([0.36 + t * 0.44, 0.42 + t * 0.44], [0.47 - t * 0.29, 0.48 - t * 0.29], [0.06, 0.2], P.timberDark, { bevel: 0 })
  }

  // sun terrace and lit path
  put([0.1, 1.36], [0.09, 0.115], [0.74, 1.2], P.paleStone)
  put([0.1, 1.36], [0.092, 0.1], [1.2, 1.206], P.lampStrip, { bevel: 0 })
  for (let i = 0; i < 4; i++) {
    const x = 0.24 + i * 0.28
    put([x, x + 0.12], [0.125, 0.145], [0.82, 1.08], P.linen)
    const back = new Matrix4().makeRotationX(0.6).setPosition(x + 0.06, 0.142, 0.83)
    put([-0.06, 0.06], [-0.008, 0.01], [-0.11, 0], P.linen, { matrix: back })
  }

  // desert garden
  put([-1.36, -0.12], [0.07, 0.13], [0.78, 1.36], P.sandstone)
  put([-1.33, -0.15], [0.125, 0.135], [0.81, 1.33], P.darkStone, { bevel: 0 })
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < (high ? 6 : 4); i++) {
      const at = new Vector3(-1.2 + i * (high ? 0.17 : 0.27) + row * 0.04, 0.15, 0.92 + row * 0.15)
      solid.add(new IcosahedronGeometry(0.04 + random() * 0.012, 1), barrelCactus, new Matrix4().setPosition(at))
    }
  }
  const agaves: [number, number, number][] = [[-1.2, 0.52, 0.15], [-0.98, 0.62, 0.1], [1.28, 0.5, 0.13], [1.3, 1.34, 0.1], [0.1, 1.33, 0.11]]
  for (const [x, z, size] of agaves) rosette(solid, new Vector3(x, 0.09, z), size, high ? 18 : 9)
  boulder(solid, new Vector3(-1.3, 0.1, 0.32), new Vector3(0.1, 0.08, 0.08), 1, P.granite, random)
  boulder(solid, new Vector3(0.62, 0.1, 1.34), new Vector3(0.11, 0.06, 0.07), 1, P.granite, random)
}
