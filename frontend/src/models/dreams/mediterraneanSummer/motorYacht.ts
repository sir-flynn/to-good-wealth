import { Matrix4, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { crew, SKIN } from '../../kit/people/crew'
import type { Figure } from '../../kit/people/crew'
import { hull, smooth } from '../../kit/shapes/hull'
import type { HullShape } from '../../kit/shapes/hull'
import { mahogany } from './smallBoats'

// Metres, after the wooden motor yachts built on this coast in the 1960s: 25 overall, 5.6 in the beam.
export const MOTOR_YACHT = 25
const DECK = 1.75

const cream = finish('#e6d8d4', 0.35)
const saloon = finish('#d9a878', 0.25, { glow: 1.7 })
const wheelGlass = finish('#5b4256', 0.1, { glow: 0.7 })
const antifoul = finish('#5d3a4c', 0.5)
const plum = finish('#6a4562', 0.85)
const sage = finish('#727d72', 0.85)
const clay = finish('#a86a58', 0.85)

const shape: HullShape = {
  side: (t, h) => 2.8 * (0.82 + 0.18 * smooth(0, 0.35, t)) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.3) * (0.82 + 0.18 * Math.max(0, h)),
  sheer: (t) => 1.85 + 0.15 * (1 - t) + 1.15 * smooth(0.3, 1, t),
  x: (t, h) => MOTOR_YACHT * t - 2.6 * (1 - Math.max(0, h)) * smooth(0.65, 1, t) + 0.5 * h * (1 - smooth(0, 0.08, t)),
}

const cabin = (aft: number, fore: number, half: number, nose: number): PlanPoint[] => [
  [aft, half], [fore - nose, half], [fore - nose * 0.3, half * 0.72], [fore, half * 0.35], [fore, -half * 0.35], [fore - nose * 0.3, -half * 0.72], [fore - nose, -half], [aft, -half],
]

function deckhouse(s: Sculptor, high: boolean): void {
  // the saloon, a run of windows in a varnished frame under a cream roof
  prism(s, cabin(7.4, 18.6, 2, 2.6), DECK - 0.2, DECK + 0.95, mahogany)
  prism(s, cabin(7.45, 18.5, 1.95, 2.6), DECK + 0.95, DECK + 1.85, saloon)
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) {
      const x = 7.5 + i * 1.4
      box(s, [x - 0.12, x + 0.12], [DECK + 0.95, DECK + 1.85], [side * 1.98 - 0.05, side * 1.98 + 0.05], mahogany)
    }
    box(s, [18.1, 18.6], [DECK + 0.95, DECK + 1.85], [side * 0.75 - 0.07, side * 0.75 + 0.07], mahogany)
  }
  prism(s, cabin(4.6, 18.9, 2.25, 2.7), DECK + 1.85, DECK + 2.02, cream)
  prism(s, cabin(4.9, 18.5, 2.05, 2.7), DECK + 1.83, DECK + 1.86, P.warmCeiling)
  for (const side of [-1, 1]) limb(s, new Vector3(4.9, DECK, side * 2), new Vector3(4.9, DECK + 1.85, side * 2), 0.06, 0.06, 5, mahogany)
  // the wheelhouse stands on the saloon roof, with an open bridge and a canvas awning behind it
  prism(s, cabin(12.6, 16.2, 1.55, 1.3), DECK + 2, DECK + 2.75, mahogany)
  prism(s, cabin(12.65, 16.1, 1.5, 1.3), DECK + 2.75, DECK + 3.5, wheelGlass)
  for (const side of [-1, 1]) for (const x of [12.7, 13.8, 14.9]) box(s, [x - 0.08, x + 0.08], [DECK + 2.75, DECK + 3.5], [side * 1.53 - 0.04, side * 1.53 + 0.04], mahogany)
  prism(s, cabin(12.2, 16.6, 1.8, 1.4), DECK + 3.5, DECK + 3.65, cream)
  box(s, [7.6, 12.2], [DECK + 4.05, DECK + 4.12], [-1.75, 1.75], P.linen, { bevel: high ? 0.03 : 0 })
  for (const side of [-1, 1]) for (const x of [7.8, 12]) limb(s, new Vector3(x, DECK + 2, side * 1.65), new Vector3(x, DECK + 4.05, side * 1.65), 0.045, 0.045, 4, P.bronze)
  box(s, [8.4, 9.3], [DECK + 2, DECK + 2.45], [-1.5, 1.5], P.linen, { bevel: high ? 0.06 : 0 })
}

const LUNCH = { x: 3.1, half: 0.55 }

