import { Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { BoxOptions, Span } from '../sculpt/box'
import type { Finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import { boulder } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { joshuaTree, rosette } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'

const HALF = 1.4
const DEPTH = 0.2
const FLOOR = 0.25
const TOP = 0.68
const GROUND = 0.1

const ROCKS: [x: number, y: number, z: number, sx: number, sy: number, sz: number][] = [
  [0.95, 0.3, -0.95, 0.42, 0.42, 0.34], [0.5, 0.22, -1.12, 0.34, 0.3, 0.26], [1.22, 0.24, -0.55, 0.22, 0.26, 0.24],
  [0.86, 0.72, -0.98, 0.27, 0.22, 0.24], [0.1, 0.16, -1.15, 0.24, 0.18, 0.2], [1.12, 0.62, -1.1, 0.2, 0.18, 0.2],
  [-0.62, 0.12, 0.62, 0.26, 0.17, 0.19], [-0.34, 0.12, 0.82, 0.14, 0.1, 0.12], [1.1, 0.12, 0.75, 0.2, 0.13, 0.16],
  [0.86, 0.1, 0.98, 0.11, 0.08, 0.09], [-1.2, 0.1, -0.7, 0.18, 0.13, 0.15], [0.95, 0.11, 0.06, 0.16, 0.12, 0.13],
  [-0.96, 0.1, 0.98, 0.1, 0.07, 0.09], [-0.7, 0.13, -1.05, 0.17, 0.13, 0.14],
]

/** The mirrored house near Joshua Tree: one long reflective bar resting among boulders, lifted on columns at its far end. */
export const buildInvisibleHouse: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(97)
  const turn = new Matrix4().makeRotationY(0.16)
  const put = (x: Span, y: Span, z: Span, material: Finish, options?: BoxOptions) => box(solid, x, y, z, material, { matrix: turn, ...options })

  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.06, GROUND], [-1.42, 1.42], P.desertSand)

  // the bar itself: mirror on every long face, dark seams between panels
  const panels = high ? 14 : 8
  for (let i = 0; i < panels; i++) {
    const x0 = -HALF + (i * 2 * HALF) / panels
    put([x0 + 0.003, x0 + (2 * HALF) / panels - 0.003], [FLOOR, TOP - 0.012], [-DEPTH, DEPTH], P.mirror, { glow: [0, 1] })
  }
  put([-HALF + 0.01, HALF - 0.01], [FLOOR - 0.005, TOP - 0.02], [-DEPTH + 0.006, DEPTH - 0.006], P.bronze)
  put([-HALF, HALF], [TOP - 0.012, TOP], [-DEPTH - 0.004, DEPTH + 0.004], P.bronze)
  put([-HALF + 0.03, HALF - 0.03], [TOP - 0.01, TOP + 0.004], [-DEPTH + 0.03, DEPTH - 0.03], P.terraceStone)
  put([-HALF, HALF], [FLOOR - 0.022, FLOOR], [-DEPTH, DEPTH], P.paleStone)
  put([-HALF, HALF], [FLOOR - 0.03, FLOOR - 0.022], [DEPTH - 0.03, DEPTH - 0.01], P.lampStrip)

  // the end wall slides open on to a small deck
  put([-HALF - 0.008, -HALF + 0.002], [FLOOR + 0.01, FLOOR + 0.28], [-DEPTH + 0.03, DEPTH - 0.03], P.warmWall, { glow: P.WALL_WASH })
  for (const z of [-0.17, -0.057, 0.057, 0.17]) put([-HALF - 0.014, -HALF], [FLOOR, FLOOR + 0.29], [z - 0.005, z + 0.005], P.bronze)
  // and a run of the front stands open to the pool room
  put([-0.62, -0.02], [FLOOR + 0.01, FLOOR + 0.28], [DEPTH - 0.004, DEPTH + 0.004], P.warmWall, { glow: P.WALL_WASH })
  put([-0.56, -0.36], [FLOOR + 0.01, FLOOR + 0.06], [DEPTH, DEPTH + 0.006], P.upholstery)
  put([-0.22, -0.16], [FLOOR + 0.01, FLOOR + 0.13], [DEPTH, DEPTH + 0.006], P.timberDark)
  for (let i = 0; i <= 4; i++) put([-0.625 + i * 0.15, -0.615 + i * 0.15], [FLOOR, FLOOR + 0.29], [DEPTH, DEPTH + 0.01], P.bronze)

  for (const x of [0.1, 0.6, 1.1]) for (const z of [-0.12, 0.12]) put([x - 0.025, x + 0.025], [0.06, FLOOR], [z - 0.025, z + 0.025], P.paleStone)
  put([-HALF, -0.15], [0.08, FLOOR - 0.02], [-0.17, 0.17], P.paleStone)
  put([-0.75, 0.1], [0.08, 0.16], [0.18, 0.36], P.litPaving)
  put([-0.7, 0.05], [0.08, 0.2], [0.18, 0.28], P.litPaving)

  for (const [x, y, z, sx, sy, sz] of ROCKS) {
    boulder(solid, new Vector3(x, y, z), new Vector3(sx, sy, sz), high ? (sx > 0.21 ? 3 : 2) : 1, P.granite, random)
  }
  const spikes = high ? 26 : 12
  joshuaTree(solid, new Vector3(0.42, GROUND, 0.92), 0.78, spikes, random)
  joshuaTree(solid, new Vector3(-1.12, GROUND, 0.62), 0.55, spikes, random)
  joshuaTree(solid, new Vector3(-0.95, GROUND, -1.08), 0.9, spikes, random)
  const yuccas: [number, number, number][] = [[0.0, 1.2, 0.13], [-0.75, 1.15, 0.1], [1.25, 1.2, 0.12], [-0.1, 0.55, 0.09], [0.7, 0.55, 0.1]]
  for (const [x, z, size] of yuccas) rosette(solid, new Vector3(x, GROUND, z), size, high ? 18 : 9)
}
