import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { festoon, lantern } from '../kit/dressing/lights'
import { brick, iron, litWindow } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { tree } from '../kit/plants/loose'
import { rod } from '../kit/shapes/solids'
import { priceBoard, tradingRing } from './youngFounders/exchange'
import { stall, STALLS, visitorsTalk } from './youngFounders/market'
import { BAY_FRONT, school } from './youngFounders/school'

const YARD = 0.09

/** The young founders school, Manchester: a brick board school whose yard holds a market and a working exchange. */
export const buildYoungFounders: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(53)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.43, 1.43], [0.06, YARD], [-1.43, 1.43], P.terraceStone)
  box(solid, [-0.16, 0.16], [YARD, YARD + 0.004], [0.5, 1.43], P.paleStone)

  school(solid, detail)

  // the exchange hall doors, and the board above them
  box(solid, [-0.3, 0.3], [0.17, 0.4], [BAY_FRONT, BAY_FRONT + 0.006], litWindow)
  for (let i = 0; i <= 6; i++) box(solid, [-0.304 + i * 0.1, -0.296 + i * 0.1], [0.17, 0.4], [BAY_FRONT, BAY_FRONT + 0.014], iron)
  box(solid, [-0.34, 0.34], [0.4, 0.425], [BAY_FRONT, BAY_FRONT + 0.03], P.paleStone)
  for (let i = 0; i < 3; i++) box(solid, [-0.36, 0.36], [YARD, 0.17 - i * 0.027], [BAY_FRONT, BAY_FRONT + 0.05 + i * 0.045], P.paleStone)
  placed(solid, stand([0, 0.475, BAY_FRONT + 0.006]), (p) => priceBoard(p, detail))
  placed(solid, stand([0, YARD, 0.32]), (p) => tradingRing(p, detail))

  STALLS.forEach(([at, yaw, kind, cloth], i) => stall(solid, detail, at, yaw, kind, cloth, i))
  placed(solid, stand([0.62, YARD, 1.12], { yaw: -0.25 }), (p) => visitorsTalk(p, detail))

  // shoppers between the stalls
  const shoppers: [number, number, number][] = [[-0.82, 0.2, -2.2], [-0.76, 0.66, -1.7], [0.84, 0.24, 2.1], [0.78, 0.6, 1.5], [-0.5, 1.32, -2.9], [-0.68, 1.36, 3.0]]
  shoppers.slice(0, high ? 6 : 3).forEach(([x, z, yaw], i) =>
    person(solid, detail, { at: [x, YARD, z], height: i % 2 ? 0.145 : 0.175, yaw, top: [P.linen, P.upholstery, P.plaster][i % 3], kind: i + 1 }))

  // yard wall with its railings, open at the front gate
  for (const side of [-1, 1]) {
    box(solid, [side * 1.41 - 0.02, side * 1.41 + 0.02], [YARD, YARD + 0.09], [-0.34, 1.42], brick)
    box(solid, [side * 1.41 - 0.026, side * 1.41 + 0.026], [YARD + 0.09, YARD + 0.105], [-0.34, 1.42], P.paleStone)
    const bars = high ? 20 : 8
    for (let i = 0; i <= bars; i++) {
      const z = -0.32 + (i * 1.7) / bars
      rod(solid, [side * 1.41, YARD + 0.1, z], [side * 1.41, YARD + 0.2, z], 0.004, iron, 3)
    }
    box(solid, [side * 1.41 - 0.005, side * 1.41 + 0.005], [YARD + 0.18, YARD + 0.188], [-0.33, 1.4], iron)
    tree(solid, [side * 1.2, YARD, 1.2], 0.5, detail, random)
  }
  const posts: [number, number][] = [[-0.62, 0.02], [0.62, 0.02], [-0.55, 0.8], [0.5, 0.78]]
  for (const [x, z] of posts) rod(solid, [x, YARD, z], [x, 0.56, z], 0.008, iron)
  const lamps = high ? 9 : 5
  festoon(solid, [-0.62, 0.55, 0.02], [-0.55, 0.55, 0.8], 0.05, lamps, detail)
  festoon(solid, [0.62, 0.55, 0.02], [0.5, 0.55, 0.78], 0.05, lamps, detail)
  festoon(solid, [-0.55, 0.55, 0.8], [0.5, 0.55, 0.78], 0.07, lamps + 2, detail)
  for (const x of [-0.24, 0.24]) lantern(solid, [x, YARD, 1.36], 0.16)
}
