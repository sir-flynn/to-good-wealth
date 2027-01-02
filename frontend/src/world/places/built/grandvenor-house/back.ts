import type { Point, Spot } from '../../kit/building/Faces'
import { flight, rail } from '../../kit/building/classical'
import { type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, wall } from '../../kit/building/Walls'
import { dress, gable, pillar, sash } from './house'
import type { Work } from '../kind'
import { ball, limb, lump } from './draw'
import { BACK, BOWS, BRICK, CORNICE, HALF, IRON, LAWN, LEAD, LOWER, PAINT, PLINTH, RUBBED, STONE, TERRACE, UPPER } from './measures'

const RAD = Math.PI / 180
const RADIUS = (BOWS.half ** 2 + BOWS.out ** 2) / 2 / BOWS.out
/** Where each face of a bow begins and ends, in degrees from its middle. */
const TURNS = [-77, -62, -20, 20, 62, 77]
const LIGHTS = [-1.33, -0.444, 0.444, 1.33]

/** The outline of a bow, as whoever walks clockwise about the house meets it. */
const bowLine = (u: number, by = 0, finer = 1): Spot[] => TURNS.flatMap((turn, i) => (i && finer > 1 ? Array.from({ length: finer }, (_, n) => TURNS[i - 1] + (turn - TURNS[i - 1]) * (n + 1) / finer) : [turn]))
  .map((turn): Spot => [u + Math.sin(turn * RAD) * (RADIUS + by), BACK - BOWS.out + RADIUS - Math.cos(turn * RAD) * (RADIUS + by)])

/** A curved bay of one storey: a glass door to the terrace between two windows, and an iron rail about the balcony on its roof. */
function bow(k: Kit, u: number) {
  const line = bowLine(u)
  const { top } = BOWS
  line.slice(1).forEach((b, i) => {
    const W = wall(line[i], b)
    const openings = i === 2 ? [sash(W.length / 2, 1.24, TERRACE.top + 0.02, 3.3, true, { type: GLAZING.sashes, nx: 4, ny: 6, sill: false })]
      : i % 2 ? [sash(W.length / 2, 1.2, LOWER.foot + 0.1, LOWER.high, u === 0 || i === 1)] : []
    k.front('bricks', W, -0.6, top - 0.42, openings, BRICK)
    for (const each of openings) dress(k, W, each, { arch: i !== 2 })
  })
  const round = bowLine(u, 0, k.fine ? 3 : 1)
  k.sweep('ashlar', round, [[0, top - 0.44], [0.07, top - 0.4], [0.07, top - 0.26], [0.28, top - 0.18], [0.28, top - 0.06], [0.33, top], [-0.3, top + 0.03]], STONE, false)
  k.cap('seamed', round, top + 0.02, LEAD)
  k.sweep('bricks', line, [[0.05, -0.6], [0.05, TERRACE.top + 0.1], [0, TERRACE.top + 0.14]], RUBBED, false)
  rail(k, offset(round, -0.08, false), top + 0.03, 1, IRON)
}

/** A round table with four chairs, and two stone urns with flowers at the head of the steps. */
export function furniture(work: Work) {
  const { k, flowers, random } = work
  const { half, out, top, steps } = TERRACE
  for (const side of [-1, 1]) {
    const [u, v] = [side * (steps + 1.1), out + 0.9]
    k.lathe('ashlar', u, v, [[0.3, top], [0.3, top + 0.1], [0.12, top + 0.18], [0.14, top + 0.3], [0.36, top + 0.5], [0.42, top + 0.72], [0.5, top + 0.78], [0.44, top + 0.8], [0.4, top + 0.74], [0, top + 0.72]], STONE, k.fine ? 16 : 9)
    flowers(Array.from({ length: 9 }, () => ({ at: [u + random() * 0.5 - 0.25, v + random() * 0.5 - 0.25] as const, y: top + 0.74 + random() * 0.22, size: 0.42, colour: ['#f0ecdf', '#e3cbd6'][Math.floor(random() * 2)] })), 'flower', true)
  }
  if (!work.whole) return
  const [tu, tv] = [half - 2.6, out + 1.7]
  k.lathe('iron', tu, tv, [[0.34, top], [0.05, top + 0.08], [0.04, top + 0.7], [0.62, top + 0.72], [0.62, top + 0.75], [0, top + 0.752]], IRON, 20)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.5
    const at = (x: number, y: number, z: number): Point => [tu + Math.sin(a) * z + Math.cos(a) * x, top + y, tv + Math.cos(a) * z - Math.sin(a) * x]
    for (const x of [-0.2, 0.2]) {
      limb(k, 'iron', at(x, 0, 0.72), at(x, 0.45, 0.74), 0.014, 0.014, IRON, 4)
      limb(k, 'iron', at(x, 0, 1.16), at(x, 0.94, 1.2), 0.014, 0.014, IRON, 4)
      limb(k, 'iron', at(x / 3, 0.45, 1.15), at(x / 2.4, 0.9, 1.19), 0.009, 0.009, IRON, 4)
    }
    for (const [y, z] of [[0.94, 1.2], [0.62, 1.17]]) limb(k, 'iron', at(-0.2, y, z), at(0.2, y, z), 0.014, 0.014, IRON, 4)
    lump(k, 'canvas', at(0, 0.48, 0.95), [0.22, 0.045, 0.23], '#d9d2bf', a, 10)
  }
}

