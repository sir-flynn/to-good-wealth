import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, CLOTHS, iron, ochreCloth, paper, plumCloth, sageCloth, slateBlue, straw } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const chalkboard = finish('#4a5a5e', 0.9)
const screen = finish('#e6cfc0', 0.5, { glow: 0.9 })

/** An agaseke, the peace basket: a round woven body under a tall pointed lid. */
export function peaceBasket(s: Sculptor, [x, y, z]: Point, size: number, band: number, detail: Detail): void {
  const sides = detail === 'high' ? 10 : 5
  drum(s, [x, y, z], size * 0.42, size * 0.55, size * 0.32, sides, straw)
  drum(s, [x, y + size * 0.32, z], size * 0.55, size * 0.5, size * 0.34, sides, CLOTHS[band % 6])
  drum(s, [x, y + size * 0.66, z], size * 0.5, size * 0.42, size * 0.1, sides, straw)
  drum(s, [x, y + size * 0.76, z], size * 0.54, 0.001, size * 0.85, sides, straw)
}

/** The long table where people with ideas sit across from people who have already made the mistakes. */
export function mentorTable(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const bevel = high ? 0.004 : 0
  box(s, [-0.42, 0.42], [0.066, 0.076], [-0.065, 0.065], P.timberDeck, { bevel })
  for (const x of [-0.38, 0.38]) for (const z of [-0.05, 0.05]) box(s, [x - 0.007, x + 0.007], [0, 0.066], [z - 0.007, z + 0.007], P.timberDark)
  for (const z of [-0.12, 0.12]) {
    box(s, [-0.4, 0.4], [0.04, 0.048], [z - 0.024, z + 0.024], P.timberDeck)
    for (const x of [-0.34, 0.34]) box(s, [x - 0.006, x + 0.006], [0, 0.04], [z - 0.018, z + 0.018], P.timberDark)
  }
  const seats = high ? 4 : 3
  for (let i = 0; i < seats; i++) {
    const x = -0.3 + (i * 0.6) / (seats - 1)
    person(s, detail, { at: [x, 0.048, -0.125], height: 0.15, top: CLOTHS[(i * 2 + 1) % 6], kind: [4, 0, 2, 4][i], sitting: true, reaching: true })
    person(s, detail, { at: [x + 0.03, 0.048, 0.125], height: 0.155, yaw: Math.PI, top: [paper, plumCloth, P.linen, sageCloth][i], kind: [2, 1, 4, 3][i], sitting: true, reaching: i % 2 === 0 })
    if (i % 2 === 0) {
      box(s, [x - 0.022, x + 0.022], [0.076, 0.079], [-0.045, -0.015], iron)
      placed(s, stand([x, 0.078, -0.012], { yaw: Math.PI }), (p) => panel(p, [-0.022, 0.022], [0, 0.028], 0, screen))
    } else box(s, [x - 0.02, x + 0.02], [0.076, 0.078], [-0.045, -0.015], paper)
  }
  // things somebody has started to make: a model house, a lamp and a basket
  box(s, [0.06, 0.1], [0.076, 0.1], [0.0, 0.03], clayCloth)
  drum(s, [-0.1, 0.076, 0.02], 0.01, 0.01, 0.02, 6, iron)
  ball(s, [-0.1, 0.104, 0.02], 0.011, high ? 1 : 0, P.bulb)
  peaceBasket(s, [-0.36, 0.076, 0.02], 0.026, 0, detail)
}

/** A board on an easel with a plan chalked on it, and its teacher. */
export function lesson(s: Sculptor, detail: Detail): void {
  for (const x of [-0.12, 0.12]) rod(s, [x, 0, 0.012], [x * 0.9, 0.24, -0.012], 0.006, P.timberDark)
  box(s, [-0.145, 0.145], [0.085, 0.235], [0, 0.008], P.timberDeck)
  panel(s, [-0.135, 0.135], [0.095, 0.225], 0.0095, chalkboard)
  for (const [i, tall] of [0.025, 0.04, 0.035, 0.065, 0.085].entries()) panel(s, [-0.115 + i * 0.026, -0.098 + i * 0.026], [0.11, 0.11 + tall], 0.0115, i === 4 ? ochreCloth : paper)
  for (const [i, wide] of [0.08, 0.06, 0.09].entries()) panel(s, [0.03, 0.03 + wide], [0.195 - i * 0.026, 0.2 - i * 0.026], 0.0115, paper)
  person(s, detail, { at: [0.2, 0, 0.04], height: 0.17, yaw: 0.5, top: ochreCloth, legs: plumCloth, kind: 4, reaching: true })
}

/** A signpost whose arms point to other schools in other countries, and a globe to find them on. */
export function signpostAndGlobe(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  rod(s, [0, 0, 0], [0, 0.42, 0], 0.009, P.timberDark, 6)
  const arms: [number, number, typeof paper][] = [[0.36, 0.4, clayCloth], [0.31, 2.5, slateBlue], [0.26, -0.7, ochreCloth], [0.21, 3.6, sageCloth]]
  for (const [y, yaw, colour] of arms) {
    placed(s, stand([0, y, 0], { yaw }), (p) => {
      box(p, [0.005, 0.13], [0, 0.034], [-0.005, 0.005], colour)
      box(p, [0.128, 0.146], [0.009, 0.025], [-0.005, 0.005], colour)
      for (const z of [-0.0065, 0.0065]) box(p, [0.025, 0.11], [0.013, 0.021], [Math.min(z, 0), Math.max(z, 0)], paper)
    })
  }
  const centre: Point = [0.2, 0.15, 0.08]
  drum(s, [centre[0], 0, centre[2]], 0.05, 0.03, 0.05, 8, P.timberDark)
  ball(s, centre, 0.085, high ? 3 : 1, slateBlue)
  // patches of land standing just proud of the sea
  const land: Point[] = [[0.02, 0.02, 0.055], [0.03, -0.02, 0.05], [-0.05, 0.035, 0.03], [-0.045, -0.03, 0.035], [0.055, 0.045, 0.005], [0, 0.06, 0.03], [0.06, 0.0, -0.035], [-0.03, 0.03, -0.06], [0.01, -0.04, -0.05]]
  for (const [x, y, z] of land) {
    const reach = 0.048 / Math.hypot(x, y, z)
    ball(s, [centre[0] + x * reach, centre[1] + y * reach, centre[2] + z * reach], 0.042, high ? 2 : 1, sageCloth)
  }
  rod(s, [centre[0] - 0.045, centre[1] - 0.095, centre[2]], [centre[0] + 0.045, centre[1] + 0.095, centre[2]], 0.004, P.bronze)
}
