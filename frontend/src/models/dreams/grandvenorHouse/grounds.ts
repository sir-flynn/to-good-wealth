import { Vector3 } from 'three'
import { facing, placer } from '../../kit/placing/placer'
import { person } from '../../kit/people/person'
import { broadleaf, sprayFoliage } from '../../kit/plants/sprays'
import { mauveCloth, slateBlue, soil } from '../../kit/finishes'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ballFinial } from './details'
import * as F from './finishes'
import { BACK, FRONT, GROUND } from './plan'

const GATE = { x: 0.62, half: 0.22, z: 1.33 }
const COURT = { x: 0, z: 0.42, r: 0.68, squash: 0.5 }

const oval = (r: number, from: number, to: number, steps: number): PlanPoint[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    return [COURT.x + Math.cos(a) * r, COURT.z + Math.sin(a) * r * COURT.squash]
  })

/** A band of pale setts following a line of points. */
function edging(s: Sculptor, line: readonly PlanPoint[], width: number, y: number): void {
  const side = (i: number, by: number): PlanPoint => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [line[i][0] - ((b[1] - a[1]) / length) * by, line[i][1] + ((b[0] - a[0]) / length) * by]
  }
  for (let i = 0; i < line.length - 1; i++) prism(s, [side(i, -width / 2), side(i + 1, -width / 2), side(i + 1, width / 2), side(i, width / 2)], 0.08, y, F.setts)
}

/** The forecourt in front of the steps and the drive that sweeps down to the gate. */
function drive(s: Sculptor, high: boolean): void {
  const steps = high ? 26 : 12
  prism(s, [[-1.02, FRONT], [1.02, FRONT], [1.02, 0.225], [-1.02, 0.225]], 0.06, GROUND, F.gravel)
  prism(s, oval(1.02, 0, Math.PI, steps).map(([x, z]): PlanPoint => [x, z - 0.2]), 0.06, GROUND + 0.001, F.gravel)
  const sweep = (offset: number) => Array.from({ length: 9 }, (_, i): PlanPoint => {
    const t = i / 8
    return [0.3 + (GATE.x - 0.3) * (1 - (1 - t) ** 2) + offset, 0.5 + 0.92 * t]
  })
  const [left, right] = [sweep(-0.2), sweep(0.2)]
  prism(s, [...left, ...[...right].reverse()], 0.06, GROUND + 0.002, F.gravel)
  edging(s, left.slice(2, -1), 0.014, GROUND + 0.008)
  edging(s, right.slice(1, -1), 0.014, GROUND + 0.008)
  edging(s, oval(COURT.r, 0.12, Math.PI - 0.12, high ? 24 : 12).map(([x, z]): PlanPoint => [x, z - 0.18]), 0.016, GROUND + 0.006)
}

