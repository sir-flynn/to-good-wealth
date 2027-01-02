import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { arc, type Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { oval } from '../curves'
import { bicycles, type Parked } from './bicycle'
import { anybody, type Somebody, setPeople } from './figures'
import { COURT, GARDEN, HELIX, POOL, STONE, TABLE, TIMBER } from './measures'
import { glows, rod, solid, tube } from './parts'

const ROUND = Math.PI * 2
/** One strand is brass and the other silver. A pair of rungs has the colours of two partners, as the letters of the code always go together. */
const [BRASS, SILVER] = ['#a8763c', '#b4b6ba']
const BASES = ['#9c4a32', '#6b4a8e', '#b5832f', '#5b7388']
const SEQUENCE = [0, 2, 3, 1, 0, 0, 2, 1, 3, 2, 0, 1, 1, 3, 2, 0, 3, 1, 2, 2, 0]
const PARTNER = [1, 0, 3, 2]

/** The double helix: right-handed, two turns, one groove clearly wider than the other. */
function helix(k: Kit, fine: boolean) {
  const { radius, thick, foot, high, turn, apart, from } = HELIX
  const [cu, cv] = POOL.at
  const at = (y: number, offset: number): Point => {
    const a = from + y / turn * ROUND + offset
    return [cu + Math.sin(a) * radius, foot + y, cv + Math.cos(a) * radius]
  }
  const steps = fine ? 72 : 40
  for (const [offset, colour] of [[0, BRASS], [apart, SILVER]] as const) {
    tube(k, 'strand', Array.from({ length: steps + 1 }, (_, i) => at(high * i / steps, offset)), thick, colour, fine ? 10 : 6)
    for (const y of [0, high]) { // round ends
      const [u, h, v] = at(y, offset)
      k.lathe('strand', u, v, [[0, h - thick], [thick * 0.8, h - thick * 0.6], [thick, h], [thick * 0.8, h + thick * 0.6], [0, h + thick]], colour, fine ? 10 : 6)
    }
  }
  const pairs = SEQUENCE.length
  for (const [i, base] of SEQUENCE.entries()) {
    const y = (i + 0.5) / pairs * high
    const [a, b] = [at(y, 0), at(y, apart)]
    const middle: Point = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]
    rod(k, 'strand', a, middle, 0.095, BASES[base], fine ? 8 : 5)
    rod(k, 'strand', middle, b, 0.095, BASES[PARTNER[base]], fine ? 8 : 5)
  }
  // what it stands on: a low round stone just above the water, with lamps set round it
  k.lathe('ashlar', cu, cv, [[2.25, 0], [2.25, 0.38], [2.15, 0.44], [0, 0.44]], '#a39b8c', fine ? 36 : 18)
  for (let i = 0; i < 8; i++) k.lathe('glowing', cu + Math.sin(i * ROUND / 8) * 1.95, cv + Math.cos(i * ROUND / 8) * 1.95, [[0.11, 0.43], [0.11, 0.47], [0, 0.48]], '#ffdcae', 6)
}

/** The round pool, its broad rim to sit on, and a line of light under its lip. */
function pool({ k, to, detail }: Work) {
  const [u, v] = POOL.at
  const { radius, rim, water } = POOL
  const sides = detail.mouldings ? 64 : 36
  k.group = 'own pool'
  k.lathe('ashlar', u, v, [[radius + 0.62, 0], [radius + 0.62, rim - 0.1], [radius + 0.7, rim - 0.08], [radius + 0.7, rim - 0.02], [radius + 0.66, rim], [radius, rim], [radius, rim - 0.07], [radius + 0.05, rim - 0.07]], '#c3b8a4', sides)
  k.lathe('glowing', u, v, [[radius + 0.05, rim - 0.07], [radius + 0.05, water - 0.1]], '#e0a868', sides)
  const position: number[] = []
  for (let i = 0; i < sides; i++) for (const [r, a] of [[0, 0], [radius + 0.06, i], [radius + 0.06, i + 1]]) position.push(u + Math.sin(a / sides * ROUND) * r, water, v + Math.cos(a / sides * ROUND) * r)
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), metres: values(position.flatMap((each, i) => (i % 3 === 1 ? [] : [each])), 2), color: values(position.map(() => 1), 3) }), { name: 'own pool water', frame: 'building', finish: 'basin', receives: true })
  k.group = 'own helix'
  helix(k, detail.mouldings)
}

