import { CylinderGeometry, Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish, PATTERN } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { iron, litWindow, slate, steel, straw } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const boards = finish('#8d4f4a', 0.85, { pattern: PATTERN.timber })
const strawFloor = finish('#bd9a66', 0.95, { glow: 0.45 })
const HALF = 0.36
const DEEP = 0.36
const EAVES = 0.4
const RIDGE = 0.7

export function strawBale(s: Sculptor, detail: Detail, at: Point, yaw: number): void {
  placed(s, stand(at, { yaw }), (p) => {
    box(p, [-0.055, 0.055], [0, 0.05], [-0.032, 0.032], straw, { bevel: detail === 'high' ? 0.006 : 0 })
    if (detail === 'high') for (const x of [-0.025, 0.025]) box(p, [x - 0.002, x + 0.002], [-0.0005, 0.0508], [-0.0328, 0.0328], P.timberDark)
  })
}

export function milkChurn(s: Sculptor, at: Point): void {
  const [x, y, z] = at
  drum(s, at, 0.024, 0.024, 0.05, 8, steel)
  drum(s, [x, y + 0.05, z], 0.024, 0.013, 0.014, 8, steel)
  drum(s, [x, y + 0.064, z], 0.017, 0.017, 0.012, 8, steel)
}

/** The barn: red boards, white trim, doors thrown open on the straw. Its doors face +z. */
export function barn(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  box(s, [-HALF - 0.01, HALF + 0.01], [-0.01, 0.045], [-DEEP - 0.01, DEEP + 0.01], P.sandstone)
  const doors = 0.17
  const head = 0.32
  // walls stand clear of one another so that the inside can be seen
  for (const side of [-1, 1]) box(s, side < 0 ? [-HALF, -HALF + 0.02] : [HALF - 0.02, HALF], [0.04, EAVES], [-DEEP, DEEP], boards)
  extrude(s, [[-HALF, 0.04], [HALF, 0.04], [HALF, EAVES], [0, RIDGE], [-HALF, EAVES]], 'z', [-DEEP, -DEEP + 0.02], boards)
  extrude(s, [[-HALF, 0.04], [-doors, 0.04], [-doors, head], [doors, head], [doors, 0.04], [HALF, 0.04], [HALF, EAVES], [0, RIDGE], [-HALF, EAVES]], 'z', [DEEP - 0.02, DEEP], boards)
  extrude(s, pitched(0, HALF + 0.05, EAVES - 0.035, RIDGE, 0.02), 'z', [-DEEP - 0.05, DEEP + 0.06], slate)
  box(s, [-0.014, 0.014], [RIDGE + 0.012, RIDGE + 0.03], [-DEEP - 0.05, DEEP + 0.06], steel)
  const ribs = high ? 17 : 7
  for (let i = 0; i <= ribs; i++) {
    const z = -DEEP - 0.045 + (i * (DEEP * 2 + 0.1)) / ribs
    for (const side of [-1, 1]) rod(s, [side * (HALF + 0.05), EAVES - 0.013, z], [0, RIDGE + 0.022, z], 0.004, steel, 3)
  }

  // white trim, corner boards, and the loft door with its hoist
  const front = DEEP + 0.008
  for (const x of [-HALF, HALF - 0.022]) box(s, [x, x + 0.022], [0.04, EAVES], [DEEP - 0.01, front], P.linen)
  box(s, [-doors - 0.02, doors + 0.02], [head, head + 0.02], [DEEP - 0.01, front + 0.004], P.linen)
  for (const side of [-1, 1]) {
    box(s, side < 0 ? [-doors - 0.02, -doors] : [doors, doors + 0.02], [0.04, head], [DEEP - 0.01, front], P.linen)
    rod(s, [side * (HALF + 0.045), EAVES - 0.018, DEEP + 0.062], [0, RIDGE + 0.012, DEEP + 0.062], 0.011, P.linen, 4)
  }
  panel(s, [-0.055, 0.055], [0.41, 0.53], front - 0.004, litWindow)
  for (const x of [-0.065, 0.055]) box(s, [x, x + 0.01], [0.4, 0.54], [DEEP, front], P.linen)
  for (const y of [0.4, 0.53]) box(s, [-0.065, 0.065], [y, y + 0.01], [DEEP, front], P.linen)
  box(s, [-0.008, 0.008], [0.585, 0.6], [DEEP, DEEP + 0.13], P.timberDark)
  rod(s, [0, 0.588, DEEP + 0.115], [0, 0.47, DEEP + 0.115], 0.0025, iron, 3)
  strawBale(s, detail, [0, 0.42, DEEP + 0.115], 0.3)

  // each door swung wide, braced with a cross
  for (const side of [-1, 1]) {
    placed(s, stand([side * (doors + 0.004), 0.05, DEEP + 0.012], { yaw: side * -0.35 }), (p) => {
      const [x0, x1] = side < 0 ? [-0.165, 0] : [0, 0.165]
      box(p, [x0, x1], [0, head - 0.055], [0, 0.012], boards)
      for (const y of [0, head - 0.075]) box(p, [x0, x1], [y, y + 0.02], [0.012, 0.018], P.linen)
      for (const x of [x0, x1 - 0.018]) box(p, [x, x + 0.018], [0, head - 0.055], [0.012, 0.018], P.linen)
      rod(p, [x0 + 0.01, 0.01, 0.013], [x1 - 0.01, head - 0.065, 0.013], 0.007, P.linen, 4)
      rod(p, [x1 - 0.01, 0.01, 0.013], [x0 + 0.01, head - 0.065, 0.013], 0.007, P.linen, 4)
    })
  }

  // lamplight and straw inside
  box(s, [-HALF + 0.02, HALF - 0.02], [0.04, 0.05], [-DEEP + 0.02, DEEP - 0.02], strawFloor)
  box(s, [-HALF + 0.022, HALF - 0.022], [0.05, 0.42], [-DEEP + 0.02, -DEEP + 0.03], P.warmWall)
  ball(s, [0, 0.36, 0.2], 0.018, high ? 1 : 0, P.bulb)
  const stack: [number, number, number][] = [[-0.1, 0.05, 0.1], [0.02, 0.05, 0.08], [0.14, 0.05, 0.1], [-0.05, 0.1, 0.09], [0.08, 0.1, 0.09], [0.01, 0.15, 0.09]]
  for (const [i, at] of stack.slice(0, high ? 6 : 3).entries()) strawBale(s, detail, at, i % 2 ? 0.1 : -0.06)
  for (const z of [-0.18, 0.12]) {
    const wall = new Matrix4().makeRotationY(Math.PI / 2)
    box(s, [z - 0.045, z + 0.045], [0.18, 0.28], [HALF - 0.004, HALF + 0.004], litWindow, { matrix: wall })
    box(s, [z - 0.055, z + 0.055], [0.168, 0.18], [HALF - 0.004, HALF + 0.012], P.linen, { matrix: wall })
    box(s, [z - 0.003, z + 0.003], [0.18, 0.28], [HALF, HALF + 0.007], P.linen, { matrix: wall })
  }
  weathervane(s, RIDGE + 0.03)
}

function weathervane(s: Sculptor, y: number): void {
  rod(s, [0, y, 0.1], [0, y + 0.15, 0.1], 0.004, iron)
  for (const [x, z] of [[0.035, 0], [0, 0.035]]) rod(s, [-x, y + 0.07, 0.1 - z], [x, y + 0.07, 0.1 + z], 0.003, iron, 3)
  s.add(new CylinderGeometry(0.03, 0.03, 0.004, 9, 1, false, 0, Math.PI).rotateX(Math.PI / 2), iron, new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(0, y + 0.155, 0.1))
  ball(s, [0.03, y + 0.18, 0.1], 0.011, 0, iron)
  ball(s, [-0.034, y + 0.172, 0.1], [0.012, 0.024, 0.003], 0, iron)
}
