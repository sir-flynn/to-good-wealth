import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import { offset, ribbon, smooth } from '../../sculpt/ribbon'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { burnWater, collar, fairway, green, rough } from './finishes'

export const EDGE = 1.42
export const BASE = 0.07
/** Dug ground drops inside the plinth, so its slopes stay hidden behind banks and turf walls. */
const DUG = 0
const TURF = 0.17
const WATER = 0.105
const BURN_HALF = 0.115
const BANK = 0.04
export const PIN: PlanPoint = [-0.72, 0.42]

export interface Bunker {
  at: PlanPoint
  radius: number
}
export const BUNKERS: Bunker[] = [{ at: [1.02, -0.12], radius: 0.17 }, { at: [-1.12, 1.1], radius: 0.18 }, { at: [-0.12, 0.2], radius: 0.11 }]

/** The Swilcan Burn, entering at the front and winding off to the right. */
const BURN: PlanPoint[] = [[0.1, 1.5], [0.16, 1.2], [0.2, 0.86], [0.34, 0.56], [0.72, 0.4], [1.1, 0.42], [1.5, 0.32]]
const course = smooth(BURN, 80)

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** The nearest point of the burn's middle line, and how far off it is. Asked thousands of times, so it only ever compares squares. */
function toBurn(x: number, z: number): { at: PlanPoint; distance: number } {
  let [at, least] = [course[0], Infinity]
  for (const point of course) {
    const square = (x - point[0]) ** 2 + (z - point[1]) ** 2
    if (square < least) [at, least] = [point, square]
  }
  return { at, distance: Math.sqrt(least) }
}
const fromPin = (x: number, z: number) => Math.hypot((x - PIN[0]) / 1.15, z - PIN[1])

/** Rolling links turf, before anything is dug out of it. */
export function turfAt(x: number, z: number): number {
  const roll = 0.02 * Math.sin(x * 4.1 + z * 1.7) + 0.016 * Math.sin(z * 5.3 - x * 2.2 + 1)
  const calm = smoothstep(0.34, 0.6, fromPin(x, z)) * smoothstep(0.1, 0.4, toBurn(x, z).distance) * smoothstep(-0.62, -0.3, z)
  // the green is a low table with the Valley of Sin dipping in front of it
  const table = 0.035 * (1 - smoothstep(0.34, 0.5, fromPin(x, z)))
  const valley = 0.035 * Math.exp(-(((x + 0.4) / 0.3) ** 2) - ((z - 0.86) / 0.13) ** 2)
  return TURF + roll * calm + table - valley
}

const BURN_REACH = BURN_HALF + BANK * 0.7

/** Where the edge of the plinth meets the burn's wall, sliding along that edge from a point near it. */
function atWall(x: number, z: number): PlanPoint {
  const alongX = Math.abs(z) > EDGE - 1e-6
  let [px, pz] = [x, z]
  for (let i = 0; i < 4; i++) {
    const [bx, bz] = toBurn(px, pz).at
    const [here, middle, off] = alongX ? [px, bx, z - bz] : [pz, bz, x - bx]
    const slid = middle + Math.sign(here - middle) * Math.sqrt(Math.max(0, BURN_REACH ** 2 - off ** 2))
    if (alongX) px = slid
    else pz = slid
  }
  return [px, pz]
}

/** A point of the turf sheet, given the height of the ground there. Points close to a dug edge slide on to it, which keeps the edge clean whatever the grid. */
function turfPoint(x: number, z: number, height: number, cell: number): Vector3 {
  const burn = toBurn(x, z)
  const border = Math.max(Math.abs(x), Math.abs(z)) > EDGE - 1e-6
  const holes = [{ at: burn.at, radius: BURN_REACH }, ...(border ? [] : BUNKERS.map(({ at, radius }) => ({ at, radius: radius + 0.035 })))]
  for (const { at, radius } of holes) {
    const distance = Math.hypot(x - at[0], z - at[1])
    if (distance < radius - cell * 0.6) return new Vector3(x, DUG, z)
    if (distance < radius + cell * 0.4) {
      const [sx, sz] = border ? atWall(x, z) : [at[0] + ((x - at[0]) * radius) / distance, at[1] + ((z - at[1]) * radius) / distance]
      return new Vector3(sx, turfAt(sx, sz), sz)
    }
  }
  return new Vector3(x, height, z)
}

