import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { flat } from '../curves'
import { ball, facing, limb } from './draw'
import { type Light, wallLantern } from './lamps'
import { BRICK, GATE, LAUREL, OPEN, RUBBED, STONE } from './measures'

/** The hinges are this far from the middle of the gate; a leaf is so wide, and so high at its hinge and where the two meet. */
const HINGE = GATE.half - GATE.pier - 0.07
const [WIDE, TALL, MEET] = [HINGE - 0.02, 2.72, 2.14]
const [OAK, RAIL, STRAP] = [['#8f7355', '#987b5b', '#866b4f'], '#7d6248', '#26231f']

/** One leaf, its hinge at nought and the way of the house before it: a frame of oak with boards below, spindles above, and a head that sweeps down from the hinge. Both its sides are alike. */
function leaf(fine: boolean): Shape {
  const k = new Faces(() => 0.5)
  const [low, middle] = [0.1, 1.12]
  const head = (t: number) => MEET + (TALL - MEET) * (1 - Math.sin(t * Math.PI / 2)) ** 1.25
  const box = (x: number, y0: number, y1: number, t0: number, t1: number, colour: string) => k.box('gate', [-x, y0, -t1 * WIDE], [x, y1, -t0 * WIDE], colour, '')
  /** A rail that bends, from one share of the width to another. */
  const bent = (line: (t: number) => number, deep: number, x: number, from: number, to: number, colour: string) => {
    const n = fine ? 14 : 7
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n]
      const P = (t: number, y: number, side: number): Point => [side * x, line(t) + y, -t * WIDE]
      for (const side of [-1, 1]) facing(k, 'gate', [P(a, -deep, side), P(b, -deep, side), P(b, 0, side), P(a, 0, side)], colour, [side, 0, 0], [[a * WIDE, 0], [b * WIDE, 0], [b * WIDE, deep], [a * WIDE, deep]])
      for (const [y, way] of [[0, 1], [-deep, -1]]) facing(k, 'gate', [P(a, y, -1), P(b, y, -1), P(b, y, 1), P(a, y, 1)], colour, [0, way, 0], [[a * WIDE, 0], [b * WIDE, 0], [b * WIDE, 0.1], [a * WIDE, 0.1]])
    }
  }
  // the frame, with a knob on its hinge post
  box(0.06, 0.04, TALL + 0.1, 0, 0.05, RAIL)
  k.lathe('gate', 0, -0.075, [[0.085, TALL + 0.1], [0.085, TALL + 0.125], [0.04, TALL + 0.15], [0.062, TALL + 0.2], [0.05, TALL + 0.25], [0, TALL + 0.27]], RAIL, fine ? 12 : 6)
  box(0.055, 0.04, MEET + 0.02, 0.963, 1, RAIL)
  box(0.05, low, low + 0.2, 0.05, 0.963, RAIL)
  box(0.05, middle, middle + 0.14, 0.05, 0.963, RAIL)
  bent(head, 0.13, 0.05, 0.05, 0.963, RAIL)
  bent((t) => head(t) + 0.03, 0.03, 0.075, 0.045, 0.97, OAK[1])
  // boards below, with a brace across them that rises from the hinge
  const boards = fine ? 15 : 8
  for (let i = 0; i < boards; i++) {
    const [a, b] = [0.05 + 0.913 * i / boards, 0.05 + 0.913 * (i + 1) / boards]
    box(0.018, low + 0.2, middle, a + 2.5e-3, b - 2.5e-3, OAK[i % 3])
  }
  for (const side of [-1, 1]) {
    const P = (t: number, y: number, x: number): Point => [side * x, y, -t * WIDE]
    facing(k, 'gate', [P(0.05, low + 0.2, 0.036), P(0.13, low + 0.2, 0.036), P(0.963, middle, 0.036), P(0.883, middle, 0.036)], RAIL, [side, 0, 0], [[0, 0], [0, 0.16], [2.6, 0.16], [2.6, 0]])
    facing(k, 'gate', [P(0.05, low + 0.2, 0.018), P(0.05, low + 0.2, 0.036), P(0.883, middle, 0.036), P(0.883, middle, 0.018)], RAIL, [0, 1, 0.3])
  }
  // spindles above
  const spindles = fine ? 17 : 9
  for (let i = 1; i < spindles; i++) {
    const t = 0.05 + 0.913 * i / spindles
    const [foot, top, z] = [middle + 0.14, head(t) - 0.12, -t * WIDE]
    if (!fine) box(0.016, foot, top, t - 0.006, t + 0.006, OAK[1])
    else k.lathe('gate', 0, z, [[0.016, foot], [0.016, foot + 0.1], [0.026, foot + 0.13], [0.013, foot + 0.17], [0.019, (foot + top) / 2], [0.013, top - 0.1], [0.017, top]], OAK[1], 6)
  }
  // iron: a strap with a spear's point on two rails, the bands that hold it, a latch with a ring, and a bolt to the ground
  for (const y of [low + 0.1, middle + 0.07]) {
    box(0.056, y - 0.032, y + 0.032, 0.001, 0.36, STRAP)
    for (const side of [-1, 1]) {
      const P = (z: number, up: number): Point => [side * 0.056, y + up, -0.36 * WIDE - z]
      k.tri('gate', ...(side > 0 ? [P(0, 0.06), P(0, -0.06), P(0.17, 0)] : [P(0, -0.06), P(0, 0.06), P(0.17, 0)]) as [Point, Point, Point], STRAP)
    }
    k.lathe('gate', 0, 0.02, [[0.032, y - 0.09], [0.032, y + 0.09], [0, y + 0.095]], STRAP, 8)
  }
  box(0.066, middle - 0.03, middle + 0.19, 0.965, 0.997, STRAP)
  for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    const at = (n: number): Point => [side * 0.085, middle + 0.05 + Math.cos(n / 10 * Math.PI * 2) * 0.055, -0.98 * WIDE + Math.sin(n / 10 * Math.PI * 2) * 0.055]
    limb(k, 'gate', at(i), at(i + 1), 0.009, 0.009, STRAP, 4)
  }
  box(0.07, 0.02, 0.62, 0.978, 0.985, STRAP)
  return k.raise()[0].shape
}