/** The stone of the court and of the path, in one level sheet with a kerb round it, and lights let into it along the way. */
function paving({ k, detail }: Work) {
  k.group = 'own court'
  const { half, to, top } = COURT
  const sheet = (u0: number, v0: number, u1: number, v1: number, step = 15) => {
    for (let u = u0; u < u1 - 0.01; u += step) for (let v = v0; v < v1 - 0.01; v += step) {
      const [a, b] = [Math.min(u1, u + step), Math.min(v1, v + step)]
      k.quad('court', [u, top, b], [a, top, b], [a, top, v], [u, top, v], STONE)
    }
  }
  sheet(-half, 26.5, half, to)
  sheet(-35, -32, -9.5, 26.5)
  sheet(9.5, -32, 35, 26.5)
  sheet(-9.5, -32, 9.5, -25)
  for (const [u0, v0, u1, v1] of [[-half - 0.25, 29, -half, to], [half, 29, half + 0.25, to], [-half - 0.25, to, -4.6, to + 0.25], [4.6, to, half + 0.25, to + 0.25]]) k.box('ashlar', [u0, -0.3, v0], [u1, top + 0.03, v1], '#a59d8e')
  for (const u of [-5.4, 5.4]) for (let v = 32; v < 74; v += detail.mouldings ? 3.5 : 7) {
    if (Math.hypot(u - POOL.at[0], v - POOL.at[1]) < 9) continue
    k.box('glowing', [u - 0.07, top, v - 0.35], [u + 0.07, top + 0.012, v + 0.35], '#ffd2a0')
  }
  // long seats of stone and timber, and planters with clipped grass, that lead the eye to the doors
  for (const side of [-1, 1]) for (const v of [-29.9, 37, 66]) {
    k.box('ashlar', [side * 12.5 - 2.4, 0, v - 0.45], [side * 12.5 + 2.4, 0.4, v + 0.45], '#aaa190')
    k.box('boards', [side * 12.5 - 2.3, 0.4, v - 0.4], [side * 12.5 + 2.3, 0.47, v + 0.4], TIMBER)
    k.box('glowing', [side * 12.5 - 2.42, 0.1, v - 0.4], [side * 12.5 + 2.42, 0.14, v + 0.4], '#d49a5c')
  }
}

