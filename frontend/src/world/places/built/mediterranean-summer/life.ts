import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { figure, HAIRS, type Looks, type Pose, SKINS } from './Figure'
import { CREAM, onRow, QUAY, ROW, SEABED, SOUTH_ROW, SOUTH_SHORE, SQUARE, towards } from './measures'
import { type At, Solid } from '../../kit/building/Solid'

// What goes on along the quays: tables under the blinds and on the square, parasols, people, lamps, bollards, trees in tubs, and two piers.

const RAD = Math.PI / 180
/** The floor of the square rises to the west. */
const floorAt = (u: number, v: number) => (u < SQUARE.east - 7 && v > SQUARE.north - 3 && v < SQUARE.south + 2 ? QUAY + 1.45 * (SQUARE.east - 7 - u) / (SQUARE.east - 7 - SQUARE.west) : QUAY)
/** Before the fronts of the south row: so far along it, and so far out. */
const south = (s: number, out: number): Spot => {
  const [way, off] = [towards(SOUTH_ROW.way), towards(SOUTH_ROW.way - 90)]
  return [SOUTH_ROW.from[0] + way[0] * s + off[0] * out, SOUTH_ROW.from[1] + way[1] * s + off[1] * out]
}
/** The turn of a thing that faces the way a bearing goes. */
const facing = (bearing: number) => Math.PI - bearing * RAD

interface Table { at: Spot; bearing: number; round?: boolean }
function tables(whole: boolean): Table[] {
  const random = chance(3001)
  const all: Table[] = []
  for (let b = ROW.from + 1; b < ROW.to - 1; b += whole ? 0.95 : 2.4) if (Math.sin(b * 1.7) > -0.72) all.push({ at: onRow(b + (random() - 0.5) * 0.14, 1.15 + (Math.round(b / 0.95) % 2) * 1.05), bearing: b + 90 * Math.round(random()) })
  for (let s = 3; s < 54; s += whole ? 2.5 : 6) if (Math.sin(s) > -0.6) all.push({ at: south(s, 1.25), bearing: 45 + 90 * Math.round(random()) })
  // on the square, in three groups under parasols and along its north and west sides
  for (const [u, v, n, m] of [[-136.5, -57, 2, 10], [-130, -60.5, 6, 2], [-130, -27, 6, 2]] as const) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    if (whole || (i + j) % 3 === 0) all.push({ at: [u + i * 2.5 + (random() - 0.5) * 0.4, v + j * 2.6 + (random() - 0.5) * 0.4], bearing: random() * 360, round: true })
  }
  return all
}

