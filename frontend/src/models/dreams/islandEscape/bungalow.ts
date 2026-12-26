import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { blend, surface } from '../../kit/shapes/surface'

const thatch = finish('#a08a8c', 0.95)
const thatchDark = finish('#78636f', 0.95)
const pile = finish('#b7a5b0', 0.85)
const wickerWall = finish('#99705f', 0.8)

// Metres. The room is about nine by seven, its floor two metres over the lagoon, its deck looking out along +z.
export const FLOOR = 2.4
const EAVES = FLOOR + 2.5

interface Roof {
  x: number
  z: number
  halfWidth: number
  halfDepth: number
  eaves: number
  rise: number
  /** Length of the ridge as a share of the width. */
  ridge: number
}

/** Pandanus thatch: a soft hipped roof laid in thick courses, shaggy at the eaves. */
function thatchedRoof(s: Sculptor, roof: Roof, high: boolean): void {
  const courses = high ? 7 : 3
  const point = (round: number, v: number, lift = 0) => {
    const shape = (n: number) => Math.sign(n) * Math.abs(n) ** (0.45 + 0.35 * v)
    const step = (1 - ((v * courses) % 1)) * (v < 1 ? 0.1 : 0)
    const shrink = (1 - v) ** 0.88
    const w = roof.halfWidth * (roof.ridge + (1 - roof.ridge) * shrink) + step
    const d = roof.halfDepth * (0.02 + 0.98 * shrink) + step
    return new Vector3(roof.x + w * shape(Math.cos(round)), roof.eaves + roof.rise * v + lift, roof.z - d * shape(Math.sin(round)))
  }
  const turns = high ? 18 : 12
  surface(s, turns, courses * 2, (u, v) => point(u * Math.PI * 2, v), (u, v) => blend(thatch, thatchDark, 0.3 * ((v * courses) % 1) + 0.18 * Math.sin(u * 151) + 0.12))
  // the underside, warm from the lamps in the room
  surface(s, turns, 1, (u, v) => point(u * Math.PI * 2, 0).lerp(new Vector3(roof.x, roof.eaves + 0.1, roof.z), v), P.warmCeiling, { flip: true })
  const tufts = high ? 44 : 0
  for (let i = 0; i < tufts; i++) {
    const round = (i / tufts) * Math.PI * 2
    const root = point(round, 0.02, 0.1)
    const out = root.clone().sub(new Vector3(roof.x, root.y, roof.z)).setLength(0.22)
    leaf(s, root, root.clone().add(out).add(new Vector3(0, -0.6 - 0.16 * Math.sin(i * 5), 0)), roof.halfWidth * 0.17, i % 2 ? thatch : thatchDark)
  }
  // the ridge cap
  limb(s, new Vector3(roof.x - roof.halfWidth * roof.ridge, roof.eaves + roof.rise, roof.z), new Vector3(roof.x + roof.halfWidth * roof.ridge, roof.eaves + roof.rise, roof.z), 0.24, 0.24, 6, thatchDark)
}

function rail(s: Sculptor, from: Vector3, to: Vector3, posts: number): void {
  for (const y of [0.5, 0.95]) limb(s, from.clone().setY(from.y + y), to.clone().setY(to.y + y), 0.05, 0.05, 4, P.timberDark)
  for (let i = 0; i <= posts; i++) {
    const foot = from.clone().lerp(to, i / posts)
    box(s, [foot.x - 0.06, foot.x + 0.06], [foot.y, foot.y + 1.02], [foot.z - 0.06, foot.z + 0.06], P.timberDark)
  }
}

