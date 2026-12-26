import { Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { CLOTHS, ochreCloth, paper, plumCloth } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const CHILD = 0.125

/** The great timber bear that children climb outside Dokk1. */
export function bear(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const smooth = high ? 2 : 1
  ball(s, [0, 0.15, 0], [0.115, 0.16, 0.105], smooth, P.timberDeck)
  ball(s, [0, 0.14, 0.05], [0.08, 0.11, 0.07], smooth, P.teak)
  ball(s, [0, 0.35, 0.02], [0.078, 0.074, 0.074], smooth, P.timberDeck)
  ball(s, [0, 0.33, 0.085], [0.037, 0.03, 0.035], high ? 1 : 0, P.teak)
  ball(s, [0, 0.342, 0.118], [0.013, 0.01, 0.008], 0, P.bronze)
  for (const side of [-1, 1]) {
    ball(s, [side * 0.058, 0.41, 0.01], [0.026, 0.028, 0.014], high ? 1 : 0, P.timberDark)
    ball(s, [side * 0.03, 0.367, 0.083], 0.008, 0, P.bronze)
    ball(s, [side * 0.115, 0.2, 0.05], [0.032, 0.085, 0.035], high ? 1 : 0, P.timberDark)
    ball(s, [side * 0.075, 0.04, 0.12], [0.042, 0.04, 0.075], high ? 1 : 0, P.timberDark)
  }
}

function smallChair(s: Sculptor, at: Point, yaw: number, colour: number): void {
  const cloth = CLOTHS[colour % 6]
  placed(s, stand(at, { yaw }), (p) => {
    for (const x of [-0.02, 0.02]) for (const z of [-0.02, 0.02]) box(p, [x - 0.003, x + 0.003], [0, 0.036], [z - 0.003, z + 0.003], P.timberDeck)
    box(p, [-0.026, 0.026], [0.036, 0.043], [-0.026, 0.026], cloth)
    box(p, [-0.026, 0.026], [0.055, 0.09], [-0.028, -0.022], cloth)
  })
}

/** Paint: a low round table with small chairs, two easels, and what missed the paper. */
export function paintingCorner(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const random = seeded(12)
  for (let i = 0; i < (high ? 9 : 5); i++) {
    const [x, z, r] = [random() * 0.8 - 0.4, random() * 0.34 - 0.17, 0.018 + random() * 0.03]
    const spill = Array.from({ length: 9 }, (_, k): PlanPoint => {
      const a = (k / 9) * Math.PI * 2
      const reach = r * (0.75 + random() * 0.5)
      return [x + Math.cos(a) * reach, z + Math.sin(a) * reach]
    })
    prism(s, spill, 0, 0.0015 + i * 0.0003, CLOTHS[i % 6])
  }
  drum(s, [-0.17, 0, 0], 0.012, 0.012, 0.06, 6, P.timberDeck)
  drum(s, [-0.17, 0.06, 0], 0.1, 0.1, 0.009, high ? 18 : 9, P.linen)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3
    const seat: Point = [-0.17 + Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15]
    smallChair(s, seat, a + Math.PI, i)
    if (i % 2 === 0) person(s, detail, { at: [seat[0], 0.044, seat[2]], height: CHILD, yaw: a + Math.PI, top: CLOTHS[(i + 2) % 6], kind: i, sitting: true, reaching: true })
    drum(s, [-0.17 + Math.sin(a) * 0.05, 0.069, Math.cos(a) * 0.05], 0.009, 0.009, 0.014, 6, CLOTHS[i])
  }
  for (const [i, x] of [0.12, 0.33].entries()) {
    placed(s, stand([x, 0, -0.06], { yaw: 0.35 - i * 0.5 }), (p) => {
      for (const side of [-1, 1]) rod(p, [side * 0.05, 0, 0.02], [side * 0.012, 0.19, -0.012], 0.005, P.timberDeck, 4)
      rod(p, [0, 0, -0.07], [0, 0.18, -0.014], 0.005, P.timberDeck, 4)
      const lean = new Matrix4().makeRotationX(-0.16).setPosition(0, 0.066, 0.022)
      box(p, [-0.056, 0.056], [0, 0.1], [-0.004, 0], paper, { matrix: lean })
      const daub = (x0: number, x1: number, y0: number, y1: number, colour: number) => box(p, [x0, x1], [y0, y1], [0, 0.002], CLOTHS[colour], { matrix: lean })
      daub(-0.045, 0.045, 0.012, 0.034, i ? 2 : 4)
      daub(i ? -0.02 : 0.005, i ? 0.026 : 0.034, 0.034, 0.066, i ? 1 : 0)
      daub(-0.038, -0.018, 0.066, 0.086, 3)
      person(p, detail, { at: [0.045, 0, 0.085], height: CHILD, yaw: Math.PI, top: i ? ochreCloth : plumCloth, kind: i + 1, reaching: true })
    })
  }
}

/** Readers scattered over the great stair, each step `rise` high and `going` deep, the top step at z = 0. */
export function stairReaders(s: Sculptor, detail: Detail, rise: number, going: number): void {
  const seats: [x: number, step: number, colour: number][] = [
    [-0.42, 2, 1], [-0.3, 2, 3], [0.18, 1, 0], [0.02, 4, 4], [-0.12, 4, 5], [0.44, 3, 2], [-0.56, 5, 0], [0.32, 6, 1],
  ]
  for (const [i, [x, step, colour]] of seats.slice(0, detail === 'high' ? 8 : 5).entries()) {
    const y = -step * rise
    const z = (step - 0.45) * going
    const yaw = (i % 3) * 0.25 - 0.25
    box(s, [x - 0.036, x + 0.036], [y, y + 0.012], [z - 0.034, z + 0.03], CLOTHS[(colour + 2) % 6], { bevel: 0.004 })
    person(s, detail, { at: [x, y + 0.012, z], height: CHILD + (i % 2) * 0.012, yaw, top: CLOTHS[colour], kind: i, sitting: true, reaching: true })
    placed(s, stand([x, y + 0.045, z], { yaw }), (p) => {
      for (const side of [-1, 1]) {
        const half = new Matrix4().makeRotationZ(side * 0.45).setPosition(0, 0, 0.042)
        box(p, side < 0 ? [-0.024, 0] : [0, 0.024], [0, 0.003], [-0.014, 0.014], paper, { matrix: half })
      }
    })
  }
}

/** Lit rooms behind glass under the deck, along the wall between two plan points with its face to the right hand side. */
export function undercroft(s: Sculptor, from: PlanPoint, to: PlanPoint, floor: number, height: number, detail: Detail): void {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dz)
  const width = length - 0.14
  const [outX, outZ] = [-dz / length, dx / length]
  const middle: Point = [(from[0] + to[0]) / 2 + outX * 0.003, floor, (from[1] + to[1]) / 2 + outZ * 0.003]
  placed(s, stand(middle, { yaw: Math.atan2(outX, outZ) }), (p) => {
    panel(p, [-width / 2, width / 2], [0, height], 0, P.warmWall)
    const bays = Math.round(width / (detail === 'high' ? 0.1 : 0.25))
    for (let i = 0; i <= bays; i++) box(p, [-width / 2 + (i * width) / bays - 0.004, -width / 2 + (i * width) / bays + 0.004], [0, height], [0, 0.01], P.bronze)
  })
}

