import { CylinderGeometry, Matrix4, SphereGeometry, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { hull, smooth } from '../../kit/shapes/hull'
import type { HullShape } from '../../kit/shapes/hull'

// Metres, after the ocean class research ships: 47 overall and 10.4 in the beam, everything forward and a clear deck aft.
export const SHIP = 47
export const WORK_DECK = 2.5

const navy = finish('#3f3a63', 0.35)
const antifoul = finish('#7c4650', 0.5)
const stripe = finish('#e2d4dc', 0.4)
const deckPaint = finish('#7f6a86', 0.85)
const pane = finish('#8d6a62', 0.15, { glow: 1.6 })
const bridgeGlass = finish('#5b4256', 0.1, { glow: 0.9 })
const funnelBand = finish('#c4895f', 0.6)

const shape: HullShape = {
  side: (t, h) => {
    const entry = Math.max(0, 1 - (Math.max(0, t - 0.52) / 0.48) ** (1.9 + 0.7 * Math.max(0, h)))
    return 5.2 * (0.9 + 0.1 * smooth(0, 0.16, t)) * entry * (0.94 + 0.06 * Math.max(0, h))
  },
  sheer: (t) => 3.3 + 2.6 * smooth(0.41, 0.45, t) + 1.1 * smooth(0.6, 1, t),
  x: (t, h) => SHIP * t - 3.6 * (1 - Math.max(0, h)) * smooth(0.6, 1, t) + 0.7 * (1 - Math.max(0, h)) * (1 - smooth(0, 0.1, t)),
}

/** A deckhouse plan with its front corners cut away. */
const housePlan = (aft: number, fore: number, half: number, cut: number): PlanPoint[] => [
  [aft, half], [fore - cut, half], [fore, half - cut], [fore, cut - half], [fore - cut, -half], [aft, -half],
]

function windows(s: Sculptor, x: Span, y: number, half: number, count: number, size: number): void {
  const step = (x[1] - x[0]) / count
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const at = x[0] + (i + 0.5) * step
      box(s, [at - size / 2, at + size / 2], [y, y + size], [side * half - 0.06, side * half + 0.06], pane)
    }
  }
}

function deckhouse(s: Sculptor, high: boolean): void {
  const storey = (plan: PlanPoint[], y0: number, y1: number, roof: Finish = P.hullWhite) => prism(s, plan, y0, y1, roof, P.hullWhite)
  storey(housePlan(19, 30, 4.1, 0.5), WORK_DECK - 0.1, 5.4)
  storey(housePlan(19, 37, 4.1, 1.5), 5, 8, deckPaint)
  storey(housePlan(21, 35.5, 3.7, 1.4), 8, 10.6, deckPaint)
  // the bridge, wider than the house below so that its wings look straight down the side
  storey(housePlan(27, 34.6, 4.7, 1.3), 10.6, 11.6)
  prism(s, housePlan(27.1, 34.75, 4.62, 1.3), 11.6, 12.7, bridgeGlass)
  for (const [x, z] of [[34.7, 3.3], [34.7, 1.1], [34.7, -1.1], [34.7, -3.3], [31, 4.62], [31, -4.62], [28.8, 4.62], [28.8, -4.62], [33.3, 4.62], [33.3, -4.62]]) {
    box(s, [x - 0.12, x + 0.12], [11.6, 12.7], [z - 0.12, z + 0.12], P.hullWhite)
  }
  storey(housePlan(26.6, 35.3, 5, 1.4), 12.7, 13.05)
  windows(s, [22.5, 34.5], 8.9, 3.72, high ? 7 : 4, 0.75)
  windows(s, [23, 34.5], 5.9, 4.12, high ? 7 : 4, 0.7)
  // the hangar and the wet laboratory open on to the working deck
  box(s, [18.88, 19.02], [WORK_DECK, 5.4], [-3.4, -0.6], P.warmWall, { glow: P.WALL_WASH })
  box(s, [18.88, 19.02], [WORK_DECK, 4.7], [0.8, 1.9], P.warmWall, { glow: P.WALL_WASH })
  box(s, [18.6, 19], [5.8, 6], [-3.6, 3.4], P.lampStrip)
  // funnel
  const funnel = (y0: number, y1: number, grow: number, material: Finish) =>
    prism(s, [[21.6 - grow, 1.3 + grow], [24.6 + grow, 1 + grow], [24.6 + grow, -1 - grow], [21.6 - grow, -1.3 - grow]], y0, y1, material)
  funnel(10.6, 14.9, 0, P.hullWhite)
  funnel(12.9, 14.1, 0.06, funnelBand)
  for (const z of [-0.45, 0.45]) limb(s, new Vector3(22.9, 14.8, z), new Vector3(22.5, 15.7, z), 0.28, 0.24, 6, P.bronze)
}

