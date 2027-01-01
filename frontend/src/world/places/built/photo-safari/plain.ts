import { Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { Clay, mixed, stand } from './Clay'
import { atPool, bare, drift, lush, offPool, PATHS, TRACK } from './ground'
import { DOOR, FEVER, FIRE, from, GIRAFFES, KOPJE, LOOSE, POOL, TENT, TENTS, TREE } from './measures'
import { leafTint, plainThorn, scrubby } from './thorn'

/** What has to stay open: the camp, the water, the way the camera looks at the animals, and the track. */
function open(u: number, v: number, spare = 0) {
  if (Math.hypot(u, v) < 46 || offPool(u, v) < 2.1 || Math.hypot(u - KOPJE[0], v - KOPJE[1]) < 17) return true
  if (TENTS.some(({ at }) => Math.hypot(u - at[0], v - at[1]) < 8 + spare) || Math.hypot(u - TENT.at[0], v - TENT.at[1]) < 18) return true
  if (TRACK.some(([a, b]) => Math.hypot(u - a, v - b) < 3 + spare)) return true
  // the animals, and the sky behind the leopard
  const towards = (Math.atan2(u - DOOR[0], DOOR[1] - v) * 180 / Math.PI + 360) % 360
  const far = Math.hypot(u - DOOR[0], v - DOOR[1])
  return (towards > 248 && towards < 281 && far < 190) || (towards > 236 && towards < 249 && far < 126)
}

/** The flat-topped thorns of the plain, every one with its stem, the scrub between them, and two trees by the water. */
export function trees({ to, at, whole, detail, plant }: Work) {
  const random = chance(1951)
  const phone = Boolean(detail.shadows)
  const grove = (name: string, shape: Parameters<typeof plainThorn>, trees: readonly { at: Spot; high: number; wide?: number }[], casts = true) => {
    const [fine, kind] = shape
    const tall = 7
    const shapes = plainThorn(fine, kind)
    const turns = trees.map(() => random() * 6.3)
    const tints = trees.map(() => leafTint(random))
    for (const [finish, each] of shapes) {
      const stands = trees.map(({ at: [u, v], high, wide = high }, i): Stand => ({ at: [u, at(u, v) - 0.05, v], turn: turns[i], size: [wide / tall, high / tall, wide / tall], colour: finish === LOOSE.thorn ? tints[i] : undefined }))
      to.crowd(to.shape(`${kind} thorn ${fine} ${finish}`, () => each), stands, { name: `thorns ${name} ${finish}`, frame: 'building', finish, casts, receives: true })
    }
  }
  const near: { at: Spot; high: number; wide: number }[][] = [[], []]
  const far: typeof near = [[], [], []]
  const many = whole ? 360 : phone ? 215 : 94
  for (let i = 0, set = 0; i < 2400 && set < many; i++) {
    const r = 48 + Math.sqrt(random()) * 385
    const a = random() * 6.283
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    if (drift(u / 60 + 3, v / 60) < 0.34 || open(u, v)) continue
    const high = 4 + random() * 3.6 + (random() < 0.12 ? 2.5 : 0)
    const tree = { at: [u, v] as Spot, high, wide: high * (0.8 + random() * 0.45) }
    set++
    if (r < 165) near[i % 2].push(tree)
    else far[i % 3].push(tree)
  }
  // the light keeps shadows for 72 metres either side of a line from the sun through the camp: the rest are laid by hand, and where there are none all of them
  veld({ to, at, whole, detail } as Work, [...near.flat(), ...far.flat()].filter(({ at: [u, v] }) => !detail.shadows || Math.hypot(u, v) > 165 || Math.abs((u + 8) * 0.358 - (v - 4) * 0.934) > 73))
  near[0].push({ at: from(GIRAFFES, 3.1, 300), high: 6.6, wide: 7 })
  near.forEach((some, i) => {
    const first = some.filter(({ at: [u, v] }) => Math.hypot(u, v) < 105)
    grove(`close ${i}`, [whole ? 2 : 1, i], first)
    grove(`near ${i}`, [phone ? 1 : 0, i], some.filter((each) => !first.includes(each)))
  })
  far.forEach((some, i) => grove(`far ${i}`, [0, i + 2], some, false))
  grove('by the water', [whole ? 2 : 1, 'fever'], FEVER)
  // the sausage tree, dark and round, with its pods on long cords
  const sausage = from(DOOR, 84, 204)
  plant('broad', [{ at: sausage, high: 10.4, wide: 5.6 }], 2)
  const pods = new Clay(0.7)
  const y = at(...sausage)
  for (let i = 0; i < 16; i++) {
    const [u, v] = from(sausage, 2 + random() * 2.9, i * 137)
    const [top, long] = [y + 4 + random() * 1.2, 0.9 + random() * 1.1]
    pods.bar('plain', [u, top, v], [u, top - long, v], 0.02, '#4a4030', 4)
    pods.tube('plain', [[u, top - long, v, 0.05], [u, top - long - 0.2, v, 0.1], [u, top - long - 0.55, v, 0.1], [u, top - long - 0.72, v, 0.03]], '#a3906c', 6, 4, [0, 0, 1])
  }
  pods.raise(to, 'pods')
  // whistling thorn and other scrub, a man's height, between the trees and half before the small tents
  const scrub: { at: Spot; high: number }[] = [[7.5, 128, 1.9], [6.5, 176, 1.4], [8, 84, 2.2]].flatMap(([r, a, high]) => TENTS.map(({ at: spot }) => ({ at: from(spot, r, a + random() * 20), high: high * (0.8 + random() * 0.3) })))
  for (let i = 0; i < (whole ? 70 : phone ? 36 : 12); i++) {
    const [u, v] = from([0, 0], 44 + random() * 130, random() * 360)
    if (!open(u, v, 1)) scrub.push({ at: [u, v], high: 1 + random() * 1.3 })
  }
  for (const [finish, each] of scrubby(whole ? 0.6 : 0.4)) {
    to.crowd(to.shape(`scrub ${finish}`, () => each), scrub.map(({ at: [u, v], high }, i): Stand => ({ at: [u, at(u, v), v], turn: i * 2.4, size: [high * 0.9, high, high * 0.9], colour: finish === LOOSE.thorn ? leafTint(random) : undefined })), { name: `scrub ${finish}`, frame: 'building', finish, casts: true, receives: true })
  }
}

/** The water, brown and still, and round it the mud that feet have broken: its edge is where the one rises out of the other. */
export function pool({ to, at, whole, detail }: Work) {
  const [u, v] = POOL.at
  const y = at(u, v) + 0.57
  const round = whole ? 160 : detail.shadows ? 84 : 70
  /** Rings about the middle, at so many shares of the way to the edge. */
  const rings = (shares: readonly number[], high: (u: number, v: number) => number) => {
    const spots = shares.flatMap((share) => Array.from({ length: round + 1 }, (_, i): Spot => {
      const a = (i % round) / round * Math.PI * 2
      const out = share / offPool(u + Math.sin(a) * POOL.wide, v + Math.cos(a) * POOL.deep)
      return [u + Math.sin(a) * POOL.wide * out, v + Math.cos(a) * POOL.deep * out]
    }))
    const light = spots.flatMap(([p, q]) => new Vector3(high(p - 0.15, q) - high(p + 0.15, q), 0.3, high(p, q - 0.15) - high(p, q + 0.15)).normalize().toArray())
    const index = shares.slice(1).flatMap((_, j) => Array.from({ length: round }, (__, i) => {
      const [a, b] = [j * (round + 1) + i, (j + 1) * (round + 1) + i]
      return [a, b, b + 1, a, b + 1, a + 1]
    }).flat())
    return shapeOf({ position: values(spots.flatMap(([p, q]) => [p, high(p, q), q]), 3), normal: values(light, 3), metres: values(spots.flat(), 2) }, index)
  }
  to.add(rings([0, 0.6, 1.16], () => y), { name: 'waterhole', frame: 'building', finish: detail.mirror ? 'water' : 'waterhole' })
  const close = whole ? 16 : 7 // its rings lie close where the water ends
  to.add(rings([0.74, 0.86, ...Array.from({ length: close }, (_, i) => 0.92 + 0.34 * i / (close - 1)), 1.42, 1.74], (p, q) => atPool(at, p, q)), { name: 'mud', frame: 'building', finish: 'mud', receives: true })
}

/** What the plain shows further than any blade is drawn: dark hollows, bare earth, the ways of the animals, and the long shadows of trees that stand outside the light's own. All of it thin sheets that lie on the ground and end softly, whatever land comes after. */
export function veld({ to, at, whole, detail }: Work, shadows: readonly { at: Spot; high: number; wide: number }[]) {
  const sheet = { position: [] as number[], normal: [] as number[], metres: [] as number[], color: [] as number[], index: [] as number[] }
  const point = ([u, v]: Spot, s: number, t: number, colour: readonly [number, number, number], lift = 0.07) => {
    sheet.position.push(u, at(u, v) + lift + Math.hypot(u, v) * 0.002, v)
    sheet.normal.push(0, 1, 0)
    sheet.metres.push(s, t)
    sheet.color.push(...colour)
    return sheet.position.length / 3 - 1
  }
  const quad = (a: number, b: number, c: number, d: number) => sheet.index.push(a, b, c, a, c, d)
  // the sheet of the land, from where the painted ground ends: colours say how bare, how green, and how much of it is there
  const [rings, sectors] = whole ? [18, 72] : detail.shadows ? [10, 44] : [8, 36]
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sectors; i++) {
    const r = 84 * (640 / 84) ** (j / rings)
    const a = i / sectors * Math.PI * 2 + j * 0.02
    const [u, v]: Spot = [Math.sin(a) * r, Math.cos(a) * r]
    const n = point([u, v], u, v, [bare(u / 1.6, v / 1.6), lush(u / 1.3, v / 1.3), smooth(84, 120, r) * (1 - smooth(380, 640, r))])
    if (i && j) quad(n - 1, n, n - sectors - 1, n - sectors - 2)
  }
  // paths, pale and worn
  for (const line of PATHS) line.forEach(([u, v], i) => {
    const far = Math.hypot(u, v)
    const [[a, b], [c, d]] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const wide = (0.7 + far * 0.0035) / Math.hypot(c - a, d - b)
    const there = 2 + smooth(60, 100, far) * (1 - smooth(300, 420, far))
    const n = point([u - (d - b) * wide, v + (c - a) * wide], -1, i, [0, 0, there], 0.1)
    point([u + (d - b) * wide, v - (c - a) * wide], 1, i, [0, 0, there], 0.1)
    if (i) quad(n - 2, n, n + 1, n - 1)
  })
  // shadows as long as the sun is low: the stem's, and at its end the crown's
  const [away, aside] = [[0.934, 0.358], [-0.358, 0.934]]
  for (const { at: [u, v], high, wide } of shadows) {
    const long = high * 5.35
    for (let i = 0; i <= 5; i++) {
      const s = long * i / 5
      const spot = (side: number): Spot => [u + away[0] * s + aside[0] * side * wide * 0.62, v + away[1] * s + aside[1] * side * wide * 0.62]
      const n = point(spot(-1), -1, i / 5, [0, 0, 4], 0.14)
      point(spot(1), 1, i / 5, [0, 0, 4], 0.14)
      if (i) quad(n - 2, n - 1, n + 1, n)
    }
  }
  to.add(shapeOf({ position: values(sheet.position, 3), normal: values(sheet.normal, 3), metres: values(sheet.metres, 2), color: values(sheet.color, 3) }, sheet.index), { name: 'veld', frame: 'building', finish: LOOSE.veld, receives: true })
}

