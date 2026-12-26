import { CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { gableRoof, hipRoof } from '../../kit/buildings/roofs'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { arch, cutout } from '../../kit/shapes/cutout'
import * as F from './finishes'
import { KNOLL } from './slopes'

const Y = KNOLL.top - 0.02

/** A lit window with a pointed or round head, facing +z. */
function lancet(s: Sculptor, x: number, y: number, z: number, yaw: number, width: number, height: number, high: boolean): void {
  placed(s, at(x, y, z, 1, { yaw }), (w) => {
    const steps = high ? 6 : 3
    cutout(w, arch(0, -0.008, height - width / 2, width / 2 + 0.009, steps), [], 0.008, F.castleTrim)
    cutout(w, arch(0, 0, height - width / 2, width / 2, steps), [], 0.014, P.warmCeiling)
  })
}

/** Battlements with a cap of snow on each merlon. */
function battlements(s: Sculptor, from: PlanPoint, to: PlanPoint, y: number, high: boolean): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  placed(s, at(from[0], y, from[1], 1, { yaw: -Math.atan2(to[1] - from[1], to[0] - from[0]) }), (w) => {
    const count = Math.max(2, Math.round(length / (high ? 0.055 : 0.08)))
    const pitch = length / count
    for (let i = 0; i < count; i++) {
      const x: [number, number] = [i * pitch + pitch * 0.2, i * pitch + pitch * 0.8]
      box(w, x, [0, 0.032], [-0.017, 0.017], high ? F.castleStone : F.castleTrim)
      if (high) box(w, x, [0.032, 0.042], [-0.018, 0.018], F.snow)
    }
  })
}

function curtain(s: Sculptor, from: PlanPoint, to: PlanPoint, height: number, high: boolean): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  placed(s, at(from[0], 0, from[1], 1, { yaw: -Math.atan2(to[1] - from[1], to[0] - from[0]) }), (w) => {
    box(w, [0, length], [Y - 0.14, Y + height], [-0.022, 0.022], F.castleStone)
  })
  battlements(s, from, to, Y + height, high)
}

/** A round tower: battered foot, corbelled head, arrow slits and a steep snow-covered cone. */
function roundTower(s: Sculptor, x: number, z: number, radius: number, height: number, high: boolean): void {
  const sides = high ? 16 : 9
  const drum = (r0: number, r1: number, y0: number, y1: number, finish = F.castleStone) => limb(s, new Vector3(x, Y + y0, z), new Vector3(x, Y + y1, z), r0, r1, sides, finish)
  drum(radius * 1.25, radius, -0.16, 0.05)
  drum(radius, radius, 0.05, height - 0.05)
  drum(radius, radius * 1.16, height - 0.05, height - 0.03, F.castleTrim)
  drum(radius * 1.16, radius * 1.16, height - 0.03, height)
  drum(radius * 1.32, radius * 1.26, height - 0.004, height + 0.012, F.slate)
  const cone: [r: number, y: number][] = [[1.27, 0.012], [0.86, 0.09], [0.42, 0.19], [0.04, 0.29]]
  for (let i = 1; i < cone.length; i++) drum(radius * cone[i - 1][0], radius * cone[i][0], height + cone[i - 1][1], height + cone[i][1], F.snow)
  drum(0.003, 0.003, height + 0.28, height + 0.38, P.bronze)
  box(s, [x, x + 0.06], [Y + height + 0.345, Y + height + 0.378], [z - 0.0015, z + 0.0015], F.pennant)
  for (const yaw of [-0.9, 0.1, 1.1]) lancet(s, x + Math.sin(yaw) * (radius - 0.003), Y + height * 0.55, z + Math.cos(yaw) * (radius - 0.003), yaw, 0.02, 0.055, false)
}

function chimney(s: Sculptor, x: number, z: number, y0: number, y1: number): void {
  box(s, [x - 0.024, x + 0.024], [y0, y1], [z - 0.024, z + 0.024], F.castleStone)
  box(s, [x - 0.03, x + 0.03], [y1, y1 + 0.012], [z - 0.03, z + 0.03], F.castleTrim)
  box(s, [x - 0.015, x + 0.015], [y1 + 0.01, y1 + 0.02], [z - 0.015, z + 0.015], F.ember)
}

