import { Matrix4 } from 'three'
import { arc } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { placed } from './books'
import { castle } from './castle'
import { bearing, DECK, EDGE, finely, HALL, quay, STAIRS, TOWARDS, turnTo } from './measures'
import { outing, racks } from './outing'
import { type Person, people } from './people'
import { type At, Solid } from './Solid'

// What lies about on the quay before the books, and everybody who is out this morning.

const PAPER = '#efe8d6'
/** Painting: a low round table, small chairs, two easels, and whatever missed the paper. */
function painters(s: Solid, random: () => number, fine: boolean) {
  const [r, mid] = [92.4, 17.2]
  const paints = ['#c8372d', '#e0a526', '#2f6fa8', '#3f8a5a', '#d77a94', '#7a4a8c', '#2b8a8c']
  s.place = placed(r, mid)
  for (let i = 0; i < 16; i++) {
    const [x, z, size] = [(random() - 0.5) * 7.4, (random() - 0.5) * 3.4, 0.07 + random() * 0.22]
    const spot = Array.from({ length: 9 }, (_, m): At => [x + Math.cos(-m / 9 * 2 * Math.PI) * size * (0.7 + random() * 0.6), 0.032 + i * 0.0015, z + Math.sin(-m / 9 * 2 * Math.PI) * size * (0.7 + random() * 0.6)])
    s.sheet('lacquer', spot, spot.map(([a, , b]) => [a, b] as const), paints[i % 7])
  }
  s.lathe('painted', [-1.5, 0], [[0.3, 0.02], [0.07, 0.08], [0.07, 0.46]], '#b0803e', 10)
  s.lathe('painted', [-1.5, 0], [[0.9, 0.46], [0.92, 0.48], [0.92, 0.52], [0, 0.521]], '#f0ead9', fine ? 20 : 10)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 2 * Math.PI + 0.3
    const [x, z] = [-1.5 + Math.sin(a) * 1.3, Math.cos(a) * 1.3]
    const before = s.place.clone()
    s.place = before.clone().multiply(new Matrix4().makeTranslation(x, 0, z)).multiply(new Matrix4().makeRotationY(a + Math.PI))
    s.box('lacquer', [-0.17, 0.28, -0.16], [0.17, 0.32, 0.16], paints[i], '')
    s.box('lacquer', [-0.17, 0.42, -0.18], [0.17, 0.62, -0.15], paints[i], '')
    for (const u of [-0.15, 0.12]) for (const v of [-0.17, 0.12]) s.box('painted', [u, 0.02, v], [u + 0.03, v < 0 ? 0.5 : 0.28, v + 0.03], '#b0803e', 'b')
    s.place = before
    const [jx, jz] = [-1.5 + Math.sin(a) * 0.5, Math.cos(a) * 0.5]
    s.lathe('lacquer', [jx, jz], [[0.05, 0.52], [0.06, 0.64], [0, 0.63]], paints[(i + 2) % 7], 7)
    if (i % 2) s.box('painted', [jx - 0.3, 0.522, jz - 0.05], [jx - 0.02, 0.527, jz + 0.16], '#ffffff')
  }
  for (const [n, x] of [1, 2.7].entries()) {
    const lean = (y: number) => -0.35 + y * -0.16
    for (const side of [-1, 1]) s.pipe('boards', [[x + side * 0.42, 0.02, -0.2], [x + side * 0.1, 1.75, -0.62]], 0.028, '#b0803e', 5)
    s.pipe('boards', [[x, 0.02, -1.05], [x, 1.7, -0.6]], 0.028, '#b0803e', 5)
    const sheet = (x0: number, x1: number, y0: number, y1: number, out: number, colour: string) => s.face('painted', [[x + x0, y0, lean(y0) + out], [x + x1, y0, lean(y0) + out], [x + x1, y1, lean(y1) + out], [x + x0, y1, lean(y1) + out]], colour)
    s.box('boards', [x - 0.5, 0.6, lean(0.6) - 0.03], [x + 0.5, 0.64, lean(0.6) + 0.08], '#b0803e', '')
    sheet(-0.46, 0.46, 0.64, 1.5, 0.02, '#f6f3ea')
    s.face('painted', [[x + 0.46, 0.64, lean(0.64)], [x - 0.46, 0.64, lean(0.64)], [x - 0.46, 1.5, lean(1.5)], [x + 0.46, 1.5, lean(1.5)]], '#a98a62')
    // a bear, or a red house under a sun
    sheet(-0.4, 0.4, 0.7, 0.88, 0.03, n ? '#7fa35c' : '#4f93c4')
    sheet(n ? -0.22 : -0.28, n ? 0.18 : 0.0, 0.84, n ? 1.16 : 1.1, 0.036, n ? '#c8372d' : '#8a5a37')
    sheet(n ? -0.1 : -0.22, n ? 0.06 : -0.06, n ? 0.84 : 1.08, n ? 1.02 : 1.24, 0.042, n ? '#e0a526' : '#8a5a37')
    sheet(0.2, 0.36, 1.24, 1.4, 0.036, '#e0a526')
  }
}

