import { Matrix4, TorusGeometry } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, iron, ochreCloth, plumCloth, slateBlue, straw } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { ball, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'
import { peaceBasket } from './workshop'

/** The first businesses: a stand of baskets and cloth under a papyrus shade. */
export function basketStand(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  for (const x of [-0.24, 0.24]) for (const z of [-0.12, 0.12]) rod(s, [x, 0, z], [x, z > 0 ? 0.27 : 0.32, z], 0.007, P.timberDeck)
  const reeds = high ? 22 : 9
  for (let i = 0; i < reeds; i++) {
    const x = -0.28 + (i * 0.56) / (reeds - 1)
    const wide = high ? 0.011 : 0.026
    const tilt = new Matrix4().makeRotationX(0.2).setPosition(x, 0.305, 0)
    box(s, [-wide, wide], [0, 0.007], [-0.17, 0.17], i % 2 ? straw : P.teak, { matrix: tilt })
  }
  for (const [y, z] of [[0.05, 0.08], [0.09, 0.02], [0.13, -0.04]]) {
    box(s, [-0.22, 0.22], [y - 0.008, y], [z - 0.03, z + 0.03], P.timberDark)
    const count = high ? 6 : 4
    for (let i = 0; i < count; i++) peaceBasket(s, [-0.185 + (i * 0.37) / (count - 1), y, z], 0.036, i + Math.round(y * 30), detail)
  }
  for (const x of [-0.22, 0.22]) box(s, [x - 0.006, x + 0.006], [0, 0.13], [-0.06, 0.1], P.timberDark)
  for (const [i, colour] of [plumCloth, clayCloth, slateBlue].entries()) box(s, [-0.2 + i * 0.14, -0.09 + i * 0.14], [0.17, 0.3], [-0.124, -0.12], colour)
  person(s, detail, { at: [0.02, 0, -0.1], height: 0.165, top: ochreCloth, legs: plumCloth, kind: 4, reaching: true })
}

/** Coffee drying in the sun on raised beds. */
export function coffeeBeds(s: Sculptor, detail: Detail): void {
  for (const [i, z] of [-0.09, 0.09].entries()) {
    box(s, [-0.24, 0.24], [0.062, 0.076], [z - 0.06, z + 0.06], P.timberDeck)
    box(s, [-0.225, 0.225], [0.07, 0.08], [z - 0.047, z + 0.047], i ? ochreCloth : clayCloth)
    for (const x of [-0.21, 0, 0.21]) for (const side of [-0.05, 0.05]) box(s, [x - 0.005, x + 0.005], [0, 0.062], [z + side - 0.005, z + side + 0.005], P.timberDark)
  }
  person(s, detail, { at: [0.02, 0, 0.2], height: 0.16, yaw: Math.PI, top: slateBlue, kind: 0, reaching: true })
}

/** A bicycle loaded for market, as goods travel on these hills. Points along +z. */
export function loadedBicycle(s: Sculptor, detail: Detail): void {
  const wheel = new TorusGeometry(0.036, 0.004, 4, detail === 'high' ? 16 : 8).rotateY(Math.PI / 2)
  for (const z of [-0.06, 0.06]) s.add(wheel, iron, new Matrix4().setPosition(0, 0.04, z))
  const tubes: [Point, Point][] = [[[0, 0.04, -0.06], [0, 0.09, -0.02]], [[0, 0.042, -0.005], [0, 0.1, -0.024]], [[0, 0.042, -0.005], [0, 0.095, 0.04]], [[0, 0.088, -0.02], [0, 0.095, 0.04]], [[0, 0.04, 0.06], [0, 0.112, 0.036]]]
  for (const [from, to] of tubes) rod(s, from, to, 0.0045, clayCloth, 4)
  rod(s, [-0.025, 0.112, 0.034], [0.025, 0.112, 0.034], 0.0035, iron, 4)
  box(s, [-0.02, 0.02], [0.08, 0.085], [-0.095, -0.03], iron)
  for (const [x, y] of [[-0.026, 0.1], [0.026, 0.1], [0, 0.13]]) ball(s, [x, y, -0.064], [0.026, 0.02, 0.038], detail === 'high' ? 1 : 0, straw)
}
