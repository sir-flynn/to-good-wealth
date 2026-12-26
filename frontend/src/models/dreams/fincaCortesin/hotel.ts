import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { hipRoof } from '../../kit/buildings/roofs'
import { slope } from '../../kit/buildings/slope'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { arcade, arch, cutout } from '../../kit/shapes/cutout'
import * as F from './finishes'
import { casement } from './openings'

export const GROUND = 0.09
const EAVES = 0.45
const RISE = 0.085
const DEEP = 0.27
const EAVE = 0.022

/** Outer walls, and the two courtyards inside them. */
export const BLOCK = { x: [-1.36, 0.56] as Span, z: [-1.36, 0.28] as Span }
const courtZ: Span = [BLOCK.z[0] + DEEP, BLOCK.z[1] - DEEP]
export const CLOISTER = { x: [BLOCK.x[0] + DEEP, -0.32] as Span, z: courtZ }
export const PATIO = { x: [-0.05, BLOCK.x[1] - DEEP] as Span, z: courtZ }

/** Four slopes between two level rectangles, mitred at the corners. */
function ring(s: Sculptor, low: { x: Span; z: Span }, yLow: number, top: { x: Span; z: Span }, yTop: number, high: boolean, hips: boolean): void {
  const corners = ({ x, z }: { x: Span; z: Span }, y: number) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => new Vector3(x[i], y, z[j]))
  const [a, b] = [corners(low, yLow), corners(top, yTop)]
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4
    slope(s, [a[i], a[next], b[next], b[i]], F.tiles(high))
    if (hips) limb(s, a[i], b[i], F.CAPPING.radius, F.CAPPING.radius, high ? 5 : 3, F.CAPPING.finish)
  }
}

const grow = ({ x, z }: { x: Span; z: Span }, by: number) => ({ x: [x[0] - by, x[1] + by] as Span, z: [z[0] - by, z[1] + by] as Span })

function roofs(s: Sculptor, high: boolean): void {
  const drop = EAVES - (RISE / (DEEP / 2)) * EAVE
  const top = EAVES + RISE
  ring(s, grow(BLOCK, EAVE), drop, grow(BLOCK, -DEEP / 2), top, high, true)
  for (const court of [CLOISTER, PATIO]) ring(s, grow(court, -EAVE), drop, grow(court, DEEP / 2), top, high, false)
  const ridge = grow(BLOCK, -DEEP / 2)
  const middle = (CLOISTER.x[1] + PATIO.x[0]) / 2
  const line = (x0: number, z0: number, x1: number, z1: number) =>
    limb(s, new Vector3(x0, top, z0), new Vector3(x1, top, z1), F.CAPPING.radius, F.CAPPING.radius, high ? 5 : 3, F.CAPPING.finish)
  for (const z of ridge.z) line(ridge.x[0], z, ridge.x[1], z)
  for (const x of [...ridge.x, middle]) line(x, ridge.z[0], x, ridge.z[1])
}

function chimney(s: Sculptor, x: number, z: number, high: boolean): void {
  const foot = EAVES + RISE - 0.03
  box(s, [x - 0.022, x + 0.022], [foot, foot + 0.1], [z - 0.022, z + 0.022], F.limewash)
  if (high) box(s, [x - 0.028, x + 0.028], [foot + 0.1, foot + 0.108], [z - 0.028, z + 0.028], F.limewash)
  box(s, [x - 0.017, x + 0.017], [foot + 0.108, foot + 0.126], [z - 0.017, z + 0.017], F.awning)
  limb(s, new Vector3(x, foot + 0.126, z), new Vector3(x, foot + 0.145, z), 0.036, 0.004, 4, F.limewash)
}

/** The lookout over the middle range: an open arched room under its own small roof. */
function tower(s: Sculptor, high: boolean): void {
  const half = 0.15
  placed(s, at((CLOISTER.x[1] + PATIO.x[0]) / 2, 0, BLOCK.z[0] + 0.15), (t) => {
    box(t, [-half, half], [GROUND, 0.68], [-half, half], F.limewash)
    box(t, [-half - 0.012, half + 0.012], [0.68, 0.695], [-half - 0.012, half + 0.012], F.limewash)
    box(t, [-half + 0.02, half - 0.02], [0.695, 0.703], [-half + 0.02, half - 0.02], P.warmFloor)
    box(t, [-half + 0.02, half - 0.02], [0.87, 0.878], [-half + 0.02, half - 0.02], P.warmCeiling)
    const face = [[-half, 0], [half, 0], [half, 0.19], [-half, 0.19]] as const
    const steps = high ? 10 : 5
    const openings = [-0.066, 0.066].map((x) => arch(x, 0.018, 0.095, 0.042, steps))
    for (let i = 0; i < 4; i++) {
      placed(t, at(0, 0.69, 0, 1, { yaw: (i * Math.PI) / 2 }), (side) => {
        cutout(side, face, openings, 0.02, F.limewash, at(0, 0, half - 0.01))
        casement(side, at(0, -0.12, half, 1), 0.05, 0.07, false)
      })
    }
    hipRoof(t, [-half - 0.02, half + 0.02], [-half - 0.02, half + 0.02], 0.875, 0.11, F.tiles(high), F.CAPPING)
    limb(t, new Vector3(0, 0.985, 0), new Vector3(0, 1.012, 0), 0.016, 0.012, 6, F.ridgeTile)
    limb(t, new Vector3(0, 1.012, 0), new Vector3(0, 1.06, 0), 0.007, 0.001, 5, P.bronze)
  })
}