/** A pile of books to sit on. */
function pile(s: Solid, r: number, at: number) {
  for (const [i, [wide, deep, colour, turn]] of ([[2.1, 1.5, '#31408a', 0.1], [1.9, 1.4, '#b04a3a', -0.25], [2, 1.3, '#cf9a3b', 0.35], [1.6, 1.2, '#2f7a78', 0.05]] as const).entries()) {
    s.place = placed(r, at, { y: i * 0.27 + 0.02 }).multiply(new Matrix4().makeRotationY(turn))
    const [w, d] = [wide / 2, deep / 2]
    s.box('bound', [-w, 0, -d], [w, 0.04, d], colour, '')
    s.box('bound', [-w, 0.22, -d], [w, 0.26, d], colour, '')
    s.box('pages', [-w + 0.06, 0.04, -d + 0.05], [w - 0.02, 0.22, d - 0.05], PAPER, 'tb')
    s.pipe('bound', [[-w, 0.13, -d], [-w, 0.13, d]], 0.13, colour, 8)
  }
}

/** Bollards, ladders, rings of rope, benches, lamps, and young trees in raised beds. */
function fittings(work: Work, s: Solid) {
  const { to, lamps, plant, detail, flowers, random } = work
  const whole = finely(detail)
  const fine = whole
  s.place = new Matrix4()
  const bollards: Stand[] = []
  for (let at = -28; at <= 40; at += 8.5) {
    const [u, v] = quay(EDGE.out - 0.9, at)
    bollards.push({ at: [u, 0.02, v] })
  }
  for (let v = -26; v < 74; v += 12) bollards.push({ at: [EDGE.east - 0.9, 0.02, v] })
  for (let u = -32; u < 50; u += 12) bollards.push({ at: [u, 0.02, EDGE.north + 0.9] })
  const bollard = new Solid(detail.mouldings ? 6 : 3)
  bollard.lathe('iron', [0, 0], detail.mouldings ? [[0.24, 0], [0.24, 0.04], [0.14, 0.1], [0.13, 0.34], [0.23, 0.42], [0.22, 0.5], [0, 0.55]] : [[0.22, 0], [0.13, 0.12], [0.13, 0.34], [0.23, 0.46], [0, 0.55]], '#26292b')
  bollard.raiseCrowd(to, 'own bollards', bollards, { casts: true, receives: true })
  for (const [r, at] of [[EDGE.out, 19], [EDGE.out, -20]] as const) { // ladders down to the water
    s.place = placed(r + 0.24, at)
    for (const x of [-0.25, 0.25]) s.pipe('steel', [[x, -3, 0], [x, 0.9, 0], [x, 0.9, -0.5]], 0.03, '#d9b13c', 5)
    for (let y = -2.8; y < 0.1; y += 0.3) s.pipe('steel', [[-0.25, y, 0], [0.25, y, 0]], 0.02, '#d9b13c', 4)
  }
  for (let at = -25; at < 35; at += 7.5) { // old tyres hung from the timber, for whatever comes alongside
    s.place = placed(EDGE.out + 0.3, at)
    const ring = Array.from({ length: fine ? 13 : 8 }, (_, i, all = fine ? 12 : 7): At => [Math.sin(i / all * 2 * Math.PI) * 0.42, -1.05 + Math.cos(i / all * 2 * Math.PI) * 0.42, 0])
    s.pipe('lacquer', ring, 0.15, '#1f2021', fine ? 8 : 5)
    s.pipe('dressed', [[-0.1, -0.6, 0], [-0.1, 0.1, -0.1]], 0.02, '#8a8272', 3)
    s.pipe('dressed', [[0.1, -0.6, 0], [0.1, 0.1, -0.1]], 0.02, '#8a8272', 3)
  }
  for (const at of [-22, 33]) { // a ring for whoever falls in
    s.place = placed(EDGE.out - 1.3, at)
    s.box('painted', [-0.05, 0, -0.05], [0.05, 1.5, 0.05], '#e9e9e4')
    s.pipe('lacquer', Array.from({ length: 13 }, (_, i): At => [Math.sin(i / 12 * 2 * Math.PI) * 0.3, 1.15 + Math.cos(i / 12 * 2 * Math.PI) * 0.3, 0.12]), 0.07, '#c9482f', fine ? 8 : 5)
  }
  s.place = new Matrix4()
  const bench = new Solid(6)
  for (let i = 0; i < 5; i++) bench.box('boards', [-1.5, 0.42, -0.34 + i * 0.14], [1.5, 0.47, -0.22 + i * 0.14], '#a07c52', '')
  for (const x of [-1.1, 1]) bench.box('concrete', [x, 0, -0.3], [x + 0.12, 0.42, 0.3], '#9a978e', 'b')
  const seats: Stand[] = [[95.6, -11], [96.4, 4], [95.8, 24.6]].map(([r, at]) => ({ at: [quay(r, at)[0], 0.02, quay(r, at)[1]], turn: turnTo(TOWARDS) }))
  for (const v of [0, 22, 44]) seats.push({ at: [91, 0.02, v], turn: turnTo(90) })
  bench.raiseCrowd(to, 'own benches', seats, { casts: true, receives: true })
  const post = (u: number, v: number, high: number) => {
    s.lathe('steel', [u, v], [[0.09, 0], [0.07, 1], [0.05, high]], '#6c7274', 7)
    s.lathe('steel', [u, v], [[0.04, high], [0.24, high + 0.05], [0.24, high + 0.12], [0, high + 0.14]], '#54595b', 9)
    lamps.push({ u, v, y: high - 0.08, round: false })
  }
  for (const [u, v] of [quay(96.5, -24), quay(96.5, 42), [94, 12], [94, 46], [-10, -84], [-34, -84], [-84, -40], [-84, 44]] as const) post(u, v, 5)

  // the west side: young trees with seats round them, and tall grasses
  const trees: { at: [number, number]; high: number; y: number }[] = []
  const along = [-62, -44, -26, 46, 58, -73, -79]
  for (const [i, u] of [-88, -88, -87, -87, -88, -76, -66].entries()) {
    const v = along[i]
    s.lathe('boards', [u, v], [[2.1, 0], [2.1, 0.46], [1.75, 0.47]], '#a07c52', whole ? 20 : 10)
    s.lathe('concrete', [u, v], [[1.75, 0.47], [1.75, 0.36], [0, 0.361]], '#4d3f30', whole ? 20 : 10)
    trees.push({ at: [u, v], high: 5.4 + random() * 1.2, y: 0.3 })
    if (whole) flowers(Array.from({ length: 12 }, (_, n) => ({ at: arc([u, v], 1.25, n / 12 * 6.28, 0, 1)[0] as [number, number], y: 0.34, size: 0.5, colour: ['#8fa352', '#a9b56a', '#e8e0c8'][n % 3] })))
  }
  plant('birch', trees, 2)
}

