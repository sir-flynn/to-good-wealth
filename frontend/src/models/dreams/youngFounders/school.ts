import { CylinderGeometry, Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sash } from '../../kit/buildings/litSash'
import { brick, iron, litWindow, slate } from '../../kit/finishes'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { drum, rod } from '../../kit/shapes/solids'
import { flemishGable } from './gable'

const GROUND = 0.09
const PLINTH = 0.17
const STOREY = 0.27
const EAVES = PLINTH + STOREY * 3
const BACK = -1.38
const FRONT = -0.6
const WINGS: Span[] = [[-1.36, -0.88], [0.88, 1.36]]
const WING_FRONT = -0.44
export const BAY: Span = [-0.5, 0.5]
export const BAY_FRONT = -0.36
const FLOORS = [0, 1, 2].map((floor) => PLINTH + 0.05 + floor * STOREY)

const middle = ([a, b]: Span) => (a + b) / 2

/** A brick block with a stone foot and stone bands between its storeys. */
function block(s: Sculptor, x: Span, z: Span, bevel: number): void {
  box(s, [x[0] - 0.015, x[1] + 0.015], [GROUND - 0.02, PLINTH], [z[0] - 0.01, z[1] + 0.015], P.sandstone, { bevel })
  box(s, x, [PLINTH, EAVES], z, brick)
  for (const y of [PLINTH + STOREY, PLINTH + STOREY * 2, EAVES - 0.012]) {
    box(s, [x[0] - 0.009, x[1] + 0.009], [y - 0.012, y + 0.01], [z[0] - 0.009, z[1] + 0.009], P.paleStone)
  }
}

function chimney(s: Sculptor, x: number, z: number): void {
  box(s, [x - 0.05, x + 0.05], [EAVES, EAVES + 0.44], [z - 0.035, z + 0.035], brick)
  box(s, [x - 0.06, x + 0.06], [EAVES + 0.4, EAVES + 0.43], [z - 0.045, z + 0.045], P.paleStone)
  for (const side of [-0.025, 0.025]) drum(s, [x + side, EAVES + 0.43, z], 0.017, 0.014, 0.05, 6, P.sandstone)
}

/** The bell turret on the ridge. */
function turret(s: Sculptor, y: number, z: number): void {
  box(s, [-0.09, 0.09], [y - 0.08, y + 0.07], [z - 0.09, z + 0.09], P.paleStone)
  for (const x of [-0.07, 0.07]) for (const dz of [-0.07, 0.07]) box(s, [x - 0.012, x + 0.012], [y + 0.07, y + 0.23], [z + dz - 0.012, z + dz + 0.012], P.linen)
  drum(s, [0, y + 0.1, z], 0.045, 0.025, 0.07, 10, P.bulb)
  box(s, [-0.1, 0.1], [y + 0.225, y + 0.25], [z - 0.1, z + 0.1], P.paleStone)
  drum(s, [0, y + 0.25, z], 0.125, 0.004, 0.3, 4, slate)
  rod(s, [0, y + 0.54, z], [0, y + 0.64, z], 0.005, iron)
}

/** A great round window in a gable. */
function oculus(s: Sculptor, y: number, z: number, r: number, sides: number): void {
  const disc = (radius: number, depth: number) => new CylinderGeometry(radius, radius, depth, sides).rotateX(Math.PI / 2)
  s.add(disc(r + 0.022, 0.02), P.paleStone, new Matrix4().setPosition(0, y, z))
  s.add(disc(r, 0.03), litWindow, new Matrix4().setPosition(0, y, z))
  for (const [w, h] of [[r, 0.005], [0.005, r]]) box(s, [-w, w], [y - h, y + h], [z, z + 0.02], P.linen)
}

/** A Manchester board school: three storeys of brick, corner pavilions and Flemish gables. */
export function school(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const bevel = high ? 0.006 : 0
  block(s, [-1.3, 1.3], [BACK + 0.04, FRONT], bevel)
  for (const wing of WINGS) block(s, wing, [BACK, WING_FRONT], bevel)
  block(s, BAY, [-0.9, BAY_FRONT], bevel)

  const spine = (BACK + 0.04 + FRONT) / 2
  extrude(s, pitched(spine, 0.42, EAVES, EAVES + 0.32, 0.022), 'x', [-1.28, 1.28], slate)
  box(s, [-1.28, 1.28], [EAVES + 0.32, EAVES + 0.352], [spine - 0.013, spine + 0.013], P.sandstone)
  for (const wing of WINGS) {
    extrude(s, pitched(middle(wing), 0.25, EAVES, EAVES + 0.29, 0.02), 'z', [BACK, WING_FRONT - 0.02], slate)
    flemishGable(s, detail, [middle(wing), EAVES, WING_FRONT], 0.24, 0.42)
    flemishGable(s, detail, [middle(wing), EAVES, BACK + 0.02], 0.24, 0.42)
    for (const x of wing) chimney(s, x > 0 ? x - 0.07 + (x < 1 ? 0.14 : 0) : x + 0.07 - (x > -1 ? 0.14 : 0), spine + 0.02)
  }
  extrude(s, pitched(0, 0.5, EAVES, EAVES + 0.31, 0.022), 'z', [spine, BAY_FRONT - 0.02], slate)
  flemishGable(s, detail, [0, EAVES, BAY_FRONT], 0.49, 0.58)
  oculus(s, EAVES + 0.2, BAY_FRONT + 0.012, 0.11, high ? 24 : 10)
  turret(s, EAVES + 0.35, spine)

  let window = 0
  const dim = () => (window++ * 7) % 5 === 0
  for (const y of FLOORS) {
    for (const wing of WINGS) {
      sash(s, detail, { at: [middle(wing), y, WING_FRONT], width: 0.3, height: 0.17, dim: dim() })
      sash(s, detail, { at: [middle(wing), y, BACK], yaw: Math.PI, width: 0.28, height: 0.17, dim: dim() })
      const side = Math.sign(wing[0])
      for (const z of [-1.18, -0.91, -0.64]) {
        sash(s, detail, { at: [side * 1.36, y, z], yaw: side * (Math.PI / 2), width: 0.13, height: 0.17, lights: 2, dim: dim() })
      }
      sash(s, detail, { at: [side * 0.69, y, FRONT], width: 0.26, height: 0.17, dim: dim() })
    }
    for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) sash(s, detail, { at: [x, y, BACK + 0.04], yaw: Math.PI, width: 0.22, height: 0.17, dim: dim() })
  }
}
