import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { clayCloth, CLOTHS, iron, ochreCloth, paper, sageCloth, slate, straw } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { ball, drum, rod } from '../../kit/shapes/solids'
import { BAGOT, goat, GUERNSEY, hen, HEN_COLOURS } from './animals'
import { milkChurn } from './barn'

const CHILD = 0.13

/** A post and rail fence through plan points, standing on y. */
export function fence(s: Sculptor, line: readonly PlanPoint[], y: number, detail: Detail): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [from, to] = [line[i], line[i + 1]]
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const posts = Math.max(1, Math.round(length / (detail === 'high' ? 0.16 : 0.32)))
    for (const rail of detail === 'high' ? [0.03, 0.062, 0.094] : [0.045, 0.09]) wall(s, from, to, [y + rail, y + rail + 0.013], 0.007, P.timberDeck)
    for (let k = i ? 1 : 0; k <= posts; k++) {
      const [x, z] = [from[0] + ((to[0] - from[0]) * k) / posts, from[1] + ((to[1] - from[1]) * k) / posts]
      box(s, [x - 0.009, x + 0.009], [y, y + 0.125], [z - 0.009, z + 0.009], P.timberDark)
    }
  }
}

/** The goats, their climbing frame, and the children who came to feed them. Origin: the middle of the paddock. */
export function paddock(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  // sleepers and cable drums, stacked for climbing, with a ramp
  box(s, [-0.13, 0.13], [0, 0.07], [-0.24, -0.04], P.timberDark, { bevel: 0.005 })
  box(s, [-0.1, 0.06], [0.07, 0.145], [-0.23, -0.08], P.timberDeck, { bevel: 0.005 })
  for (let i = 0; i < 5; i++) box(s, [0.13 + i * 0.035, 0.165 + i * 0.035], [0, 0.066 - i * 0.013], [-0.18, -0.08], P.timberDeck)
  drum(s, [-0.25, 0, 0.1], 0.07, 0.07, 0.012, high ? 14 : 6, P.timberDeck)
  drum(s, [-0.25, 0.012, 0.1], 0.036, 0.036, 0.045, high ? 10 : 6, P.timberDark)
  drum(s, [-0.25, 0.057, 0.1], 0.07, 0.07, 0.012, high ? 14 : 6, P.timberDeck)

  goat(s, detail, [-0.02, 0.145, -0.155], 0.35, BAGOT)
  goat(s, detail, [-0.25, 0.069, 0.1], 0.75, { ...BAGOT, kid: true })
  goat(s, detail, [0.12, 0, 0.16], -0.75, { ...GUERNSEY, coat: true })
  goat(s, detail, [-0.12, 0, 0.27], 1.25, BAGOT, true)
  goat(s, detail, [0.33, 0, 0.04], 2.5, GUERNSEY, true)
  goat(s, detail, [0.21, 0.034, -0.13], -1.45, { ...GUERNSEY, kid: true })

  // hay in a rack, some of it still in the rack
  box(s, [0.28, 0.42], [0.05, 0.058], [-0.36, -0.3], P.timberDark)
  for (const x of [0.29, 0.41]) box(s, [x - 0.006, x + 0.006], [0, 0.12], [-0.336, -0.324], P.timberDark)
  ball(s, [0.35, 0.085, -0.33], [0.062, 0.035, 0.036], high ? 1 : 0, straw)
  ball(s, [0.34, 0.006, -0.25], [0.07, 0.012, 0.05], 0, straw)
  box(s, [0.02, 0.14], [0, 0.03], [0.32, 0.36], P.bronze)
  box(s, [0.028, 0.132], [0.022, 0.0315], [0.328, 0.352], P.poolWater)
}

/** A hen house on legs with a ramp, and its hens. */
export function henHouse(s: Sculptor, detail: Detail): void {
  for (const x of [-0.09, 0.09]) for (const z of [-0.06, 0.06]) box(s, [x - 0.007, x + 0.007], [0, 0.07], [z - 0.007, z + 0.007], P.timberDark)
  box(s, [-0.11, 0.11], [0.06, 0.17], [-0.075, 0.075], sageCloth)
  extrude(s, pitched(0, 0.1, 0.16, 0.225, 0.01), 'x', [-0.13, 0.13], slate)
  box(s, [-0.028, 0.028], [0.075, 0.14], [0.075, 0.079], iron)
  for (let i = 0; i < 5; i++) box(s, [-0.026, 0.026], [0.06 - i * 0.013, 0.066 - i * 0.013], [0.077 + i * 0.024, 0.103 + i * 0.024], P.timberDeck)
  const flock: [number, number, number, boolean][] = [[0.09, 0.2, 0.6, true], [-0.08, 0.19, -0.8, false], [0.2, 0.11, 2, true], [-0.18, 0.08, 1.2, false], [0.02, 0.27, 2.8, true]]
  flock.slice(0, detail === 'high' ? 5 : 2).forEach(([x, z, yaw, pecking], i) => hen(s, detail, [x, 0, z], yaw, pecking, HEN_COLOURS[i % 4]))
}