function seats(work: Work, places: readonly Table[]) {
  const { to, detail } = work
  const fine = detail.mouldings
  const chair = new Solid(fine ? 4 : 3)
  const CANE = '#8d6a42'
  chair.box('plain', [-0.2, 0.43, -0.2], [0.2, 0.47, 0.2], '#c9b58c', fine ? '' : 'b')
  chair.face('plain', [[-0.2, 0.55, 0.2], [0.2, 0.55, 0.2], [0.2, 0.88, 0.25], [-0.2, 0.88, 0.25]], '#c9b58c')
  chair.face('plain', [[0.2, 0.55, 0.2], [-0.2, 0.55, 0.2], [-0.2, 0.88, 0.25], [0.2, 0.88, 0.25]], '#c9b58c')
  if (fine) for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.2], [0.18, 0.2]]) chair.pipe('plain', [[x, 0, z * 1.08], [x, z > 0 ? 0.88 : 0.45, z]], 0.018, CANE, 3)
  const top = (round: boolean) => {
    const s = new Solid(fine ? 6 : 4)
    if (round) s.lathe('linen', [0, 0], [[0.47, 0.5], [0.45, 0.735], [0, 0.74]], '#efe9dd', fine ? 12 : 6)
    else {
      s.box('linen', [-0.4, 0.5, -0.4], [0.4, 0.74, 0.4], '#efe9dd', 'b')
    }
    s.pipe('plain', [[0, 0, 0], [0, 0.6, 0]], 0.04, '#3a3d3c', 4)
    if (fine) {
      s.lathe('enamel', [0.12, 0.1], [[0.035, 0.74], [0.035, 0.9], [0.012, 0.97], [0, 1]], '#31523a', 5)
      for (const [x, z] of [[-0.2, 0.14], [0.16, -0.2]]) s.lathe('enamel', [x, z], [[0.12, 0.745], [0.13, 0.755], [0, 0.75]], '#f4f1ea', 7)
    }
    return s
  }
  const stand = ({ at: [u, v], bearing }: Table): Stand => ({ at: [u, floorAt(u, v) + 0.02, v], turn: facing(bearing) })
  for (const round of [true, false]) top(round).raiseCrowd(to, `own tables ${round}`, places.filter((each) => Boolean(each.round) === round).map(stand), { casts: fine, receives: true })
  const chairs = places.flatMap(({ at: [u, v], bearing }, i): Stand[] => (i % 5 === 3 ? [0, 90, 180, 270] : [0, 180]).map((turn) => {
    const [a, b] = towards(bearing + turn)
    return { at: [u + a * 0.62, floorAt(u, v) + 0.02, v + b * 0.62], turn: facing(bearing + turn) }
  }))
  chair.raiseCrowd(to, 'own chairs', detail.garden === 'whole' ? chairs : chairs.filter((_, i) => i % 2 === 0), { casts: fine, receives: true })
  // square parasols of cream canvas
  const shade = new Solid(fine ? 6 : 4)
  const four: [number, number][] = [[-1.55, -1.55], [-1.55, 1.55], [1.55, 1.55], [1.55, -1.55]]
  four.forEach(([x, z], i) => {
    const [p, q] = four[(i + 1) % 4]
    shade.face('blind', [[x, 2.35, z], [p, 2.35, q], [0, 3.05, 0]], '#ece4d0')
    shade.face('blind', [[x, 2.13, z], [p, 2.13, q], [p, 2.35, q], [x, 2.35, z]], '#e4dac2')
  })
  shade.pipe('plain', [[0, 0, 0], [0, 3.15, 0]], 0.04, '#a98457', 5)
  const spots: Spot[] = []
  for (let j = 0; j < 6; j++) spots.push([-135.2, -55.2 + j * 4.9])
  for (let i = 0; i < 4; i++) spots.push([-128.4 + i * 4.2, -59.2], [-128.4 + i * 4.2, -25.7])
  shade.raiseCrowd(to, 'own parasols', spots.map(([u, v], i) => ({ at: [u, floorAt(u, v), v], turn: (i % 3) * 0.06 })), { casts: true, receives: true })
}