/** The garden of remembering: a round lawn with one cherry in blossom, a bench, and eleven low stones with a light in each. */
function garden(work: Work, people: Somebody[]) {
  const { k, to, flowers, whole, detail } = work
  const [u, v] = GARDEN
  k.group = 'own garden'
  k.lathe('ashlar', u, v, [[6.9, 0], [6.9, COURT.top + 0.12], [6.55, COURT.top + 0.12], [6.5, 0.05]], '#b3a996', detail.mouldings ? 48 : 24)
  k.lathe('turf', u, v, [[6.55, 0.14], [5, 0.24], [2, 0.34], [0, 0.36]], '#54702f', detail.mouldings ? 40 : 20)
  arc(GARDEN, 5.6, 0.9, 4.6, 10).forEach(([a, b], i) => {
    const high = 0.42 + i % 3 * 0.1
    k.lathe('ashlar', a, b, [[0.25, 0.05], [0.22, high], [0.14, high + 0.04], [0.14, high]], '#b5ab99', 8)
    k.lathe('glowing', a, b, [[0.13, high + 0.02], [0.14, high + 0.12], [0, high + 0.2]], '#ffb56a', 8)
  })
  // the cherry: a stem that forks low, and its blossom in clouds
  const random = chance(71)
  const [tu, tv] = [u - 1.2, v - 1.4]
  const fork: Point = [tu + 0.1, 2, tv]
  tube(k, 'bark', [[tu, 0.1, tv], [tu - 0.08, 1, tv + 0.05], fork], 0.17, '#4f3b35', 7)
  const clouds: [Point, number][] = []
  for (let i = 0; i < 12; i++) { // seven round about, four over them, and one on top
    const a = i < 7 ? i * 0.9 : i * 1.57 + 0.5
    const out = i < 7 ? 2.3 + random() * 1.1 : i < 11 ? 1.3 + random() * 0.5 : 0.1
    const end: Point = [tu + Math.sin(a) * out, (i < 7 ? 3.4 : i < 11 ? 4.9 : 5.9) + random() * 0.6, tv + Math.cos(a) * out]
    tube(k, 'bark', [fork, [fork[0] + (end[0] - fork[0]) * 0.45, fork[1] + (end[1] - fork[1]) * 0.62, fork[2] + (end[2] - fork[2]) * 0.45], end], 0.07, '#57413a', 5)
    clouds.push([end, 1.1 + random() * 0.45])
  }
  const PINKS = ['#f2d3dc', '#e9b9c8', '#f8e6ea', '#dfa3b8']
  const many = whole ? 110 : detail.shadows ? 56 : 32
  const size = whole ? 0.62 : 0.95
  flowers(clouds.flatMap(([[a, y, b], r]) => Array.from({ length: many }, () => {
    const [t, s, out] = [random() * ROUND, random() * 2 - 1, r * Math.cbrt(0.35 + 0.65 * random())]
    const flat = Math.sqrt(1 - s * s)
    return { at: [a + Math.sin(t) * flat * out, b + Math.cos(t) * flat * out] as const, y: y + s * out * 0.72, size: size * (0.7 + random() * 0.6), colour: PINKS[Math.floor(random() * 4)] }
  })), 'flower', true)
  k.group = 'own fallen petals'
  for (let i = 0; i < (whole ? 420 : 90); i++) {
    const [a, r, s] = [random() * ROUND, Math.sqrt(random()) * 5.9, whole ? 0.05 + random() * 0.05 : 0.11]
    const [x, z, t] = [u - 0.5 + Math.sin(a) * r * 0.9, v - 0.5 + Math.cos(a) * r * 0.9, random() * 3]
    const y = 0.385 - 0.2 * (Math.hypot(x - u, z - v) / 6) ** 2 + 0.02
    const corner = (n: number): Point => [x + Math.sin(t + n * ROUND / 4) * s, y, z + Math.cos(t + n * ROUND / 4) * s * 0.7]
    k.quad('painted', corner(0), corner(1), corner(2), corner(3), PINKS[i % 4])
  }
  if (detail.mirror) { // and a few that are still in the air
    const petal = () => shapeOf({ position: values([-1, 0, 0.6, 1, 0, 0.6, 0.7, 0.3, -0.7, -1, 0, 0.6, 0.7, 0.3, -0.7, -0.7, 0.3, -0.7], 3), normal: values(Array.from({ length: 18 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3) })
    to.crowd(to.shape('petal', petal), Array.from({ length: 90 }, () => ({ at: [tu + (random() - 0.5) * 8, 0.4 + random() * 3.4, tv + (random() - 0.5) * 8] as const, turn: random() * 6, size: 0.035 + random() * 0.025, colour: new Color(PINKS[Math.floor(random() * 4)]) })), { name: 'flowers in the air', frame: 'building', finish: 'petals', spare: 'detail' })
  }
  k.group = 'own garden'
  const [bu, bv] = [u + 2.1, v + 2.4] // the bench, and somebody on it who looks at the tree
  k.box('boards', [bu - 0.85, 0.68, bv - 0.22], [bu + 0.85, 0.74, bv + 0.22], TIMBER, '')
  k.box('boards', [bu - 0.85, 0.92, bv + 0.2], [bu + 0.85, 1.16, bv + 0.25], TIMBER, '')
  for (const x of [-0.7, 0.7]) k.box('iron', [bu + x - 0.03, 0.15, bv - 0.18], [bu + x + 0.03, 1.1, bv + 0.24], '#2a2c2e')
  people.push({ u: bu - 0.3, v: bv, y: 0.25, turn: Math.PI, pose: 'sit', coat: '#5d3350', hair: '#b9b2a8', skin: '#d8a888', legs: '#3a3c44' })
}

/** Three colleagues who have taken an argument outside, round a table with a sheet of paper on it. */
function table({ k, detail }: Work, people: Somebody[]) {
  const [u, v] = TABLE
  const y = COURT.top
  k.group = 'own table'
  k.lathe('painted', u, v, [[0.34, y], [0.34, y + 0.05], [0.06, y + 0.08], [0.06, y + 0.7], [0.78, y + 0.72], [0.78, y + 0.77], [0, y + 0.77]], '#d5cebf', detail.mouldings ? 22 : 10)
  k.quad('painted', [u - 0.36, y + 0.78, v + 0.2], [u + 0.3, y + 0.78, v + 0.32], [u + 0.38, y + 0.78, v - 0.18], [u - 0.28, y + 0.78, v - 0.3], '#ebe7dc')
  k.lathe('glowing', u + 0.1, v - 0.45, [[0.05, y + 0.77], [0.08, y + 0.9], [0.02, y + 0.98], [0, y + 0.99]], '#ffbf80', 7)
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + i * 2.1
    const [x, z] = [u + Math.sin(a) * 1.15, v + Math.cos(a) * 1.15]
    solid(k, 'boards', oval([x, z], 0.24, 0.24, 0, 360, 10).slice(1), y + 0.4, y + 0.46, TIMBER, 'tb')
    k.lathe('iron', x, z, [[0.2, y], [0.03, y + 0.06], [0.03, y + 0.42]], '#2a2c2e', 6)
    people.push({ u: x, v: z, y: y - 0.02, turn: a + Math.PI, pose: i === 1 ? 'sit' : 'argue', ...anybody(i * 2 + 1, i !== 1), ...(i === 1 && { coat: '#3e5a49' }) })
  }
}

/** Sixty bicycles in racks along the right arm, and ten more leaning on lamp posts. */
function racks({ k, to, whole, detail }: Work) {
  const random = chance(60)
  const stands: Parked[] = []
  const y = COURT.top
  k.group = 'own racks'
  for (const [row, u] of [32.6, 28].entries()) {
    const [from, count] = row ? [31.6, 24] : [24.5, 36]
    for (let i = 0; i < count; i++) {
      const v = from + i * 0.64
      if (row && Math.hypot(u - TABLE[0], v - TABLE[1]) < 4) continue
      if (i % 2 === 0) for (const end of [-0.35, 0.35]) rod(k, 'steel', [u + end, y, v + 0.3], [u + end, y + 0.78, v + 0.3], 0.025, '#a7abad', 4)
      if (i % 2 === 0) rod(k, 'steel', [u - 0.35, y + 0.78, v + 0.3], [u + 0.35, y + 0.78, v + 0.3], 0.025, '#a7abad', 4)
      if (!whole && i % 2) continue
      stands.push({ at: [u + random() * 0.16 - 0.08, y, v], turn: Math.PI / 2 * (random() < 0.5 ? 1 : -1) + random() * 0.14 - 0.07, colour: i * 3 + row })
    }
  }
  bicycles(to, stands, detail.mouldings)
}

/** Slim posts along the court, whose upper third is a lamp. */
function lights(work: Work) {
  const { k } = work
  k.group = 'own lamp posts'
  const spots: Spot[] = [-1, 1].flatMap((side) => [33.5, 46, 63, 72.4].map((v): Spot => [side * (v === 46 ? 11.5 : 9.4), v]))
  for (const [u, v] of spots) {
    k.lathe('iron', u, v, [[0.085, 0], [0.085, 2.5]], '#5a5e61', 8)
    k.lathe('glowing', u, v, [[0.075, 2.5], [0.075, 3.9]], '#ffd6a0', 8)
    k.lathe('iron', u, v, [[0.085, 3.9], [0.085, 3.98], [0, 3.99]], '#5a5e61', 8)
  }
  glows(work, [...spots.map(([u, v]) => ({ u, v, y: 3.2, wide: 0.8, reach: 5 })), { u: GARDEN[0], v: GARDEN[1], y: 1.2, wide: 0, reach: 8 }], COURT.top, 'court')
}

export function court(work: Work) {
  paving(work)
  pool(work)
  const people: Somebody[] = []
  garden(work, people)
  table(work, people)
  racks(work)
  lights(work)
  const some: Somebody[] = [
    { u: 5.2, v: 41.5, turn: Math.PI + 0.15, pose: 'walk', ...anybody(6) }, { u: 6.1, v: 41.2, turn: Math.PI + 0.1, pose: 'walk', ...anybody(9, true) }, { u: -6.2, v: 36.5, turn: 0.4, pose: 'walk', ...anybody(12) },
  ]
  if (work.whole) some.push({ u: -10.7, v: 37.1, turn: 0, pose: 'sit', ...anybody(15) }, { u: -12, v: 37.1, turn: 0.3, pose: 'sit', ...anybody(18) }, { u: 9.2, v: 57.4, turn: -2.2, ...anybody(21) }, { u: 10, v: 56.6, turn: -1, ...anybody(23, true) }, { u: -1.4, v: 32.6, turn: 3, pose: 'walk', ...anybody(26) }, { u: 14, v: 41, turn: 2.2, pose: 'walk', ...anybody(29) })
  setPeople(work, [...people, ...some.map((each) => ({ y: COURT.top, ...each }))], 'people outside')
}