/** On the long quay in the east: a cart that sells coffee under two parasols, the rails of the old harbour, and flags without any arms on them. */
function eastQuay(s: Solid, fine: boolean) {
  s.place = new Matrix4()
  for (const u of [84.2, 85.7]) s.box('steel', [u - 0.05, 0.02, -24], [u + 0.05, 0.035, 72], '#5b5d5f')
  const cart = (v: number) => {
    s.box('lacquer', [78, 0.45, v - 1.3], [79.7, 1.15, v + 1.3], '#35736f', '')
    s.box('boards', [77.85, 1.15, v - 1.4], [79.85, 1.22, v + 1.4], '#b0803e', '')
    for (const x of [78.05, 79.6]) for (const z of [-1.25, 1.2]) s.box('painted', [x, 1.2, v + z], [x + 0.06, 2.5, v + z + 0.06], '#e2d7be', 'tb')
    for (let i = 0; i < 8; i++) s.box('canvas', [77.7, 2.5, v - 1.6 + i * 0.4], [80, 2.62, v - 1.2 + i * 0.4], i % 2 ? '#e2d7be' : '#a8483a', '')
    for (const z of [-0.8, 0.8]) for (const x of [77.96, 79.74]) s.pipe('iron', [[x - 0.04, 0.42, v + z], [x + 0.04, 0.42, v + z]], 0.42, '#2a2b2d', 12)
    s.box('steel', [78.5, 1.22, v - 0.9], [79.1, 1.75, v - 0.2], '#b9bebd', '')
  }
  cart(14)
  for (const [u, v, colour] of [[80.5, 20, '#c6973f'], [84.6, 9.5, '#36427c']] as const) {
    s.pipe('boards', [[u, 0, v], [u, 2.5, v]], 0.035, '#b0803e', 6)
    const n = fine ? 10 : 6
    for (let i = 0; i < n; i++) {
      const at = (a: number, r: number, y: number): At => [u + Math.sin(a) * r, y, v + Math.cos(a) * r]
      const [a, b] = [i / n * 2 * Math.PI, (i + 1) / n * 2 * Math.PI]
      s.face('canvas', [at(a, 1.6, 2.25), at(b, 1.6, 2.25), [u, 2.85, v]], i % 2 ? '#e9e2cf' : colour)
    }
    s.lathe('painted', [u, v], [[0.55, 0.7], [0.56, 0.74], [0, 0.741]], '#e9e2cf', 12)
    for (const a of [0.4, 2.5, 4.6]) s.box('lacquer', [u + Math.sin(a) * 1.05 - 0.2, 0.4, v + Math.cos(a) * 1.05 - 0.2], [u + Math.sin(a) * 1.05 + 0.2, 0.46, v + Math.cos(a) * 1.05 + 0.2], colour, '')
  }
  for (let i = 0; i < 4; i++) {
    const [u, v] = [91.5, 54 + i * 5]
    s.pipe('painted', [[u, 0, v], [u, 9, v]], [0.07, 0.04], '#e9e9e4', 7)
    for (const flip of [false, true]) s.skin('canvas', 6, 2, (a, b) => [u - 0.05 - a * 2.1, 7.3 + b * 1.4 - a * 0.25, v + Math.sin(a * 5 + i) * 0.16 * a], ['#a8483a', '#c6973f', '#35736f', '#36427c'][i], { flip })
  }
}