/** A tower of cloud over the far plain in the south-west, as they stand there after the rains. */
export function thunderhead({ to, at }: Work) {
  const clay = new Clay()
  const [u, v] = from(DOOR, 15000, 230)
  const [a, b] = from([0, 0], 2500, 320)
  const y = at(u, v) - 300
  clay.put(LOOSE.cloud, [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([p, q]) => ({ at: new Vector3(u + a * p, y + q * 4700, v + b * p), light: new Vector3(0, 1, 0), colour: mixed('#ffffff', '#ffffff', 0), s: (p + 1) / 2, t: q })), [0, 1, 2, 0, 2, 3])
  clay.raise(to, 'thunderhead', { casts: false, receives: false })
}

/** What lies about in the grass near the camp: a few stones, a termite hill, and a bleached branch. */
export function odds({ to, at, whole }: Work) {
  const clay = new Clay(whole ? 0.9 : 0.45)
  // termites' castles: a hump, and spires that lean together
  for (const [u, v, high, seed] of [[...from(DOOR, 74, 232), 2.3, 1], [...from(FIRE, 44, 12), 1.9, 2], [...from(KOPJE, 27, 290), 1.6, 3]] as [number, number, number, number][]) clay.within(stand([u, at(u, v), v], seed), () => {
    const earth = (_: number, round: number, { y }: Vector3) => mixed('#8a7250', '#b0946c', 0.25 + 0.5 * y / high + 0.25 * Math.sin(round * 19 + y * 5))
    clay.tube('granite', [[0, -0.4, 0, high * 0.62], [0, high * 0.08, 0, high * 0.47], [0.03, high * 0.3, 0, high * 0.3], [0, high * 0.6, 0.04, high * 0.2], [0.06, high * 0.85, 0, high * 0.12], [0.04, high, 0.02, high * 0.03]], earth, 14, 14, [0, 0, 1])
    for (let i = 0; i < 6; i++) { // buttresses that lean on it, none as high as another
      const [a, tall] = [i * 1.13 + seed, high * (0.34 + (i * 5 % 7) * 0.075)]
      const [x, z] = [Math.sin(a) * high, Math.cos(a) * high]
      clay.tube('granite', [[x * 0.5, -0.3, z * 0.5, high * 0.2], [x * 0.38, tall * 0.4, z * 0.38, high * 0.15], [x * 0.25, tall * 0.8, z * 0.25, high * 0.1], [x * 0.2, tall, z * 0.2, high * 0.03]], earth, 8, 8, [0, 0, 1])
    }
  })
  // a fallen bough, bleached by the sun
  const [x, z] = from(TREE, 6.4, 58)
  clay.within(stand([x, at(x, z), z], 0.7), () => {
    const grey = (_: number, round: number) => mixed('#8d8074', '#cbbba4', round * 1.2)
    clay.tube('bark', [[-1.5, 0.16, 0, 0.15], [-0.6, 0.13, 0.1, 0.13], [0.5, 0.2, 0, 0.1], [1.5, 0.12, 0.24, 0.05]], grey, 9, 12)
    clay.tube('bark', [[-0.1, 0.16, 0.05, 0.08], [0.3, 0.5, -0.3, 0.055], [0.8, 0.72, -0.5, 0.02]], grey, 7, 7)
    clay.tube('bark', [[0.6, 0.18, 0, 0.06], [1, 0.3, -0.4, 0.035], [1.5, 0.24, -0.8, 0.012]], grey, 6, 6)
  })
  clay.raise(to, 'odds')
}