/** A pier of red brick under a moulded cap with a stone ball, and a small lantern on its front and on its back. */
function pier(work: Work, u: number): Light[] {
  const { k, at } = work
  const { v, pier: half } = GATE
  const y = at(u, v)
  const top = y + 2.9
  const round = (by: number): Spot[] => [[u - by, v + by], [u - by, v - by], [u + by, v - by], [u + by, v + by]]
  k.box('bricks', [u - half - 0.06, y - 0.8, v - half - 0.06], [u + half + 0.06, y + 0.42, v + half + 0.06], BRICK, 'bt')
  k.sweep('ashlar', round(half), [[0.06, y + 0.42], [0.075, y + 0.43], [0.075, y + 0.47], [0, y + 0.52]], STONE)
  k.box('bricks', [u - half, y + 0.5, v - half], [u + half, top, v + half], RUBBED, 'bt')
  k.sweep('ashlar', round(half), [[0, y + 2.52], [0.03, y + 2.535], [0.03, y + 2.575], [0, y + 2.59]], STONE)
  // the cap: a hollow under a thin slab, and a slope from which rain runs off
  k.sweep('ashlar', round(half), [[0, top - 0.05], [0.025, top - 0.04], [0.03, top], [0.06, top + 0.045], [0.11, top + 0.07], [0.12, top + 0.07], [0.12, top + 0.13], [0.1, top + 0.15], [-0.22, top + 0.26]], STONE)
  k.box('ashlar', [u - 0.23, top + 0.2, v - 0.23], [u + 0.23, top + 0.3, v + 0.23], STONE)
  ball(k, u, v, top + 0.28, 0.17, STONE, k.fine ? 16 : 9)
  return ([-1, 1] as const).map((side) => wallLantern(work, u, y + 1.98, v + side * half, side))
}

/** The laurel that opens in a curve from the gate to the lane and runs along it, on either side. */
export const hedgeLine = (side: 1 | -1): Spot[] => {
  const from = GATE.half + 0.85
  return [[GATE.u + side * from, GATE.v + 0.5], [GATE.u + side * (from + 0.6), GATE.v + 2.6], [GATE.u + side * (from + 1.8), GATE.v + 5], [GATE.u + side * (from + 3.7), GATE.v + 7], [GATE.u + side * (from + 6.3), GATE.v + 8.2], [GATE.u + side * (from + 10.3), GATE.v + 8.7], [side > 0 ? 62 : -58, GATE.v + 8.9]]
}

/** The gate: its piers, two leaves of oak that swing open as somebody comes, the hedge, and the wall behind it. */
export function gate(work: Work): Light[] {
  const { k, to, at, flowers, whole, detail, random } = work
  const sides = [-1, 1] as const
  const lights = sides.flatMap((side) => pier(work, GATE.u + side * GATE.half))
  to.crowd(to.shape('gate leaf', () => leaf(k.fine)), sides.map((side) => ({ at: [GATE.u + side * HINGE, at(GATE.u + side * HINGE, GATE.v) + 0.02, GATE.v], turn: -side * OPEN[side < 0 ? 0 : 1] })), { name: 'own gate leaves', frame: 'building', finish: 'gateLeaf', casts: Boolean(detail.shadows), receives: true })
  for (const side of sides) {
    const line: Spot[] = [[GATE.u + side * (GATE.half + GATE.pier), GATE.v], [side > 0 ? 62 : -58, GATE.v]]
    alongLine(k, 'bricks', flat(line), at, { high: 2.2, thick: 0.34, colour: BRICK, step: 5 })
    alongLine(k, 'ashlar', flat(line), (u, v) => at(u, v) + 2.2, { high: 0.1, thick: 0.46, colour: STONE, step: 5, foot: 0 })
  }
  for (const side of sides) {
    const line = hedgeLine(side)
    alongLine(k, 'hedge', flat(line), at, { high: 1.8, thick: 1.5, colour: LAUREL, step: 4 })
    // leaves that the shears have missed, along its shoulders
    if (!whole && !detail.shadows) continue
    const tufts = line.slice(1, 6).flatMap(([b, d], i) => {
      const [a, c] = line[i]
      const long = Math.hypot(b - a, d - c)
      return Array.from({ length: Math.round(long * (whole ? 34 : 8)) }, () => {
        const [t, edge] = [random(), (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.28)]
        const [u, v] = [a + (b - a) * t + (d - c) / long * edge, c + (d - c) * t - (b - a) / long * edge]
        return { at: [u, v] as const, y: at(u, v) + 1.79 - Math.max(0, Math.abs(edge) - 0.66) * 3 * random(), size: (whole ? 0.24 : 0.4) + random() * 0.22, colour: ['#4b6e37', '#3d5c2d', '#5b7c41'][Math.floor(random() * 3)] }
      })
    })
    flowers(tufts, 'hedge', true)
  }
  return lights
}