function room(s: Sculptor, high: boolean): void {
  const y = [FLOOR, EAVES + 0.3] as const
  box(s, [-4.2, 3.6], y, [-4, -3.85], wickerWall)
  box(s, [-4.2, -4.05], y, [-4, 1], wickerWall)
  box(s, [3.45, 3.6], y, [-4, 1], wickerWall)
  box(s, [-4, 3.4], y, [-3.8, -3.7], P.warmWall, { glow: P.WALL_WASH })
  box(s, [-4, 3.4], [FLOOR, FLOOR + 0.05], [-3.8, 1], P.warmFloor)
  // sliding doors stand open between corner panels, with a window in each side wall
  box(s, [-4.2, -2.4], y, [0.9, 1.02], wickerWall)
  box(s, [2.2, 3.6], y, [0.9, 1.02], wickerWall)
  for (const x of [-2.4, -0.1, 2.2]) box(s, [x - 0.07, x + 0.07], y, [0.88, 1.04], P.bronze)
  for (const x of [-4.22, 3.62]) box(s, [x - 0.03, x + 0.03], [FLOOR + 0.9, FLOOR + 2], [-2.4, -0.4], P.warmWall)
  // the back looks on to the jetty: a door and a high window
  box(s, [-0.6, 0.7], [FLOOR, FLOOR + 2.1], [-4.04, -3.98], P.timberDark)
  box(s, [-3.4, -1.4], [FLOOR + 1.2, FLOOR + 2], [-4.04, -3.98], P.warmWall)
  box(s, [1.5, 3], [FLOOR + 1.2, FLOOR + 2], [-4.04, -3.98], P.warmWall)
  // the bed, looking out to sea
  box(s, [-1.4, 0.9], [FLOOR + 0.05, FLOOR + 0.6], [-3.6, -1.4], P.linen, { bevel: high ? 0.12 : 0 })
  box(s, [-1.6, 1.1], [FLOOR + 0.05, FLOOR + 1.3], [-3.72, -3.6], P.timberDark)
  limb(s, new Vector3(-0.2, FLOOR + 2.3, -1), new Vector3(-0.2, FLOOR + 1.95, -1), 0.12, 0.3, 6, P.bulb)
}

/** One bungalow standing on piles in the lagoon. */
export function bungalow(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  box(s, [-4.6, 4], [FLOOR - 0.3, FLOOR], [-4.4, 4.6], P.timberDeck)
  for (const x of [-4, 0, 3.4]) {
    for (const z of [-3.6, 0.4, 4]) {
      limb(s, new Vector3(x, -0.6, z), new Vector3(x, FLOOR - 0.3, z), 0.26, 0.26, high ? 6 : 4, pile)
      if (high) box(s, [x - 0.4, x + 0.4], [FLOOR - 0.62, FLOOR - 0.3], [z - 0.2, z + 0.2], pile)
    }
  }
  room(s, high)
  thatchedRoof(s, { x: -0.3, z: -1.5, halfWidth: 5.1, halfDepth: 3.9, eaves: EAVES, rise: 3.7, ridge: 0.3 }, high)
  // a lower roof shades one end of the deck
  thatchedRoof(s, { x: -2.6, z: 2.5, halfWidth: 2.3, halfDepth: 2.1, eaves: EAVES - 0.1, rise: 1.9, ridge: 0.12 }, high)
  for (const x of [-4.3, -0.9]) box(s, [x - 0.09, x + 0.09], [FLOOR, EAVES], [4.05, 4.23], P.timberDark)
  // loungers in the sun, a lamp, and the steps to a landing at the water
  for (const x of [1, 2.4]) {
    box(s, [x, x + 0.8], [FLOOR + 0.2, FLOOR + 0.42], [1.7, 3.6], P.linen, { bevel: high ? 0.05 : 0 })
    box(s, [x, x + 0.8], [FLOOR + 0.4, FLOOR + 0.85], [1.5, 1.75], P.linen)
  }
  box(s, [3.5, 3.8], [FLOOR, FLOOR + 0.5], [4.2, 4.5], P.bulb)
  if (high) {
    rail(s, new Vector3(-4.5, FLOOR, 4.5), new Vector3(-0.8, FLOOR, 4.5), 4)
    rail(s, new Vector3(-4.5, FLOOR, 1.1), new Vector3(-4.5, FLOOR, 4.5), 4)
    rail(s, new Vector3(3.9, FLOOR, 1.1), new Vector3(3.9, FLOOR, 4.5), 4)
  }
  for (let i = 0; i < 5; i++) {
    const [y, z] = [FLOOR - 0.35 - i * 0.32, 4.6 + i * 0.34]
    box(s, [-0.4, 1.1], [y, y + 0.1], [z, z + 0.36], P.timberDeck)
  }
  for (const x of [-0.4, 1.1]) limb(s, new Vector3(x, FLOOR - 0.15, 4.5), new Vector3(x, 0.6, 6.4), 0.09, 0.09, 4, P.timberDark)
  box(s, [-1, 1.7], [0.5, 0.66], [6.2, 7.9], P.timberDeck)
  for (const x of [-0.7, 1.4]) limb(s, new Vector3(x, -0.6, 7.2), new Vector3(x, 0.5, 7.2), 0.18, 0.18, 6, pile)
  for (const x of [0.1, 0.6]) box(s, [x - 0.05, x + 0.05], [-0.4, 1.4], [7.9, 8], P.timberDark)
  if (high) for (const y of [-0.1, 0.25]) box(s, [0.05, 0.65], [y, y + 0.08], [7.9, 8], P.timberDark)
}