/** Where breakfast ends up: a long table with eggs, milk, bread and tomatoes, and children on both sides of it. */
export function breakfastTable(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  box(s, [-0.27, 0.27], [0.062, 0.072], [-0.06, 0.06], P.timberDeck, { bevel: high ? 0.003 : 0 })
  box(s, [-0.27, 0.27], [0.0718, 0.0735], [-0.022, 0.022], P.linen)
  for (const x of [-0.23, 0.23]) box(s, [x - 0.008, x + 0.008], [0, 0.062], [-0.045, 0.045], P.timberDark)
  for (const z of [-0.105, 0.105]) {
    box(s, [-0.26, 0.26], [0.034, 0.042], [z - 0.021, z + 0.021], P.timberDeck)
    for (const x of [-0.22, 0.22]) box(s, [x - 0.006, x + 0.006], [0, 0.034], [z - 0.015, z + 0.015], P.timberDark)
  }
  const places = high ? 4 : 2
  for (let i = 0; i < places; i++) {
    const x = -0.2 + (i * 0.4) / (places - 1)
    for (const side of [-1, 1]) {
      if (side > 0 && i === 2) continue
      person(s, detail, { at: [x + side * 0.02, 0.042, side * 0.108], height: CHILD, yaw: side > 0 ? Math.PI : 0, top: CLOTHS[(i * 2 + (side > 0 ? 1 : 0)) % 6], kind: i * 2 + (side > 0 ? 1 : 0), sitting: true, reaching: true })
      drum(s, [x, 0.072, side * 0.041], 0.013, 0.015, 0.003, high ? 8 : 5, paper)
      if (high) ball(s, [x, 0.078, side * 0.041], [0.006, 0.005, 0.006], 0, ochreCloth)
    }
  }
  if (high) for (let i = 0; i < 6; i++) ball(s, [-0.1 + (i % 3) * 0.014, 0.079, -0.007 + Math.floor(i / 3) * 0.014], [0.006, 0.008, 0.006], 0, i % 2 ? paper : P.teak)
  drum(s, [0.03, 0.073, 0], 0.012, 0.009, 0.034, 8, paper)
  drum(s, [0.1, 0.073, 0], 0.026, 0.03, 0.01, 8, P.timberDark)
  for (const [x, z] of [[0.09, 0], [0.108, 0.008], [0.104, -0.01]]) ball(s, [x, 0.088, z], 0.01, 0, clayCloth)
  milkChurn(s, [0.33, 0, -0.03])
  milkChurn(s, [0.35, 0, 0.04])
}

/** A board on two posts over the way in, with a goat painted on it. */
export function gateway(s: Sculptor): void {
  for (const x of [-0.17, 0.17]) box(s, [x - 0.012, x + 0.012], [0, 0.36], [-0.012, 0.012], P.timberDark)
  box(s, [-0.2, 0.2], [0.29, 0.37], [-0.008, 0.008], P.timberDeck)
  box(s, [-0.18, 0.18], [0.302, 0.358], [0.007, 0.0105], P.linen)
  const mark = (x: [number, number], y: [number, number]) => box(s, x, y, [0.01, 0.013], iron)
  mark([-0.026, 0.018], [0.322, 0.339])
  for (const x of [-0.024, -0.014, 0.006, 0.013]) mark([x, x + 0.005], [0.309, 0.323])
  mark([0.014, 0.031], [0.335, 0.348])
  rod(s, [0.018, 0.347, 0.0115], [0.006, 0.356, 0.0115], 0.002, iron, 3)
  for (const x of [-0.13, 0.07]) mark([x, x + 0.06], [0.326, 0.332])
  box(s, [-0.19, 0.19], [0.372, 0.38], [-0.014, 0.03], P.timberDark)
  box(s, [-0.17, 0.17], [0.367, 0.372], [0.012, 0.022], P.lampStrip)
}
