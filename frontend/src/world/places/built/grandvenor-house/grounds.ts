import type { Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { flat, oval } from '../curves'
import type { Work } from '../kind'
import { ball, limb } from './draw'
import { BOX, COURT, DRIVE, DRIVE_WIDE, FRONT, GATE, LAWN, RUBBED, SETTS, STONE, TERRACE, WING } from './measures'

/** The drive as a smooth line, or one beside it so many metres to the left of whoever goes out. */
export function driveLine(aside = 0, steps = 5): Spot[] {
  const line = DRIVE.flatMap(([u, v], i): Spot[] => {
    const next = DRIVE[i + 1]
    if (!next) return [[u, v]]
    const [a, d] = [DRIVE[i - 1] ?? [u, v], DRIVE[i + 2] ?? next]
    return Array.from({ length: steps }, (_, n): Spot => { // a curve through every point
      const t = n / steps
      const on = (k: 0 | 1) => 0.5 * (2 * DRIVE[i][k] + (next[k] - a[k]) * t + (2 * a[k] - 5 * DRIVE[i][k] + 4 * next[k] - d[k]) * t * t + (3 * DRIVE[i][k] - a[k] - 3 * next[k] + d[k]) * t ** 3)
      return [on(0), on(1)]
    })
  })
  return aside ? line.map(([u, v], i): Spot => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [u + (b[1] - a[1]) / long * aside, v - (b[0] - a[0]) / long * aside]
  }) : line
}

/** Whether the gravel of the court lies here. */
const inCourt = ([u, v]: Spot, more = 0) => (u / (COURT.wide + more)) ** 2 + ((v - COURT.from) / (COURT.deep + more)) ** 2 < 1
const LINE = driveLine(0, 8)
export const offDrive = (u: number, v: number) => Math.min(...LINE.map(([a, b]) => Math.hypot(a - u, b - v)))
/** The outline of the court, from its right end round its front to its left. */
export const courtLine = (less = 0, from = 90, to = -90, steps = 72): Spot[] => oval([0, COURT.from], COURT.wide - less, COURT.deep - less, from, to, steps)

/** Two rows of pale setts about the court and one on either side of the drive. */
function setts({ k, at }: Work) {
  const row = (line: readonly Spot[], thick: number) => line.length > 1 && alongLine(k, 'ashlar', flat(line), at, { high: 0.07, thick, colour: SETTS, step: 2.5, foot: 0.06 })
  const open = (spot: Spot) => offDrive(...spot) > DRIVE_WIDE / 2 - 0.1
  const outer = courtLine()
  const gap = outer.findIndex((spot) => !open(spot)) // where the drive leaves it
  const end = outer.length - outer.toReversed().findIndex((spot) => !open(spot))
  row(outer.slice(0, gap), 0.24)
  row(outer.slice(end), 0.24)
  row(courtLine(2.6, 84, -84, 36), 0.2)
  for (const side of [-1, 1]) row(driveLine(side * (DRIVE_WIDE / 2 + 0.1), 14).filter((spot) => !inCourt(spot, -0.1) && spot[1] < GATE.v - 0.6), 0.2)
}

/** Leaves the shears have missed on a clipped line. */
function rough({ flowers, at, random, whole }: Work, line: readonly Spot[], high: number, thick: number, per = 30) {
  if (!whole) return
  flowers(line.slice(1).flatMap(([b, d], i) => {
    const [a, c] = line[i]
    const long = Math.hypot(b - a, d - c)
    return Array.from({ length: Math.round(long * per) }, () => {
      const [t, edge] = [random(), (random() - 0.5) * thick * 1.06]
      const [u, v] = [a + (b - a) * t + (d - c) / long * edge, c + (d - c) * t - (b - a) / long * edge]
      return { at: [u, v] as const, y: at(u, v) + high - 0.03 - (Math.abs(edge) > thick * 0.44 ? random() * 0.14 : 0), size: 0.13 + random() * 0.13, colour: ['#48692f', '#3a5628', '#577a3a'][Math.floor(random() * 3)] }
    })
  }), 'hedge', true)
}