/** The garden front: three arches to the salon, balconies above, and a hipped roof of its own. */
function portico(s: Sculptor, high: boolean): void {
  const [left, right, back, front] = [-1.02, -0.4, BLOCK.z[1], BLOCK.z[1] + 0.12]
  const steps = high ? 12 : 6
  arcade(s, [left, front - 0.015], [right, front - 0.015], GROUND, 0.29, { bays: 3, pier: 0.05, spring: 0.17, thickness: 0.03, steps, finish: F.limewash })
  box(s, [left, right], [0.285, EAVES], [back, front], F.limewash)
  for (const x of [left + 0.015, right - 0.015]) box(s, [x - 0.015, x + 0.015], [GROUND, 0.29], [back, front - 0.03], F.limewash)
  box(s, [left + 0.03, right - 0.03], [GROUND, 0.285], [back, back + 0.006], P.warmWall, { glow: [0.5, 1.6] })
  box(s, [left + 0.03, right - 0.03], [0.275, 0.286], [back, front - 0.03], P.warmCeiling)
  box(s, [left - 0.03, right + 0.03], [GROUND, GROUND + 0.012], [back, front + 0.09], F.cloisterStone)
  box(s, [left - 0.008, right + 0.008], [0.292, 0.3], [front, front + 0.008], F.limewash)
  hipRoof(s, [left - EAVE, right + EAVE], [front + EAVE - 0.35, front + EAVE], EAVES - 0.01, 0.11, F.tiles(high), F.CAPPING)
  const middle = (left + right) / 2
  for (const x of [-0.2, 0, 0.2]) casement(s, at(middle + x, 0.325, front), 0.07, 0.095, high, { balcony: x === 0 })
  // lanterns set out along the edge of the terrace
  for (const x of [-0.31, -0.1, 0.1, 0.31]) box(s, [middle + x - 0.008, middle + x + 0.008], [GROUND + 0.012, GROUND + 0.04], [front + 0.06, front + 0.076], P.bulb)
}

/** Suites with private terraces on piers: a run of bays along a wall, facing +z. */
function terraces(s: Sculptor, x: number, z: number, yaw: number, bays: number, high: boolean): void {
  const wide = 0.2
  placed(s, at(x, 0, z, 1, { yaw }), (t) => {
    const end = (bays * wide) / 2
    arcade(t, [-end, 0.085], [end, 0.085], GROUND, 0.235, { bays, pier: 0.04, spring: 0.15, thickness: 0.02, steps: high ? 8 : 4, finish: F.limewash })
    box(t, [-end, end], [0.225, 0.24], [0, 0.095], F.terracotta)
    box(t, [-end, end], [0.24, 0.272], [0.085, 0.097], F.limewash)
    for (let i = 0; i <= bays; i++) {
      const at0 = -end + i * wide
      box(t, [at0 - 0.007, at0 + 0.007], [0.24, 0.31], [0, 0.097], F.limewash)
      if (i === bays) continue
      casement(t, at(at0 + wide / 2, 0.242, 0), 0.075, 0.115, high, { shaded: true })
      box(t, [at0 + 0.045, at0 + wide - 0.045], [GROUND, 0.19], [0, 0.005], P.warmWall, { glow: [0.6, 1.4] })
    }
  })
}

export function hotel(s: Sculptor, high: boolean): void {
  const { x, z } = BLOCK
  for (const range of [[x[0], CLOISTER.x[0]], [CLOISTER.x[1], PATIO.x[0]], [PATIO.x[1], x[1]]] as const) box(s, range, [0.06, EAVES], z, F.limewash)
  for (const range of [[z[0], courtZ[0]], [courtZ[1], z[1]]] as const) box(s, x, [0.06, EAVES], range, F.limewash)
  roofs(s, high)
  tower(s, high)
  portico(s, high)
  terraces(s, x[1], -0.54, Math.PI / 2, 6, high)
  terraces(s, 0.1, z[1], 0, 4, high)
  for (const wall of [-1.16, -0.86, -0.56, -0.26, 0.04]) {
    casement(s, at(x[0], 0.3, wall, 1, { yaw: -Math.PI / 2 }), 0.06, 0.09, high, { shaded: high })
    if (high) casement(s, at(x[0], 0.13, wall, 1, { yaw: -Math.PI / 2 }), 0.06, 0.1, high)
  }
  for (const wall of [-1.15, -0.85, -0.55, 0.1, 0.38]) casement(s, at(wall, 0.3, z[0], 1, { yaw: Math.PI }), 0.06, 0.09, high)
  for (const foot of [0.3, 0.12]) casement(s, at(-1.19, foot, z[1]), 0.07, 0.1, high, { balcony: foot > 0.2 })
  const stacks: [number, number][] = [
    [-1.22, -0.9], [-1.22, -0.2], [-0.98, -1.22], [-0.55, -1.22], [-0.18, -0.55], [-0.18, 0.02], [0.17, -1.22], [0.42, -0.85], [0.42, -0.25], [0.15, 0.145],
  ]
  for (const [cx, cz] of stacks) chimney(s, cx, cz, high)
}