/** A clipped hedge, square at the shoulders, with a few leaves the shears missed. */
function hedge(s: Sculptor, from: PlanPoint, to: PlanPoint, height: number, width: number, high: boolean, random: Random, finish: Finish = F.box): void {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
  const length = Math.hypot(dx, dz)
  const run = facing((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, -Math.atan2(dz, dx))
  box(s, [-length / 2, length / 2], [0.07, GROUND + height], [-width / 2, width / 2], finish, { bevel: high ? width * 0.16 : 0, matrix: run })
  if (!high) return
  const sprigs = Math.round((length * (height + width)) / 0.0019)
  for (let i = 0; i < sprigs; i++) {
    const t = random() - 0.5
    const over = random() * (height * 2 + width)
    const [y, z] = over < height ? [over, width / 2] : over < height * 2 ? [over - height, -width / 2] : [height, over - height * 2 - width / 2]
    const root = new Vector3(t * length, GROUND + y * 0.96, z * 0.96)
    const tip = root.clone().add(new Vector3((random() - 0.5) * 0.03, 0.006 + random() * 0.012, Math.sign(z) * 0.01))
    leaf(s, root.applyMatrix4(run), tip.applyMatrix4(run), 0.014, finish)
  }
}

function cone(s: Sculptor, x: number, z: number, height: number, high: boolean): void {
  limb(s, new Vector3(x, GROUND, z), new Vector3(x, GROUND + height, z), height * 0.21, 0.002, high ? 10 : 6, F.box)
}

/** One of the clipped, wine-red photinias on a bare stem. */
function photinia(s: Sculptor, x: number, z: number, high: boolean, random: Random): void {
  limb(s, new Vector3(x, GROUND, z), new Vector3(x, 0.24, z), 0.012, 0.01, 5, P.bark)
  sprayFoliage(s, new Vector3(x, 0.285, z), new Vector3(0.105, 0.088, 0.105), high ? 110 : 24, high ? 1 : 0, F.photinia, random)
}

/** A Scots pine: a long bare red trunk and flat clouds of needles at the top. */
function scotsPine(s: Sculptor, x: number, z: number, height: number, high: boolean, random: Random): void {
  const root = new Vector3(x, GROUND - 0.02, z)
  // it leans in over the garden
  const lean = -Math.sign(x) * height * 0.06
  const bend = root.clone().add(new Vector3(lean * 0.8, height * 0.55, height * 0.03))
  const top = root.clone().add(new Vector3(lean, height * 0.93, height * 0.04))
  const sides = high ? 8 : 5
  limb(s, root, bend, height * 0.024, height * 0.017, sides, F.pineBark)
  limb(s, bend, top, height * 0.017, height * 0.007, sides, F.pineBark)
  const clouds = high ? 8 : 5
  for (let i = 0; i < clouds; i++) {
    const t = i / (clouds - 1)
    const turn = i * 2.399 + 0.6
    const reach = height * 0.09 * (1.15 - t)
    const from = bend.clone().lerp(top, 0.2 + t * 0.8)
    const at = from.clone().add(new Vector3(Math.cos(turn) * reach, height * 0.035, Math.sin(turn) * reach))
    limb(s, from, at, height * 0.007, height * 0.004, 4, F.pineBark)
    const size = height * (0.1 - t * 0.03)
    sprayFoliage(s, at, new Vector3(size, size * 0.42, size), high ? 58 : 12, 0, F.pineNeedle, random)
  }
}

/** Brick gate piers with lamps under their stone caps, both timber leaves standing open, and laurel either side. */
function gate(s: Sculptor, high: boolean, random: Random): void {
  const put = placer(s, high ? 0.003 : 0)
  for (const side of [-1, 1]) {
    const x = GATE.x + side * GATE.half
    put([x - 0.045, x + 0.045], [0.06, GROUND + 0.055], [GATE.z - 0.045, GATE.z + 0.045], F.redBrick)
    put([x - 0.038, x + 0.038], [GROUND + 0.055, GROUND + 0.2], [GATE.z - 0.038, GATE.z + 0.038], F.rubbedBrick)
    put([x - 0.038, x + 0.038], [GROUND + 0.2, GROUND + 0.232], [GATE.z - 0.038, GATE.z + 0.038], F.portland)
    put([x - 0.052, x + 0.052], [GROUND + 0.232, GROUND + 0.248], [GATE.z - 0.052, GATE.z + 0.052], F.portland)
    for (const face of [-1, 1]) put([x - 0.007, x + 0.007], [GROUND + 0.145, GROUND + 0.175], [GATE.z + face * 0.044 - 0.006, GATE.z + face * 0.044 + 0.006], P.bulb, { bevel: 0 })
    // the leaves open inwards, against the hedge
    put([x - side * 0.03 - 0.006, x - side * 0.03 + 0.006], [GROUND + 0.012, GROUND + 0.19], [GATE.z - 0.21, GATE.z - 0.04], F.gateTimber)
  }
  hedge(s, [-1.38, GATE.z], [GATE.x - GATE.half - 0.06, GATE.z], 0.12, 0.1, high, random, F.laurel)
  hedge(s, [GATE.x + GATE.half + 0.06, GATE.z], [1.38, GATE.z], 0.12, 0.1, high, random, F.laurel)
}

/** Lawns, drive and planting on both sides of the house, under the pines the hill is known for. */
export function grounds(s: Sculptor, high: boolean, random: Random): void {
  const put = placer(s, high ? 0.006 : 0)
  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.43, 1.43], [0.05, GROUND - 0.006], [-1.43, 1.43], F.lawn)
  // mown stripes run down the garden, away from the terrace
  for (let i = 0; i < 9; i++) put([-1.35 + i * 0.3, -1.2 + i * 0.3], [0.07, GROUND - 0.003], [-1.42, BACK - 0.25], F.lawnStripe, { bevel: 0 })
  drive(s, high)

  for (const side of [-1, 1]) {
    // low brick walls hold the beds against the house
    const bed = [side * 0.36, side * 1.0].sort((a, b) => a - b) as [number, number]
    put(bed, [0.06, GROUND + 0.034], [FRONT + 0.12, FRONT + 0.14], F.rubbedBrick)
    put(bed, [0.06, GROUND + 0.026], [FRONT, FRONT + 0.12], soil, { bevel: 0 })
    hedge(s, [side * 0.38, FRONT + 0.1], [side * 0.98, FRONT + 0.1], 0.07, 0.045, high, random)
    photinia(s, side * 0.755, FRONT + 0.14 - 0.03, high, random)
    put([side * 1.17 - 0.04, side * 1.17 + 0.04], [0.06, GROUND + 0.085], [-0.13, -0.05], F.rubbedBrick)
    put([side * 1.17 - 0.048, side * 1.17 + 0.048], [GROUND + 0.085, GROUND + 0.1], [-0.138, -0.042], F.portland)
    ballFinial(s, side * 1.17, GROUND + 0.1, -0.09, 0.034, high)
    hedge(s, [side * 1.12, 0.06], [side * 0.9, 0.52], 0.075, 0.06, high, random)
    cone(s, side * 1.24, 0.12, 0.17, high)
    for (const x of [0.42, 0.9]) hedge(s, [side * (x - 0.07), BACK - 0.33], [side * (x + 0.07), BACK - 0.33], 0.055, 0.06, high, random)
    for (const x of [0.42, 0.9]) put([side * x - 0.03, side * x + 0.03], [GROUND - 0.01, GROUND + 0.16], [BACK - 0.4, BACK - 0.34], F.box, { bevel: high ? 0.01 : 0 })
  }
  cone(s, 0.02, 0.98, 0.16, high)
  cone(s, 1.02, 0.86, 0.16, high)
  hedge(s, [0.08, 0.95], [0.22, 0.72], 0.055, 0.05, high, random)
  hedge(s, [0.98, 0.98], [0.86, 0.74], 0.055, 0.05, high, random)
  gate(s, high, random)

  scotsPine(s, -1.22, -1.24, 1.68, high, random)
  scotsPine(s, 1.26, -1.24, 1.48, high, random)
  broadleaf(s, new Vector3(-1.2, GROUND, 0.76), 0.66, 0.2, high, F.oakLeaf, random)

  // home for the evening
  const detail = high ? 'high' : 'low'
  person(s, detail, { at: [0.02, GROUND, 0.3], height: 0.13, yaw: Math.PI - 0.1, top: slateBlue, kind: 1 })
  person(s, detail, { at: [0.11, GROUND, 0.32], height: 0.122, yaw: Math.PI + 0.15, top: mauveCloth, kind: 2 })
}