/** Twelve friends: a long lunch aft, two above, two on the foredeck, one by the ladder and one coming aboard. */
function party(s: Sculptor, detail: Detail): void {
  const seat = (x: number, side: number, shirt: Finish, skin: Finish): Figure => ({ at: new Vector3(x, DECK + 0.36, side * 1.25), facing: side > 0 ? Math.PI : 0, pose: 'sit', arms: 1.1, shirt, trousers: P.linen, skin })
  const friends: Figure[] = [
    seat(2.2, 1, plum, SKIN[0]), seat(3.1, 1, P.linen, SKIN[1]), seat(4, 1, sage, SKIN[2]),
    seat(2.2, -1, clay, SKIN[2]), seat(3.1, -1, sage, SKIN[0]), seat(4, -1, plum, SKIN[1]),
    { at: new Vector3(9.4, DECK + 2.3, 0.7), facing: -Math.PI / 2, pose: 'sit', arms: 0.6, shirt: clay, trousers: P.linen },
    { at: new Vector3(11.2, DECK + 2.02, 1.2), facing: 0.2, arms: 1.2, shirt: P.linen, trousers: plum, skin: SKIN[1] },
    { at: new Vector3(20.2, 2.98, 0.6), facing: 1.2, pose: 'sit', lean: -0.5, arms: -0.4, shirt: plum, trousers: SKIN[0], skin: SKIN[0] },
    { at: new Vector3(20.2, 2.98, -0.6), facing: 1.7, pose: 'sit', lean: -0.5, arms: -0.4, shirt: sage, trousers: SKIN[2], skin: SKIN[2] },
    { at: new Vector3(6.2, DECK, 2.2), facing: 0.3, arms: 2.6, shirt: clay, trousers: plum, skin: SKIN[1] },
    { at: new Vector3(-1.9, DECK + 0.02, 0), facing: Math.PI / 2, arms: 0.4, shirt: P.linen, trousers: sage },
  ]
  for (const friend of friends) crew(s, friend, detail)
}

/** Small flags from the bow over the mast to the stern. */
function dressing(s: Sculptor, mast: Vector3, high: boolean): void {
  const colours = [P.linen, clay, plum, sage]
  limb(s, new Vector3(24, 2.8, 0), new Vector3(24.3, 4.2, 0), 0.05, 0.04, 4, mahogany)
  limb(s, new Vector3(0.7, DECK, 0.7), new Vector3(0.4, 4, 0), 0.05, 0.04, 4, mahogany)
  for (const [end, count] of [[new Vector3(24.3, 4.1, 0), 9], [new Vector3(0.4, 3.9, 0), 11]] as const) {
    const line = (t: number) => mast.clone().lerp(end, t).add(new Vector3(0, -0.5 * Math.sin(Math.PI * t), 0))
    for (let i = 0; i < 5; i++) limb(s, line(i / 5), line((i + 1) / 5), 0.025, 0.025, 3, P.bronze)
    for (let i = 1; i < count; i += high ? 1 : 2) {
      const at = line(i / count)
      box(s, [at.x - 0.24, at.x + 0.24], [at.y - 0.5, at.y - 0.03], [-0.015, 0.015], colours[i % colours.length])
    }
  }
}

export function motorYacht(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  hull(s, shape, [
    { from: () => -0.4, to: () => 0.12, rows: 1, finish: antifoul },
    { from: () => 0.12, to: () => 0.3, rows: 1, finish: cream },
    { from: () => 0.3, to: (t) => shape.sheer(t) - 0.28, rows: 3, finish: mahogany },
    { from: (t) => shape.sheer(t) - 0.28, to: shape.sheer, rows: 1, finish: cream },
  ], high ? 36 : 14, 0.12, P.timberDeck)
  deckhouse(s, high)
  // portholes for the cabins
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = 7 + i * 1.7
      const z = side * shape.side(x / MOTOR_YACHT, 0.5)
      box(s, [x - 0.18, x + 0.18], [1, 1.32], [z - 0.04, z + 0.04], saloon)
    }
  }
  // the table, laid for lunch, with a bench each side
  box(s, [LUNCH.x - 1.5, LUNCH.x + 1.5], [DECK + 0.68, DECK + 0.76], [-LUNCH.half, LUNCH.half], P.linen)
  box(s, [LUNCH.x - 1.1, LUNCH.x + 1.1], [DECK, DECK + 0.68], [-0.12, 0.12], P.teak)
  for (let i = 0; i < 4; i++) box(s, [LUNCH.x - 1.15 + i * 0.7, LUNCH.x - 0.95 + i * 0.7], [DECK + 0.76, DECK + 0.9], [-0.1, 0.1], i % 2 ? P.bulb : clay)
  for (const side of [-1, 1]) box(s, [LUNCH.x - 1.5, LUNCH.x + 1.5], [DECK, DECK + 0.4], [side * 1.35 - 0.22, side * 1.35 + 0.22], P.teak)
  // sun mattress forward, gangway aft
  box(s, [19.2, 21.6], [2.5, 3], [-1.1, 1.1], P.linen, { bevel: high ? 0.08 : 0 })
  box(s, [-3.4, 0.6], [DECK - 0.1, DECK], [-0.35, 0.35], P.teak)
  const mast = new Vector3(12.9, DECK + 7, 0)
  limb(s, new Vector3(13.3, DECK + 3.6, 0), mast, 0.12, 0.06, 6, mahogany)
  box(s, [12.95, 13.2], [DECK + 5.6, DECK + 5.72], [-0.9, 0.9], mahogany)
  limb(s, mast, mast.clone().add(new Vector3(0, 0.25, 0)), 0.14, 0.1, 6, P.bulb)
  dressing(s, mast, high)
  party(s, detail)
}

/** Where the yacht lies: stern to the quay, bow to the open harbour. */
export const berth = (sternX: number, y: number, z: number, heading: number, scale: number): Matrix4 =>
  new Matrix4().makeTranslation(sternX, y, z).multiply(new Matrix4().makeRotationY(heading)).multiply(new Matrix4().makeScale(scale, scale, scale))
