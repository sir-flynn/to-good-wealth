import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import { wall } from '../../sculpt/wall'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { facet } from '../../kit/shapes/facet'
import * as F from './finishes'
import { bay, grey, horse, jumping, standing } from '../../kit/horses/horse'
import { marker } from './letters'
import { overFence, rider } from '../../kit/horses/rider'

export const ARENA: { x: Span; z: Span } = { x: [-0.42, 1.36], z: [0.3, 1.3] }
const SURFACE = 0.1

/** Posts with level rails between two points. */
export function fence(s: Sculptor, from: PlanPoint, to: PlanPoint, foot: number, height: number, rails: number, finish: Finish, spacing = 0.18): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const posts = Math.max(1, Math.round(length / spacing))
  for (let i = 0; i <= posts; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / posts
    const z = from[1] + ((to[1] - from[1]) * i) / posts
    box(s, [x - 0.008, x + 0.008], [foot, foot + height + 0.01], [z - 0.008, z + 0.008], finish)
  }
  for (let i = 0; i < rails; i++) {
    const y = foot + height * ((i + 1) / rails) - 0.012
    wall(s, from, to, [y - 0.008, y + 0.008], 0.007, finish)
  }
}

/** A show jumping pole in bands of two colours. */
function pole(s: Sculptor, from: Vector3, to: Vector3, colour: Finish, high: boolean): void {
  const bands = high ? 7 : 5
  for (let i = 0; i < bands; i++) {
    limb(s, from.clone().lerp(to, i / bands), from.clone().lerp(to, (i + 1) / bands), 0.0075, 0.0075, high ? 6 : 3, i % 2 ? F.whitePaint : colour)
  }
}

interface Fence {
  colour: Finish
  /** Height and depth of each pole. */
  poles: readonly (readonly [y: number, z: number])[]
  /** Wing pairs stand at these depths. */
  wings: readonly number[]
  filler?: Finish
}

function jump(s: Sculptor, matrix: Matrix4, { colour, poles, wings, filler }: Fence, high: boolean): void {
  const half = 0.17
  placed(s, matrix, (j) => {
    for (const z of wings) {
      for (const side of [-1, 1]) {
        const x = (offset: number) => side * (half + offset)
        const post = (offset: number, height: number) => box(j, [x(offset) - 0.007, x(offset) + 0.007], [0, height], [z - 0.007, z + 0.007], F.whitePaint)
        post(0.01, 0.21)
        post(0.085, 0.14)
        for (const y of [0.035, 0.08]) limb(j, new Vector3(x(0.01), y + 0.04, z), new Vector3(x(0.085), y, z), 0.006, 0.006, high ? 4 : 3, colour)
        box(j, [x(0.05) - 0.055, x(0.05) + 0.055], [0, 0.01], [z - 0.03, z + 0.03], F.whitePaint)
      }
    }
    for (const [y, z] of poles) pole(j, new Vector3(-half, y, z), new Vector3(half, y, z), colour, high)
    if (filler) box(j, [-half + 0.02, half - 0.02], [0, 0.05], [wings[0] - 0.012, wings[0] + 0.012], filler, { bevel: 0.004 })
  })
}

export function arena(s: Sculptor, high: boolean): void {
  const { x, z } = ARENA
  box(s, x, [0.06, SURFACE], z, F.sand)
  // harrowed up and down in even bands
  const band = (z[1] - z[0]) / 11
  for (let i = 1; i < 11; i += 2) {
    const line = z[0] + band * (i + 1)
    const corner = (cx: number, cz: number) => new Vector3(cx, SURFACE + 0.0012, cz)
    facet(s, [corner(x[0], line), corner(x[1], line), corner(x[1], line - band), corner(x[0], line - band)], F.rakedSand)
  }
  const middle = (z[0] + z[1]) / 2
  const rail = (from: PlanPoint, to: PlanPoint) => fence(s, from, to, SURFACE - 0.02, 0.12, 2, F.whitePaint, high ? 0.15 : 0.36)
  rail([x[0], z[0]], [x[1], z[0]])
  rail([x[1], z[0]], [x[1], z[1]])
  rail([x[1], z[1]], [x[0], z[1]])
  // the gap at A is the way in
  rail([x[0], z[1]], [x[0], middle + 0.12])
  rail([x[0], middle - 0.12], [x[0], z[0]])

  // a 20 by 40 arena, entered at A, with K E H on the left hand and F B M on the right
  const [quarter, centre] = [(x[1] - x[0]) * 0.36, (x[0] + x[1]) / 2]
  const back = z[0] - 0.045
  const front = z[1] + 0.09
  const letters: [string, number, number][] = [
    ['A', x[0] - 0.02, middle + 0.2], ['K', centre - quarter, back], ['E', centre, back], ['H', centre + quarter, back],
    ['C', x[1] + 0.02, middle], ['M', centre + quarter, front], ['B', centre, front], ['F', centre - quarter, front],
  ]
  for (const [letter, lx, lz] of letters) marker(s, letter, lx, SURFACE - 0.02, lz, lz === front ? 0 : 0.1, high)

  const turn = Math.PI / 2
  jump(s, at(0.56, SURFACE, 0.98, 1, { yaw: turn }), { colour: F.poleRed, poles: [[0.05, 0.05], [0.1, 0.05], [0.15, 0.05], [0.15, -0.05]], wings: [0.05, -0.05] }, high)
  jump(s, at(0.95, SURFACE, 0.52, 1, { yaw: turn + 0.5 }), { colour: F.poleBlue, poles: [[0.08, 0], [0.13, 0]], wings: [0], filler: P.timberDark }, high)
  jump(s, at(0.05, SURFACE, 0.55, 1, { yaw: turn - 0.45 }), { colour: P.palmLeaf, poles: [[0.05, 0], [0.095, 0], [0.14, 0]], wings: [0] }, high)

  const flight = at(0.55, SURFACE + 0.15, 0.98, 0.112, { yaw: turn, pitch: -0.2 })
  horse(s, flight, jumping, grey, high)
  rider(s, flight, overFence, high)
  // the next to go waits by the gate
  if (high) horse(s, at(-0.2, SURFACE, 1.08, 0.108, { yaw: 1.1 }), standing, bay, high)
}
