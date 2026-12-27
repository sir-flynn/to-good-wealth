import { MathUtils } from 'three'
import { facing, placer } from '../../kit/placing/placer'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { casement } from './casement'
import * as F from './finishes'
import { EAVES, GROUND, LOWER, MIDDLE, RANGE, RIGHT, SUNROOM, UPPER, WING } from './plan'
import { bayRoof, sweptHip } from './roof'

/** Curved bays of two storeys, glazed right round. */
const BAY = { radius: 0.165, faces: 6, sweep: 1.4 }

const curve = (x: number, z: number, radius: number, from: number, to: number, steps: number): PlanPoint[] =>
  Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
    const a = MathUtils.lerp(from, to, i / steps)
    return [x + Math.sin(a) * radius, z + Math.cos(a) * radius]
  })

function bay(s: Sculptor, x: number, high: boolean): void {
  const z = WING.front
  const plan = (by: number): PlanPoint[] => {
    const arc = curve(x, z, BAY.radius + by, -BAY.sweep, BAY.sweep, BAY.faces)
    return [[arc[0][0], z - 0.03], ...arc, [arc[BAY.faces][0], z - 0.03]]
  }
  prism(s, plan(0), GROUND - 0.05, EAVES, F.render)
  prism(s, plan(0.006), GROUND - 0.05, GROUND + 0.045, F.softBrick)
  if (high) prism(s, plan(0.009), UPPER.y - 0.075, UPPER.y - 0.06, F.band)
  if (high) for (const floor of [LOWER, UPPER]) prism(s, plan(0.012), floor.y - 0.016, floor.y - 0.004, F.paleBrick)
  const turn = (BAY.sweep * 2) / BAY.faces
  const reach = BAY.radius * Math.cos(turn / 2)
  const width = 2 * BAY.radius * Math.sin(turn / 2) - 0.012
  for (let i = 0; i < BAY.faces; i++) {
    const a = -BAY.sweep + turn * (i + 0.5)
    const face = facing(x + Math.sin(a) * reach, z + Math.cos(a) * reach, a)
    for (const floor of [LOWER, UPPER]) casement(s, face, { x: 0, ...floor, width, lights: 1, sill: false }, high)
  }
  bayRoof(s, x, z, BAY.radius + 0.042, 0.13, high)
}

/** A slim balcony rail: posts and three level tubes along a line. */
function railing(s: Sculptor, line: readonly PlanPoint[], foot: number, high: boolean): void {
  for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i]
    placer(s, 0)([x - 0.003, x + 0.003], [foot, foot + 0.066], [z - 0.003, z + 0.003], F.rail)
    if (i > 0) for (const y of high ? [0.024, 0.044, 0.066] : [0.066]) wall(s, line[i - 1], line[i], [foot + y - 0.0025, foot + y + 0.0025], 0.005, F.rail)
  }
}

/** Between the bays: doors to the terrace under a rounded balcony, and one small dormer in the tiles. */
function middle(s: Sculptor, high: boolean): void {
  const face = facing(MIDDLE, RANGE.front, 0)
  const put = placer(s, high ? 0.002 : 0, face)
  casement(s, face, { x: 0, y: GROUND + 0.03, width: 0.15, height: 0.18, lights: 4, bars: 4, sill: false }, high)
  for (const side of [-1, 1]) casement(s, face, { x: side * 0.155, ...LOWER, width: 0.085, lights: 2 }, high)
  casement(s, face, { x: 0, y: UPPER.y - 0.055, width: 0.1, height: UPPER.height + 0.055, lights: 2, bars: 4, sill: false }, high)
  for (const side of [-1, 1]) casement(s, face, { x: side * 0.145, ...UPPER, width: 0.1, lights: 2 }, high)
  put([-0.09, 0.09], [GROUND - 0.03, GROUND + 0.028], [0, 0.05], F.flagstone)

  const floor = UPPER.y - 0.075
  const edge = (by: number): PlanPoint[] => [
    [MIDDLE - 0.11 - by, RANGE.front], ...curve(MIDDLE - 0.05, RANGE.front + 0.05, 0.06 + by, -Math.PI / 2, 0, high ? 5 : 2),
    ...curve(MIDDLE + 0.05, RANGE.front + 0.05, 0.06 + by, 0, Math.PI / 2, high ? 5 : 2), [MIDDLE + 0.11 + by, RANGE.front],
  ]
  prism(s, edge(0), floor, floor + 0.016, F.band)
  railing(s, edge(-0.006), floor + 0.016, high)

  const [front, half, top] = [RANGE.front - 0.045, 0.06, EAVES + 0.13]
  placer(s, 0)([MIDDLE - half, MIDDLE + half], [EAVES + 0.03, top], [front - 0.14, front], F.render)
  casement(s, facing(MIDDLE, front, 0), { x: 0, y: EAVES + 0.063, width: 0.088, height: 0.058, lights: 2, bars: 2, sill: false }, high)
  sweptHip(s, [MIDDLE - half, MIDDLE + half], [front - 0.2, front], top, 0.075, high, { overhang: 0.018, inset: 0.004, rise: 0.01 })
}

/** A single storey of glass with a rounded corner, its flat roof railed for the bedroom above. */
function sunroom(s: Sculptor, high: boolean): void {
  const { out, back, front, top } = SUNROOM
  const r = 0.12
  const steps = 3
  const plan = (by: number): PlanPoint[] => [[RIGHT - 0.02, back - by], [out + by, back - by], ...curve(out - r, front - r, r + by, Math.PI / 2, 0, steps), [RIGHT - 0.02, front + by]]
  prism(s, plan(0), GROUND - 0.05, top, F.render)
  prism(s, plan(0.006), GROUND - 0.05, GROUND + 0.045, F.softBrick)
  prism(s, plan(0.022), top, top + 0.02, F.band)
  prism(s, plan(0.006), top + 0.02, top + 0.024, F.lead)
  const glass = { y: GROUND + 0.055, height: 0.16, bars: 4, sill: false }
  casement(s, facing(0, front, 0), { x: (RIGHT + 0.03 + out - r) / 2, width: out - r - RIGHT - 0.03, lights: 3, ...glass }, high)
  casement(s, facing(out, 0, Math.PI / 2), { x: -(back + 0.03 + front - r) / 2, width: front - r - back - 0.04, lights: 4, ...glass }, high)
  const turn = Math.PI / 2 / steps
  for (let i = 0; i < steps; i++) {
    const a = turn * (i + 0.5)
    const reach = r * Math.cos(turn / 2)
    casement(s, facing(out - r + Math.sin(a) * reach, front - r + Math.cos(a) * reach, a), { x: 0, width: 2 * r * Math.sin(turn / 2) - 0.01, lights: 1, ...glass }, high)
  }
  const edge = plan(0.008)
  railing(s, [edge[0], [(edge[0][0] + edge[1][0]) / 2, edge[0][1]], edge[1], [edge[1][0], (edge[1][1] + edge[2][1]) / 2], ...edge.slice(2, -1), [RIGHT + 0.09, front + 0.008], [RIGHT + 0.004, front + 0.008]], top + 0.024, high)
  // the way out on to it
  casement(s, facing(RIGHT, 0, Math.PI / 2), { x: 0.63, y: top + 0.04, width: 0.075, height: 0.17, lights: 2, sill: false }, high)
}

/** The side that looks over the lawn to the gallop. */
export function gardenFront(s: Sculptor, high: boolean): void {
  for (const side of [-1, 1]) bay(s, MIDDLE + side * WING.offset, high)
  middle(s, high)
  sunroom(s, high)
}