/** Everybody who is out on the quay, the stairs and the deck. */
function crowd(work: Work) {
  const { random, detail } = work
  const whole = finely(detail)
  const all = outing(work)
  const there = (r: number, at: number, pose: Person['pose'], tall: number, faces: number, y = 0.02, colour?: string) => {
    const [u, v] = quay(r, at)
    all.push({ at: [u, y, v], pose, tall, turn: turnTo(faces), ...(colour && { colour }) })
  }
  const W = TOWARDS
  // at the easels and the table, on the open book and the pile
  there(93.1, 16.25, 'reach', 1.18, W + 180)
  there(93.2, 14.45, 'reach', 1.1, W + 165)
  for (const i of [0, 2, 3, 5]) {
    const a = i / 6 * 2 * Math.PI + 0.3
    const [x, z] = [-1.5 + Math.sin(a) * 1.26, Math.cos(a) * 1.26]
    there(92.4 + z, 17.2 - x, 'seat', 1.05, W - (a + Math.PI) * 180 / Math.PI, 0.32)
  }
  there(96.3, 11.3, 'seat', 1.2, W + 10, 1.08)
  there(93.8, 31.8, 'carpet', 1.1, W - 30, 0.62)
  there(94, 28.2, 'carpet', 1.15, W + 30, 0.6)
  // the family that has only just come, before the door
  there(93.4, 22.8, 'walk', 1.72, W + 175, 0.02, '#31408a')
  there(93.2, 23.6, 'walk', 1.12, W + 180)
  there(94.8, 21.2, 'walk', 1.2, W + 200)
  there(90.5, 24.5, 'stand', 1.66, W - 20, 0.02, '#8a2f3a')
  there(91.1, 24.9, 'stand', 1.02, W + 200)
  there(94.9, -6, 'walk', 1.25, W + 190)
  there(95.5, -7, 'walk', 1.78, W + 190)
  // on the deep steps, at every height
  const drop = DECK / 34
  const sitting = whole ? [[2, 0.28], [2, 0.325], [2, 0.36], [3, 0.31], [1, 0.7], [1, 0.74], [5, 0.56], [5, 0.6], [5, 0.645], [6, 0.58], [6, 0.63], [8, 0.3], [8, 0.35], [7, 0.78]] : [[2, 0.3], [2, 0.35], [5, 0.58], [5, 0.63], [8, 0.34]]
  for (const [i, [step, across]] of sitting.entries()) {
    const down = step * 3
    const [r, half] = [STAIRS.top + (STAIRS.foot - STAIRS.top) * (down + 2.75) / 34, 8 + 2.2 * down / 34]
    there(r, -7 + (across * 2 - 1) * half, 'seat', i % 3 === 1 ? 1.72 : 1.18 + random() * 0.2, W + (random() - 0.5) * 50, DECK - down * drop)
  }
  for (const [down, across, way] of [[12, 0.08, 180], [22, 0.07, 180], [23, 0.11, 180], [16, 0.93, 0]] as const) there(STAIRS.top + 13 * (down + 0.5) / 34, -7 + (across * 2 - 1) * (8 + 2.2 * down / 34), 'walk', down === 22 ? 1.7 : 1.2, W + way, DECK - (down + 1) * drop)
  // round the bear, on the ice and along the railing
  const up = (degrees: number, away: number, pose: Person['pose'], tall: number, faces: number, y = DECK + 0.03) => {
    const [u, v] = bearing(degrees, away)
    all.push({ at: [u, y, v], pose, tall, turn: turnTo(faces) })
  }
  there(78.4, -2.2, 'walk', 1.1, W + 150, DECK + 0.03)
  there(70.6, -12, 'reach', 1.2, 130, DECK + 0.03)
  there(69.8, -13.3, 'stand', 1.7, 120, DECK + 0.03)
  there(79.2, -18.5, 'stand', 1.15, W, DECK + 0.03)
  there(79.3, 1.9, 'stand', 1.75, W + 10, DECK + 0.03)
  if (whole) {
    for (const [d, a, pose, tall, f] of [[14.6, 60.4, 'wave', 1.2, 30], [14, 64, 'stand', 1.7, 190], [349, 63, 'stand', 1.68, 170], [95, 64.5, 'walk', 1.1, 10], [88, 63.6, 'reach', 1.2, 200], [97, 63.4, 'stand', 1.7, 260], [280, 62.5, 'reach', 1.2, 110], [287, 63, 'walk', 1.15, 200], [318, 65.6, 'stand', 1.2, 320], [176, 60, 'carpet', 1.2, 171], [166, 59.6, 'walk', 1.2, 90]] as const) up(d, a, pose as Person['pose'], tall, f)
    // and whoever strolls along the quays, alone or in twos
    for (const { n, u, v, wide, deep } of !detail.mouldings ? [] : [{ n: 7, u: 74, v: 2, wide: 20, deep: 66 }, { n: 5, u: -86, v: 30, wide: 9, deep: 36 }, { n: 3, u: -88, v: -58, wide: 12, deep: 34 }, { n: 4, u: -34, v: -84, wide: 74, deep: 7 }]) for (let i = 0; i < n; i++) {
      const [x, z, faces] = [u + random() * wide, v + (i + random()) / n * deep, random() * 360]
      const [p, q] = bearing(faces + 90, 0.75)
      all.push({ at: [x, 0.02, z], pose: 'walk', tall: 1.72, turn: turnTo(faces) })
      if (i % 2) all.push({ at: [x + p, 0.02, z + q], pose: 'walk', tall: i % 4 === 1 ? 1.2 : 1.66, turn: turnTo(faces + 4) })
    }
    for (const [u, v, f] of [[80.5, 13, 270], [80.9, 14.4, 285], [-84.4, 9.1, 250]] as const) all.push({ at: [u, 0.02, v], pose: u > 0 ? 'stand' : 'walk', tall: u > 0 ? 1.7 : 1.2, turn: turnTo(f) })
  }
  // on the great stair in the west, in the cool of the morning
  for (const [degrees, step, pose, tall, f] of [[254, 9, 'seat', 1.72, 262], [254.9, 9, 'seat', 1.2, 250], [256.4, 18, 'seat', 1.68, 240], [257.5, 18, 'seat', 1.7, 262], [252, 12, 'seat', 1.74, 268], [258.2, 21, 'seat', 1.66, 262], [259, 21, 'seat', 1.2, 255], [253, 27, 'seat', 1.7, 262]] as const) {
    up(degrees, 65 / Math.cos((degrees - 263) * Math.PI / 180) + 15 * (step + 2.75) / 34, pose, tall, f, DECK - step * drop)
  }
  // and behind the glass, among the shelves
  if (detail.mouldings) HALL.forEach(([a, b], i) => {
    const [[c, d], floor] = [HALL[(i + 1) % 7], [DECK + 0.07, 9.63]]
    for (let n = 0; n < 5; n++) {
      const [t, back] = [(n + 0.5 + random() * 0.4) / 5, 0.95 - random() * 0.05]
      all.push({ at: [(a + (c - a) * t) * back, floor[n % 2], (b + (d - b) * t) * back], pose: (['stand', 'walk', 'reach', 'stand'] as const)[n % 4], tall: n % 3 ? 1.7 : 1.25, turn: random() * 6.3 })
    }
  })
  // those whom some view sees from close by have whole faces
  const eyes = [quay(97, 26), quay(91, -11), bearing(262, 86), bearing(12, 82)]
  people(work, all.flatMap((each) => {
    const away = Math.min(...eyes.map(([u, v]) => Math.hypot(each.at[0] - u, each.at[2] - v)))
    if (!detail.mouldings && away > 26) return [] // a phone has no room for those whom nobody sees
    return { ...each, near: away < (detail.mouldings ? 8 : 4.5), far: away > (detail.mouldings ? 30 : 9) }
  }))
}

export function quayside(work: Work) {
  const fine = finely(work.detail)
  const s = new Solid(fine ? 10 : 6)
  castle(s, fine)
  painters(s, work.random, fine)
  pile(s, 95.9, 11.3)
  fittings(work, s)
  eastQuay(s, fine)
  s.raise(work.to, 'own quayside')
  if (work.detail.mouldings) racks(work)
  crowd(work)
}