/** Box clipped to a cone, of true leaves. */
function cone({ k, at, flowers, whole, random }: Work, u: number, v: number, high: number) {
  const [y, r] = [at(u, v), high * 0.27]
  k.lathe('hedge', u, v, [[r * 0.9, y - 0.1], [r, y + 0.18], [r * 0.52, y + high * 0.52], [0.05, y + high * 0.98], [0, y + high]], BOX, k.fine ? 18 : 9)
  if (!whole) return
  flowers(Array.from({ length: 150 }, () => {
    const t = 1 - Math.sqrt(random())
    const a = random() * 6.3
    const by = r * (1 - t) * 0.98
    return { at: [u + Math.sin(a) * by, v + Math.cos(a) * by] as const, y: y + 0.12 + t * (high - 0.16), size: 0.13 + random() * 0.1, colour: ['#48692f', '#3a5628', '#577a3a'][Math.floor(random() * 3)] }
  }), 'hedge', true)
}

/** The beds against the house, with low brick walls, clipped box, and a clipped round tree with leaves as red as wine on either side. */
function beds(work: Work) {
  const { k, at, plant, flowers, random, whole, detail } = work
  for (const side of [-1, 1]) {
    const [a, b] = [side * 4.5, side * 12.2].sort((p, q) => p - q)
    const face = FRONT + 1.72
    k.box('bricks', [a, -0.4, face - 0.2], [b, 0.36, face], RUBBED)
    k.box('ashlar', [a - 0.04, 0.36, face - 0.25], [b + 0.04, 0.44, face + 0.05], STONE, '')
    for (const u of [a, b - 0.2]) k.box('bricks', [u, -0.4, FRONT], [u + 0.2, 0.36, face - 0.2], RUBBED)
    k.cap('hedge', [[a, FRONT], [b, FRONT], [b, face - 0.1], [a, face - 0.1]], 0.3, '#3a2c20')
    const line: Spot[] = [[a + 0.3, face - 0.62], [b - 0.3, face - 0.62]]
    alongLine(k, 'hedge', flat(line), () => 0.25, { high: 0.66, thick: 0.56, colour: BOX, step: 3 })
    rough({ ...work, at: () => 0.25 }, line, 0.66, 0.56, 44)
    // white hydrangeas between the box and the wall
    const n = whole ? 46 : detail.shadows ? 20 : 14
    flowers(Array.from({ length: n }, (_, i) => ({ at: [a + 0.4 + (i + random() * 0.8) / n * (b - a - 0.8), FRONT + 0.34 + random() * 0.3] as const, y: 0.42 + random() * 0.3, size: whole ? 0.52 : 0.72, colour: ['#e9e6d2', '#dfe2c6', '#f0ece0'][i % 3] })), 'flower', true)
    const tree = side * 9.05
    limb(k, 'canvas', [tree, 0.1, face + 0.75], [tree + 0.03, 1.85, face + 0.75], 0.075, 0.06, '#7b6656', 7)
    plant('maple', [{ at: [tree, face + 0.75], y: 1.1, high: 2.55, wide: 1.28 }], 3)
    k.box('ashlar', [tree - 0.62, -0.4, face + 0.13], [tree + 0.62, 0.1, face + 1.37], STONE)
    k.cap('hedge', [[tree - 0.5, face + 0.25], [tree + 0.5, face + 0.25], [tree + 0.5, face + 1.25], [tree - 0.5, face + 1.25]], 0.11, '#33271c')
    // brick posts with a ball, where the garden walls begin beside the wings
    const post = side * 16.6
    k.box('bricks', [post - 0.48, -0.6, WING.front + 1.3], [post + 0.48, 1.5, WING.front + 2.26], RUBBED)
    k.box('ashlar', [post - 0.57, 1.5, WING.front + 1.21], [post + 0.57, 1.68, WING.front + 2.35], STONE, '')
    ball(k, post, WING.front + 1.78, 1.68, 0.4, STONE, k.fine ? 16 : 9)
    const wallLine: Spot[] = [[side * 17, WING.front + 1.78], [side * 23.4, WING.front + 1.78]]
    alongLine(k, 'bricks', flat(wallLine), at, { high: 1.35, thick: 0.34, colour: RUBBED, step: 3 })
    alongLine(k, 'ashlar', flat(wallLine), (u, v) => at(u, v) + 1.35, { high: 0.09, thick: 0.46, colour: STONE, step: 3, foot: 0 })
  }
}