/** Everybody ashore: at the tables, strolling in twos, talking, and waiters in white. */
function crowd({ to, whole, detail }: Work, places: readonly Table[]) {
  const random = chance(95)
  const sides = 4
  const TOPS = ['#e9e4d8', '#dfe5e6', '#c0674a', '#3f7396', '#d9b66a', '#7d9078', '#ece8df', '#b9586a', '#22344a']
  const LEGS = ['#e4dcc8', '#5d7f9c', '#c9b991', '#2c3a4c', '#8a6f55']
  const kinds: { pose: Pose; looks: Looks }[] = (['walk', 'walk', 'stand', 'stand', 'lean', 'lean', 'back', 'toast', 'walk', 'stand'] as const).map((pose, i) => ({
    pose, looks: { skin: SKINS[i % 5], hair: HAIRS[(i * 3) % 5], top: TOPS[(i * 4) % 9], legs: LEGS[i % 5], dress: i % 2 === 1, tress: i % 2 === 1, hat: i % 3 === 0 ? ['#dcc692', '#ece4d0'][i % 2] : undefined, long: i === 2, sides },
  }))
  kinds.push({ pose: 'carry', looks: { skin: SKINS[0], hair: HAIRS[0], top: '#efece4', legs: '#22252a', long: true, apron: true, sides } })
  const stands: Stand[][] = kinds.map(() => [])
  const put = (kind: number, [u, v]: Spot, turn: number) => stands[kind].push({ at: [u, floorAt(u, v) + 0.02, v], turn, size: 0.93 + random() * 0.1, colour: new Color().setScalar(0.86 + random() * 0.28) })
  const few = whole ? 1 : detail.shadows ? 4 : 9
  places.forEach(({ at: [u, v], bearing }, i) => {
    if (i % 3 || (i / 3) % few) return
    for (const turn of [0, 180]) {
      const [a, b] = towards(bearing + turn)
      put(4 + Math.floor(random() * 4), [u + a * 0.6, v + b * 0.6], facing(bearing + turn + 180))
    }
  })
  const strolls: [Spot, number][] = []
  for (let b = ROW.from + 1.5; b < ROW.to - 1; b += 3.4) strolls.push([onRow(b + random(), 3.6 + random() * 2.4), b + (random() < 0.5 ? 90 : -90)])
  for (let s = 5; s < 72; s += 7.5) strolls.push([south(s, 3 + random() * 1.6), random() < 0.5 ? 135 : 315])
  for (let i = 0; i < 11; i++) strolls.push([[-119 - random() * 12, -36 + random() * 12], random() * 360])
  strolls.forEach(([[u, v], way], i) => {
    if (i % few) return
    const [a, b] = towards(way + 90)
    const pair = random() < 0.66
    if (random() < 0.72) { // side by side
      put([0, 1, 8][i % 3], [u, v], facing(way))
      if (pair) put([1, 8, 0][i % 3], [u + a * 0.62, v + b * 0.62], facing(way))
    } else {
      put(2, [u, v], facing(way))
      put(3, [u + towards(way)[0] * 0.95, v + towards(way)[1] * 0.95], facing(way + 180))
      if (pair) put(9, [u + a * 0.8 + towards(way)[0] * 0.5, v + b * 0.8 + towards(way)[1] * 0.5], facing(way - 90))
    }
  })
  for (const b of [151, 158, 166, 175, 184]) put(10, onRow(b, 2.6), facing(b + 90))
  for (const spot of [[-129, -55], [-132, -38], [-122, -30]] as Spot[]) put(10, spot, facing(200))
  kinds.forEach(({ pose, looks }, i) => to.crowd(to.shape(`ashore ${i}`, () => figure(pose, looks)), stands[i], { name: 'own people ashore', frame: 'building', finish: 'skin', casts: detail.mouldings, receives: true }))
}

