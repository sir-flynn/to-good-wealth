import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { glazing } from '../../sculpt/wall'
import { aluminium, darkMetal, highWindow, seam } from './finishes'

const [LEFT, RIGHT, BACK, FRONT] = [-1.42, 1.42, -1.42, -0.7]
const VALLEY = 0.55
const BAY = 1.96


/** The roof rolls from bay to bay like a slow wave, as Farnborough's does. */
const roofAt = (x: number) => 0.8 + 0.13 * Math.cos((2 * Math.PI * (x - VALLEY)) / BAY + Math.PI)
const across = (u: number) => LEFT + (RIGHT - LEFT) * u

function roof(s: Sculptor, high: boolean): void {
  const pieces = high ? 36 : 18
  const [back, front] = [BACK, FRONT + 0.06]
  sheet(s, 1, pieces, (u, v) => new Vector3(across(v), roofAt(across(v)) + 0.03, front + (back - front) * u), aluminium)
  sheet(s, 1, pieces, (u, v) => new Vector3(across(v), roofAt(across(v)), back + (front - back) * u), darkMetal, true)
  for (const [z, flip] of [[front, true], [back, false]] as const) {
    sheet(s, 1, pieces, (u, v) => new Vector3(across(v), roofAt(across(v)) + 0.03 * u, z), seam, flip)
  }
  const seams = high ? 30 : 14
  for (let i = 0; i <= seams; i++) {
    const x = across(0.004 + 0.992 * (i / seams))
    const y = roofAt(x) + 0.031
    box(s, [x - 0.003, x + 0.003], [y - 0.004, y + 0.007], [back + 0.005, front - 0.005], seam)
  }
}

/** The arched lattice that carries the front edge of the roof. */
function truss(s: Sculptor, z: number, high: boolean): void {
  const pieces = high ? 30 : 14
  const top = (i: number) => new Vector3(across(i / pieces), roofAt(across(i / pieces)) - 0.004, z)
  const bottom = (i: number) => top(i).add(new Vector3(0, -0.055, 0))
  for (let i = 0; i < pieces; i++) {
    limb(s, bottom(i), bottom(i + 1), 0.006, 0.006, 4, darkMetal)
    limb(s, i % 2 ? top(i) : bottom(i), i % 2 ? bottom(i + 1) : top(i + 1), 0.004, 0.004, 3, darkMetal)
  }
}

function lounge(s: Sculptor, glass: Sculptor, ground: number, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => box(s, x, y, z, finish, options)
  const [x0, x1] = [VALLEY + 0.05, RIGHT - 0.03]
  const upper = ground + 0.3
  const front = FRONT - 0.03
  for (const floor of [ground, upper]) {
    const top = floor === ground ? upper - 0.03 : upper + 0.27
    put([x0, x1], [floor, floor + 0.012], [BACK + 0.04, front], P.warmFloor)
    put([x0, x1], [top - 0.01, top], [BACK + 0.04, front], P.warmCeiling)
    put([x0, x1], [floor, top], [BACK + 0.04, BACK + 0.05], P.warmWall, { glow: P.WALL_WASH })
    glazing(s, glass, [x0, front], [x1, front], [floor, top], high ? 6 : 4, 0.01)
    glazing(s, glass, [x1, front], [x1, BACK + 0.04], [floor, top], high ? 4 : 3, 0.01)
    put([x0 + 0.1, x0 + 0.36], [floor + 0.03, floor + 0.07], [-1.05, -0.94], P.upholstery)
    put([x0 + 0.1, x0 + 0.36], [floor + 0.07, floor + 0.12], [-1.05, -1.02], P.upholstery)
    put([x0 + 0.5, x0 + 0.6], [floor + 0.012, floor + 0.06], [-0.9, -0.8], P.timberDark)
    put([x0 + 0.62, x0 + 0.74], [floor + 0.03, floor + 0.075], [-1.1, -0.98], P.linen)
  }
  put([x0 - 0.01, x1 + 0.02], [upper - 0.03, upper], [BACK + 0.02, front + 0.05], P.plaster)
  put([x0 - 0.01, x1 + 0.02], [upper + 0.27, upper + 0.295], [BACK + 0.02, front + 0.05], P.plaster)
}

/** A cutaway hangar: one arched bay lit and ready, and the glazed lounge under the start of the next. */
export function hangar(s: Sculptor, glass: Sculptor, ground: number, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => box(s, x, y, z, finish, options)
  roof(s, high)
  truss(s, FRONT + 0.03, high)
  const pieces = high ? 24 : 12
  // rear wall, warm inside and metal outside, cut to the wave of the roof
  sheet(s, 1, pieces, (u, v) => new Vector3(across(v), ground + (roofAt(across(v)) - ground) * u, BACK + 0.012), P.warmWall, true)
  sheet(s, 1, pieces, (u, v) => new Vector3(across(v), ground + (roofAt(across(v)) - ground) * u, BACK), aluminium)
  put([LEFT, LEFT + 0.03], [ground, roofAt(LEFT)], [BACK, FRONT], aluminium)
  put([VALLEY - 0.015, VALLEY + 0.04], [ground, roofAt(VALLEY)], [BACK, FRONT], aluminium)
  put([LEFT + 0.03, VALLEY - 0.015], [ground - 0.01, ground + 0.004], [BACK + 0.012, FRONT], P.warmFloor)
  for (const x of [-1.1, -0.65, -0.2, 0.25]) {
    put([x - 0.02, x + 0.02], [roofAt(x) - 0.035, roofAt(x) - 0.022], [BACK + 0.08, FRONT - 0.08], P.bulb)
  }
  for (const x of [LEFT + 0.015, VALLEY + 0.012]) put([x - 0.014, x + 0.014], [ground, roofAt(x)], [FRONT, FRONT + 0.04], darkMetal)

  // the street side: ribbed cladding, a band of high windows and a way in
  const ribs = high ? 28 : 13
  for (let i = 1; i < ribs; i++) {
    const x = across(i / ribs)
    put([x - 0.004, x + 0.004], [ground, roofAt(x)], [BACK - 0.007, BACK], seam)
  }
  put([LEFT + 0.12, VALLEY - 0.12], [ground + 0.36, ground + 0.45], [BACK - 0.01, BACK], highWindow)
  for (const y of [0.12, 0.42]) put([VALLEY + 0.15, RIGHT - 0.12], [ground + y, ground + y + 0.11], [BACK - 0.01, BACK], highWindow)
  put([-0.6, -0.48], [ground, ground + 0.15], [BACK - 0.012, BACK], darkMetal)

  // the great doors, slid back into a stack at the left
  for (let i = 0; i < 3; i++) {
    const x = LEFT + 0.04 + i * 0.05
    put([x, x + 0.19], [ground + 0.01, ground + 0.52], [FRONT + 0.005 + i * 0.013, FRONT + 0.013 + i * 0.013], i % 2 ? seam : aluminium)
  }
  // workbench, tool chests and a little tug
  put([-1.2, -0.75], [ground + 0.07, ground + 0.085], [-1.38, -1.28], P.timberDeck)
  for (const x of [-1.18, -0.98, -0.79]) put([x, x + 0.02], [ground, ground + 0.07], [-1.37, -1.29], darkMetal)
  for (const x of [-0.6, -0.45, 0.32]) put([x, x + 0.12], [ground + 0.01, ground + 0.13], [-1.37, -1.29], P.upholstery, { bevel: 0.006 })
  lounge(s, glass, ground, high)
}