/** Low curves of box on the lawn about the court, and the cones. */
function topiary(work: Work) {
  const { k, at } = work
  for (const [from, to] of [[88, 62], [-88, -48], [-38, -12]]) {
    const line = oval([0, COURT.from], COURT.wide + 1.35, COURT.deep + 1.35, from, to, 12)
    alongLine(k, 'hedge', flat(line), at, { high: 0.62, thick: 0.66, colour: BOX, step: 2 })
    rough(work, line, 0.62, 0.66, 40)
  }
  for (const [u, v, high] of [[14.9, 7.6, 2.1], [-14.9, 7.6, 2.1], [-1.1, 16.6, 1.9], [13.2, 17.4, 1.9], [4.1, 20.4, 1.8]] as const) cone(work, u, v, high)
}

/** The garden behind: hedges on both sides of the lawn, a long border before one of them, and a stone urn at its end. */
function garden(work: Work) {
  const { k, at, flowers, whole, detail } = work
  const random = chance(77)
  for (const side of [-1, 1]) {
    const line: Spot[] = [[side * (LAWN.half + 3.2), LAWN.from + 2], [side * (LAWN.half + 3.2), LAWN.to + 4], [side * (LAWN.half - 1), LAWN.to - 1.5], [side * 4, LAWN.to - 1.5]]
    alongLine(k, 'hedge', flat(line), at, { high: 2, thick: 1.1, colour: '#35502f', step: 4 })
    const n = whole ? 330 : detail.shadows ? 90 : 60
    const colours = side < 0 ? ['#b9a3d0', '#e7e2ee', '#8f86c4', '#d7a7bd', '#f1ecd8'] : ['#f0ecdd', '#dfe3c8', '#e9c9cf']
    flowers(Array.from({ length: n }, () => {
      const deep = random()
      return { at: [side * (LAWN.half + 0.3 + deep * 1.9), LAWN.from + 1 - random() * 40] as const, size: (whole ? 0.5 : 0.95) + deep * 0.5 + random() * 0.2, colour: colours[Math.floor(random() * colours.length)] }
    }), 'flower', true)
  }
  const v = LAWN.to + 2.2
  const y = at(0, v)
  k.box('ashlar', [-0.75, y - 0.5, v - 0.75], [0.75, y + 0.25, v + 0.75], STONE)
  k.box('ashlar', [-0.5, y + 0.25, v - 0.5], [0.5, y + 1.25, v + 0.5], STONE)
  k.box('ashlar', [-0.6, y + 1.25, v - 0.6], [0.6, y + 1.4, v + 0.6], STONE, '')
  k.lathe('ashlar', 0, v, [[0.34, y + 1.4], [0.34, y + 1.48], [0.13, y + 1.58], [0.13, y + 1.7], [0.42, y + 1.92], [0.52, y + 2.2], [0.48, y + 2.46], [0.64, y + 2.56], [0.6, y + 2.62], [0.44, y + 2.5]], STONE, k.fine ? 20 : 10)
  for (const u of [-10.9, -5.1, 5.1, 10.9]) {
    const middle = TERRACE.out - 0.95
    k.box('hedge', [u - 0.52, -0.3, middle - 0.52], [u + 0.52, 1.1, middle + 0.52], BOX)
    k.lathe('hedge', u, middle, [[0.34, 1.05], [0.43, 1.28], [0.4, 1.5], [0.24, 1.68], [0, 1.74]], BOX, k.fine ? 16 : 8)
    rough({ ...work, at: () => 0 }, [[u - 0.52, middle], [u + 0.52, middle]], 1.1, 1.04, 90)
  }
}

export function grounds(work: Work) {
  setts(work)
  beds(work)
  topiary(work)
  garden(work)
}