/** The side that looks down the lawn. */
export function gardenSide(k: Kit) {
  const W = wall([-HALF, BACK], [HALF, BACK])
  const at = (u: number) => u + HALF
  const windows = [-4.26, 4.26].flatMap((u) => [sash(at(u), 1.2, LOWER.foot, LOWER.high, u > 0), sash(at(u), 1.2, UPPER.foot, UPPER.high, u < 0, { floor: 1 })])
  const lights = BOWS.at.flatMap((u, i) => LIGHTS.map((d) => sash(at(u + d), 0.72, BOWS.top + 0.24, 3.35, i === 1 || (i === 2 && d > 0), { nx: 2, ny: 5, floor: 1, sill: false })))
  k.front('bricks', W, PLINTH, CORNICE - 0.5, [...windows, ...lights], BRICK)
  for (const each of windows) dress(k, W, each)
  for (const u of BOWS.at) { // a white band over the four lights, and posts between them
    k.block('painted', W, at(u - 1.78), at(u + 1.78), BOWS.top + 3.59, BOWS.top + 3.8, -0.02, 0.1, PAINT)
    for (const d of [-1.74, -0.887, 0, 0.887, 1.74]) k.block('painted', W, at(u + d) - 0.06, at(u + d) + 0.06, BOWS.top, BOWS.top + 3.6, -0.02, 0.06, PAINT, 'bt')
  }
  for (const u of [-5.58, -3, 3, 5.58]) pillar(k, W, at(u), CORNICE - 0.62)
  for (const u of BOWS.at) bow(k, u)
  gable(k, wall([-3.2, BACK], [3.2, BACK]), 3.2, { half: 3.2, foot: CORNICE, top: 12.1, deep: 2.4, eye: 0.72, lit: false })

  const { half, out, top, steps } = TERRACE
  k.box('slabs', [-half, -0.8, out], [half, top, BACK + 0.1], '#cfc6b3')
  k.sweep('ashlar', [[-half, BACK], [-half, out], [half, out], [half, BACK]], [[0, top - 0.14], [0.08, top - 0.12], [0.08, top], [-0.34, top + 0.012]], STONE, false)
  flight(k, 'slabs', -steps, steps, out, top, LAWN.from > out ? 0 : -0.02, { way: -1, tread: 0.42, rise: 0.15, colour: STONE })
  for (const side of [-1, 1]) {
    const line: Spot[] = side > 0 ? [[steps + 0.3, out + 0.16], [half - 0.16, out + 0.16], [half - 0.16, BACK + 0.2]] : [[-half + 0.16, BACK + 0.2], [-half + 0.16, out + 0.16], [-steps - 0.3, out + 0.16]]
    rail(k, line, top, 0.98, IRON)
    for (const u of [steps + 0.3, half - 0.16]) {
      k.box('ashlar', [side * u - 0.2, -0.6, out - 0.02], [side * u + 0.2, top + 1, out + 0.38], STONE)
      k.box('ashlar', [side * u - 0.25, top + 1, out - 0.07], [side * u + 0.25, top + 1.1, out + 0.43], STONE, '')
      ball(k, side * u, out + 0.18, top + 1.1, 0.2, STONE, k.fine ? 12 : 8)
    }
  }
}