/** Iron lamps, bollards, rings, tubs with clipped trees, and pots of flowers by the doors. */
function furniture(work: Work) {
  const { to, detail, plant, flowers, k } = work
  const fine = detail.mouldings
  const IRON = '#26302c'
  const lamp = new Solid(fine ? 6 : 4)
  lamp.lathe('plain', [0, 0], [[0.16, 0], [0.16, 0.25], [0.07, 0.45], [0.05, 3.5], [0.09, 3.56], [0, 3.6]], IRON, fine ? 8 : 4)
  lamp.lathe('enamel', [0, 0], [[0.1, 3.6], [0.2, 4.02]], '#f1ead6', 6)
  lamp.lathe('plain', [0, 0], [[0.25, 4.02], [0.1, 4.2], [0, 4.34]], IRON, 6)
  const spots: Spot[] = []
  for (let b = ROW.from + 3; b < ROW.to; b += 6.2) spots.push(onRow(b, 5.9))
  for (let s = 10; s < 74; s += 15) spots.push(south(s, 4.7))
  spots.push([-110.5, -62], [-110.5, -22], [-125, -41])
  lamp.raiseCrowd(to, 'own lamp posts', spots.map(([u, v]) => ({ at: [u, floorAt(u, v), v] })), { casts: true })
  const post = new Solid(fine ? 6 : 4)
  post.lathe('plain', [0, 0], [[0.15, 0], [0.11, 0.1], [0.11, 0.42], [0.19, 0.48], [0.17, 0.58], [0, 0.62]], '#3c4140', fine ? 8 : 5)
  const posts: Spot[] = []
  for (let b = ROW.from; b < ROW.to - 1; b += fine ? 2.7 : 5.4) posts.push(onRow(b, ROW.deep - 0.55))
  for (let s = 6; s < 74; s += 8) posts.push(south(s, SOUTH_ROW.deep - 0.5))
  for (let v = -56; v < -24; v += 6) posts.push([SQUARE.east - 0.6, v])
  post.raiseCrowd(to, 'own bollards', posts.map(([u, v]) => ({ at: [u, QUAY, v] })))
  const tub = new Solid(fine ? 7 : 4)
  tub.lathe('plain', [0, 0], [[0.3, 0], [0.4, 0.55], [0.42, 0.6], [0.34, 0.6], [0, 0.55]], '#a8684a', fine ? 12 : 6)
  const tubs: Spot[] = [-61, -52.6, -44.2, -35.8, -27.4].map((v): Spot => [-122.5, v])
  tubs.push([-129.5, -49], [-129.5, -33], [-126, -41.5])
  for (let b = ROW.from + 2; b < ROW.to; b += 5.1) tubs.push(onRow(b, 0.55))
  tub.raiseCrowd(to, 'own tubs', tubs.map(([u, v]) => ({ at: [u, floorAt(u, v), v] })), { casts: fine, receives: true })
  plant('laurel', tubs.slice(0, 8).map(([u, v]) => ({ at: [u, v], y: floorAt(u, v) + 0.45, high: 2.7, wide: 0.75, tint: new Color(0.8, 0.95, 0.75) })), 1)
  flowers(tubs.slice(8).map(([u, v], i) => ({ at: [u, v], y: QUAY + 0.5, size: 0.85, colour: ['#c8385a', '#d8567a', '#e9e2d4', '#c64a3a'][i % 4] })), 'flower', true)
  // oleanders and laurels over the wall of the open quay
  const many = detail.garden === 'whole' ? 26 : 12
  const over = Array.from({ length: many }, (_, i): Spot => {
    const a = (-10 + 47 * i / many) * RAD
    return [SOUTH_SHORE.at[0] + Math.sin(a) * (SOUTH_SHORE.r - 9.4 - (i % 3) * 1.8), SOUTH_SHORE.at[1] - Math.cos(a) * (SOUTH_SHORE.r - 9.4 - (i % 3) * 1.8)]
  })
  plant('laurel', over.map((at, i) => ({ at, y: QUAY + 2.4, high: 1.9 + (i % 4) * 0.45, wide: 1.5, tint: new Color(0.72, 0.85, 0.66) })), 1)
  flowers(over.filter((_, i) => i % 2 === 0).map(([u, v], i) => ({ at: [u + 0.9, v - 1.1], y: QUAY + 2.9, size: 1.1, colour: ['#d65a86', '#e6ddd0', '#c8385a'][i % 3] })), 'flower', true)
  // a low wall and steps where the quay ends in the east
  k.group = 'own quay end'
  const [u, v] = onRow(ROW.from - 1.6, 3)
  k.box('rubble', [u - 0.3, QUAY - 1, v - 4], [u + 0.3, QUAY + 1.1, v + 3.4], '#b0a38a')
}