function mast(s: Sculptor, high: boolean): void {
  const top = 21.5
  for (const [x, z] of [[29, -0.7], [29, 0.7], [30.8, 0]]) limb(s, new Vector3(x, 13, z), new Vector3(29.6, 19, z * 0.2), 0.16, 0.11, 5, P.hullWhite)
  limb(s, new Vector3(29.6, 18.6, 0), new Vector3(29.6, top, 0), 0.13, 0.07, 5, P.hullWhite)
  for (const [y, half] of [[16.4, 1.5], [18.9, 2.3]]) box(s, [29.5, 29.75], [y, y + 0.16], [-half, half], P.hullWhite)
  box(s, [30.2, 30.6], [16.7, 17], [-1.5, 1.5], P.plaster)
  box(s, [29.7, 30.7], [16.5, 16.75], [-0.25, 0.25], P.hullWhite)
  limb(s, new Vector3(29.6, top, 0), new Vector3(29.6, top + 0.35, 0), 0.2, 0.16, 6, P.bulb)
  const round = high ? 14 : 8
  s.add(new SphereGeometry(1.15, round, high ? 10 : 6), P.hullWhite, new Matrix4().setPosition(27.9, 14.4, -2.6))
  s.add(new SphereGeometry(0.6, round, high ? 8 : 5), P.hullWhite, new Matrix4().setPosition(27.9, 13.8, 2.9))
  s.add(new CylinderGeometry(0.4, 0.5, 0.7, 8), P.hullWhite, new Matrix4().setPosition(27.9, 13.2, -2.6))
  if (high) for (const z of [-3.6, 3.6]) limb(s, new Vector3(34, 13, z), new Vector3(34, 17.5, z), 0.05, 0.03, 4, P.hullWhite)
}

/** Posts and two wires round an open edge. */
function rail(s: Sculptor, from: Vector3, to: Vector3, posts: number, finishOf: Finish = P.hullWhite): void {
  for (const y of [0.55, 1.05]) limb(s, from.clone().setY(from.y + y), to.clone().setY(to.y + y), 0.045, 0.045, 3, finishOf)
  for (let i = 0; i <= posts; i++) {
    const foot = from.clone().lerp(to, i / posts)
    limb(s, foot, foot.clone().setY(foot.y + 1.08), 0.05, 0.05, 3, finishOf)
  }
}

export function ship(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  hull(s, shape, [
    { from: () => -1.5, to: () => 0.35, rows: 1, finish: antifoul },
    { from: () => 0.35, to: () => 0.6, rows: 1, finish: stripe },
    { from: () => 0.6, to: (t) => shape.sheer(t) - 0.35, rows: 3, finish: navy },
    { from: (t) => shape.sheer(t) - 0.35, to: shape.sheer, rows: 1, finish: stripe },
  ], high ? 48 : 28, 0.85, deckPaint)
  box(s, [1.4, 18.9], [WORK_DECK - 0.08, WORK_DECK + 0.04], [-4.1, 4.1], P.timberDeck)
  deckhouse(s, high)
  mast(s, high)
  // the foredeck: windlass, breakwater and a jackstaff with a lamp
  box(s, [39.6, 41], [5.5, 6.7], [-1.1, 1.1], P.hullWhite, { bevel: high ? 0.15 : 0 })
  for (const z of [-1.35, 1.35]) limb(s, new Vector3(40.3, 6.2, z - 0.25), new Vector3(40.3, 6.2, z + 0.25), 0.5, 0.5, 8, P.bronze)
  limb(s, new Vector3(45.6, 6, 0), new Vector3(45.9, 9, 0), 0.07, 0.05, 4, P.hullWhite)
  box(s, [45.7, 46.05], [9, 9.3], [-0.16, 0.16], P.bulb)
  if (!high) return
  for (const side of [-1, 1]) {
    rail(s, new Vector3(21.2, 8, side * 3.95), new Vector3(27, 8, side * 3.95), 4)
    rail(s, new Vector3(21.2, 10.6, side * 3.6), new Vector3(26.9, 10.6, side * 3.6), 4)
  }
  rail(s, new Vector3(21.1, 10.6, -3.6), new Vector3(21.1, 10.6, 3.6), 4)
  rail(s, new Vector3(19.1, 8, -3.95), new Vector3(19.1, 8, 3.95), 5)
}