function finishAt(x: number, z: number): Finish {
  const wild = Math.sin(x * 3.1 + 0.6) * 0.12 + Math.sin(x * 7.3) * 0.05
  return z > 1.12 + wild || x < -1.16 + wild * 0.6 ? rough : fairway
}

/** The course as one gently rolling sheet, cut square at the edges of the plinth. */
function turfSheet(s: Sculptor, cells: number): void {
  const cell = (2 * EDGE) / cells
  const at = (i: number) => (i === cells ? EDGE : -EDGE + cell * i)
  const every = Array.from({ length: cells + 1 }, (_, i) => i)
  const heights = every.map((i) => every.map((j) => turfAt(at(i), at(j))))
  const height = (i: number, j: number) => heights[Math.min(cells, Math.max(0, i))][Math.min(cells, Math.max(0, j))]
  const points = every.map((i) => every.map((j) => turfPoint(at(i), at(j), heights[i][j], cell)))
  const grid = every.map((i) => every.map((j) => {
    const slope = new Vector3(height(i - 1, j) - height(i + 1, j), 2 * cell, height(i, j - 1) - height(i, j + 1)).normalize()
    return s.vertex(points[i][j], slope, finishAt(at(i), at(j)))
  }))
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) s.quad(grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j])
  // the cut edge, like a slice of turf, left open where the burn and its walls fill it
  const side = (line: Vector3[], out: Vector3) => {
    for (let i = 0; i < cells; i++) {
      const [a, b] = [line[i], line[i + 1]]
      if (a.y === DUG || b.y === DUG) continue
      const foot = (p: Vector3) => p.clone().setY(BASE - 0.01)
      const [p, q, r, t] = [foot(a), foot(b), b, a].map((point) => s.vertex(point, out, P.sandstone))
      s.quad(p, q, r, t)
    }
  }
  side(every.map((i) => points[i][cells]), new Vector3(0, 0, 1))
  side(every.map((i) => points[cells - i][0]), new Vector3(0, 0, -1))
  side(every.map((i) => points[cells][cells - i]), new Vector3(1, 0, 0))
  side(points[0], new Vector3(-1, 0, 0))
}

/** The putting surface and its collar, laid over the turf so their edges are true curves. */
function puttingGreen(s: Sculptor, points: number): void {
  const place = (r: number, angle: number, lift: number) => {
    const [x, z] = [PIN[0] + Math.sin(angle) * r * 1.15, PIN[1] + Math.cos(angle) * r * (1 + 0.06 * Math.sin(angle * 2))]
    return new Vector3(x, turfAt(x, z) + lift, z)
  }
  for (const [reach, lift, finish] of [[0.47, 0.006, collar], [0.42, 0.01, green]] as const) {
    sheet(s, points, 5, (u, v) => place(Math.max(v, 1e-3) * reach, u * Math.PI * 2, v === 1 ? -0.012 : lift), finish, true)
  }
}

/** Water between low stone walls, kept inside the plinth. */
function burn(s: Sculptor, steps: number): void {
  const inside = smooth(BURN, steps).filter(([x, z]) => Math.abs(x) <= EDGE && Math.abs(z) <= EDGE)
  const [first, last] = [inside[0], inside[inside.length - 1]]
  const line: PlanPoint[] = [[first[0], EDGE], ...inside, [EDGE, last[1]]]
  prism(s, ribbon(line, -BURN_HALF, BURN_HALF), BASE, WATER, burnWater)
  for (const side of [-1, 1]) {
    const bank = [side * BURN_HALF, side * (BURN_HALF + BANK)]
    for (let i = 0; i < line.length - 1; i++) {
      const piece = [line[i], line[i + 1]]
      const inner = offset(line, bank[0]).slice(i, i + 2)
      const outer = offset(line, bank[1]).slice(i, i + 2)
      const [x, z] = [(piece[0][0] + piece[1][0]) / 2, (piece[0][1] + piece[1][1]) / 2]
      const clip = ([px, pz]: PlanPoint): PlanPoint => [Math.min(EDGE, px), Math.min(EDGE, pz)]
      prism(s, [...inner, ...outer.reverse()].map(clip), BASE, turfAt(x, z) + 0.008, P.granite)
    }
  }
}

export function links(s: Sculptor, high: boolean): void {
  turfSheet(s, high ? 62 : 34)
  puttingGreen(s, high ? 40 : 20)
  burn(s, high ? 26 : 14)
}