/** A short pier on the north side with its step for boats, and one of stone with a hooked end in the south-east. */
function piers({ k, to, detail }: Work) {
  k.group = 'own piers'
  const fine = detail.mouldings
  /** A straight piece from one spot to another, so wide. */
  const piece = ([a, b]: Spot, [c, d]: Spot, wide: number, top: number, stone: boolean) => {
    const long = Math.hypot(c - a, d - b)
    const [x, z] = [(c - a) / long, (d - b) / long]
    const at = (s: number, o: number): Spot => [a + x * s - z * o, b + z * s + x * o]
    const W = (p: Spot, q: Spot, y0: number, finish: string, colour: string) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      k.quad(finish, [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], top, p[1]], [q[0], top, q[1]], colour, [[l, y0], [0, y0], [0, top], [l, top]])
    }
    const [p0, p1, p2, p3] = [at(0, -wide / 2), at(long, -wide / 2), at(long, wide / 2), at(0, wide / 2)]
    const foot = stone ? SEABED : top - 0.35
    for (const [p, q] of [[p0, p1], [p1, p2], [p2, p3], [p3, p0]] as const) W(p, q, foot, stone ? 'quayside' : 'plain', stone ? '#b5a88f' : '#8d7352')
    k.quad(stone ? 'paving' : 'boards', [p3[0], top, p3[1]], [p2[0], top, p2[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]], stone ? '#a79c8a' : '#a88a63', [[0, 0], [0, long], [wide, long], [wide, 0]])
    if (!stone) for (let s = 1; s < long; s += 3) for (const o of [-wide / 2 + 0.3, wide / 2 - 0.3]) { const [u, v] = at(s, o); k.lathe('plain', u, v, [[0.16, SEABED], [0.16, top + 0.7], [0, top + 0.72]], '#6f5a40', fine ? 7 : 4) }
  }
  piece(onRow(184, ROW.deep - 0.5), onRow(180.4, ROW.deep + 19), 4.2, 0.95, false)
  // the stone one, where the quay ends in the south-east
  piece([39, 69], [43.5, 53.5], 3.6, QUAY + 0.1, true)
  piece([44.6, 54.4], [37.5, 50.4], 3.4, QUAY + 0.08, true)
  const light = new Solid(fine ? 7 : 4)
  light.lathe('enamel', [38.6, 51.1], [[0.34, 1.1], [0.3, 1.5], [0.2, 1.6], [0.18, 3.6], [0.3, 3.7], [0.3, 3.8], [0.16, 3.85], [0.16, 4.2], [0, 4.4]], '#3f7a5a', fine ? 12 : 6)
  light.raise(to, 'own pier light')
  // rings and a rope's end along the wall
  if (!fine) return
  const ring = new Solid(5)
  ring.pipe('plain', Array.from({ length: 9 }, (_, i): At => [Math.sin(i / 8 * 6.283) * 0.16, Math.cos(i / 8 * 6.283) * 0.16, 0.04]), 0.022, '#3a3f3d', 4)
  ring.raiseCrowd(to, 'own rings', Array.from({ length: 24 }, (_, i) => ROW.from + i * 1.9).map((b) => { const [u, v] = onRow(b, ROW.deep + 0.02); return { at: [u, 0.72, v], turn: facing(b) } }))
}

/** Sheds for boats where the south row ends, and the wall that holds the wood back from the quay. */
function sheds({ k, detail }: Work) {
  k.group = 'own sheds'
  const fine = detail.mouldings
  const plan: [from: number, long: number, high: number, colour: string][] = [[58.6, 6.4, 4.2, '#d8c79f'], [65.2, 6, 3.7, '#c98a6c'], [71.4, 7, 4.4, '#cbb98f']]
  for (const [s, long, high, colour] of plan) {
    const [a, b, c, d] = [south(s, 0), south(s + long, 0), south(s + long, -7.5), south(s, -7.5)]
    const top = QUAY + high
    const quad = (p: Spot, q: Spot, y0: number, y1: number, tone: string, finish = 'plaster') => k.quad(finish, [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], tone)
    quad(a, b, QUAY - 0.3, top, colour)
    quad(b, c, QUAY - 0.3, top + 0.1, colour)
    quad(d, a, QUAY - 0.3, top + 0.1, colour)
    const mid = (p: Spot, q: Spot): Spot => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const [front, back] = [mid(south(s, 0.45), south(s + long, 0.45)), mid(d, c)]
    const up = ([u, v]: Spot, y: number): [number, number, number] => [u, y, v]
    k.tri('plaster', up(b, top), up(a, top), up(mid(a, b), top + 1.5), colour)
    const [e, f] = [south(s - 0.3, 0.45), south(s + long + 0.3, 0.45)]
    k.quad('pantile', up(f, top - 0.1), up(c, top - 0.1), up(back, top + 1.6), up(front, top + 1.6), '#a9805f')
    k.quad('pantile', up(d, top - 0.1), up(e, top - 0.1), up(front, top + 1.6), up(back, top + 1.6), '#a9805f')
    const door = (t: number): Spot => { const [u, v] = south(s + long * t, 0.05); return [u, v] }
    quad(door(0.22), door(0.78), QUAY, QUAY + 2.8, '#2f5140', fine ? 'boards' : 'plain')
    quad(door(0.16), door(0.84), QUAY + 2.8, QUAY + 3.02, CREAM, 'plain')
  }
}

export function life(work: Work) {
  const places = tables(work.whole)
  seats(work, places)
  crowd(work, places)
  furniture(work)
  piers(work)
  sheds(work)
}