/** The square keep, oldest and tallest, with a projecting wooden gallery under its roof. */
function keep(s: Sculptor, x: number, z: number, high: boolean): void {
  const half = 0.13
  placed(s, at(x, Y, z), (k) => {
    box(k, [-half - 0.012, half + 0.012], [-0.12, 0.08], [-half - 0.012, half + 0.012], F.castleStone, { bevel: 0.01 })
    box(k, [-half, half], [0.08, 0.6], [-half, half], F.castleStone)
    box(k, [-half - 0.025, half + 0.025], [0.52, 0.535], [-half - 0.025, half + 0.025], P.timberDark)
    box(k, [-half - 0.022, half + 0.022], [0.535, 0.63], [-half - 0.022, half + 0.022], P.timberDark)
    for (let i = 0; i < 4; i++) {
      placed(k, at(0, 0, 0, 1, { yaw: (i * Math.PI) / 2 }), (side) => {
        box(side, [-half, half], [0.568, 0.606], [half + 0.02, half + 0.024], P.warmCeiling)
        const posts = high ? 6 : 3
        for (let p = 0; p <= posts; p++) {
          const px = -half + (p * 2 * half) / posts
          box(side, [px - 0.006, px + 0.006], [0.535, 0.63], [half + 0.018, half + 0.03], P.timberDark)
        }
        for (const wx of [-0.055, 0.055]) lancet(side, wx, 0.36, half, 0, 0.032, 0.085, high)
        lancet(side, 0, 0.17, half, 0, 0.026, 0.07, high)
      })
    }
    hipRoof(k, [-half - 0.045, half + 0.045], [-half - 0.045, half + 0.045], 0.622, 0.24, F.snowRoof(high), F.RIDGE)
    limb(k, new Vector3(0, 0.85, 0), new Vector3(0, 0.95, 0), 0.004, 0.002, 4, P.bronze)
  })
  chimney(s, x + 0.1, z - 0.08, Y + 0.6, Y + 0.8)
}

function hall(s: Sculptor, high: boolean): void {
  const [left, right, back, front] = [-0.88, -0.4, 0.26, 0.5]
  box(s, [left, right], [Y - 0.1, Y + 0.25], [back, front], F.castleStone)
  gableRoof(s, 'x', [left, right], [back, front], Y + 0.25, 0.2, F.snowRoof(high), F.RIDGE, { overhang: 0.025, ends: F.castleStone })
  for (const x of [-0.8, -0.7, -0.6, -0.5]) lancet(s, x, Y + 0.09, front, 0, 0.045, 0.12, high)
  for (const [z, y] of [[0.33, 0.08], [0.43, 0.08], [0.38, 0.26]]) lancet(s, right, Y + y, z, Math.PI / 2, 0.035, 0.09, high)
  for (const x of [-0.76, -0.52]) lancet(s, x, Y + 0.1, back, Math.PI, 0.04, 0.1, high)
  chimney(s, -0.46, 0.34, Y + 0.3, Y + 0.53)
  chimney(s, -0.66, 0.34, Y + 0.3, Y + 0.51)
}

/** The gate, its doors open, with torches and a cleared path. */
function gate(s: Sculptor, high: boolean): void {
  placed(s, at(-0.68, Y - 0.02, 0.9), (g) => {
    const opening = arch(0, 0, 0.09, 0.05, high ? 10 : 5)
    cutout(g, [[-0.09, 0], ...[...opening].reverse(), [0.09, 0], [0.09, 0.24], [-0.09, 0.24]], [], 0.09, F.castleStone)
    cutout(g, [...arch(0, 0, 0.09, 0.064, high ? 10 : 5), ...[...opening].reverse()], [], 0.1, F.castleTrim)
    box(g, [-0.09, 0.09], [-0.1, 0], [-0.045, 0.045], F.castleStone)
    for (const x of [-0.075, 0.075]) {
      box(g, [x - 0.004, x + 0.004], [0.1, 0.135], [0.045, 0.058], P.bronze)
      box(g, [x - 0.009, x + 0.009], [0.13, 0.155], [0.05, 0.068], F.ember)
    }
  })
  battlements(s, [-0.77, 0.935], [-0.59, 0.935], Y + 0.22, high)
}

export function castle(s: Sculptor, high: boolean): void {
  keep(s, -0.98, 0.34, high)
  hall(s, high)
  const [backLeft, frontLeft, frontRight, right] = [[-1.18, 0.5], [-1.1, 0.84], [-0.34, 0.84], [-0.27, 0.44]] as const
  curtain(s, backLeft, frontLeft, 0.14, high)
  curtain(s, frontLeft, [-0.77, 0.9], 0.14, high)
  curtain(s, [-0.59, 0.9], frontRight, 0.14, high)
  curtain(s, frontRight, right, 0.14, high)
  roundTower(s, ...frontLeft, 0.08, 0.32, high)
  roundTower(s, ...frontRight, 0.085, 0.27, high)
  roundTower(s, ...right, 0.065, 0.42, high)
  gate(s, high)
  // a fire in the courtyard
  s.add(new CylinderGeometry(0.03, 0.02, 0.025, high ? 10 : 6), P.bronze, at(-0.68, Y + 0.035, 0.7))
  limb(s, new Vector3(-0.68, Y + 0.045, 0.7), new Vector3(-0.68, Y + 0.09, 0.7), 0.022, 0.001, 5, F.ember)
}
