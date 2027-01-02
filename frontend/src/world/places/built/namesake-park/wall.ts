import { Color, Vector3 } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { LOOSE, OVAL } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { INK, trodden, WALL } from './measures'
import { ball, cut, here, limb, many, shaded, tube } from './parts'

// What is left of the goods shed: a wall of brick, seven bays long, whole at its left end and broken down step by step to its right.

const { line: FRONT, thick: THICK, west: LEFT, bay: BAY, bays: BAYS, wide: WIDE, low: LOW, high: HIGH, band: BAND } = WALL
const HALF = WIDE / 2
const middle = (bay: number) => LEFT + BAY * (bay + 0.5)
const RIGHT = LEFT + BAY * BAYS
/** Bays whose lower windows are whole, and whose upper ones are. */
const [LOWER, UPPER] = [[0, 1, 2, 3, 4], [0, 1]]

/** A window with a round head, as u and y, from its lower left corner up and over. */
const head = (at: number, [foot, top]: readonly [number, number], steps: number): Spot[] => [[at - HALF, foot], ...Array.from({ length: steps + 1 }, (_, i): Spot => {
  const a = Math.PI * (1 - i / steps)
  return [at + Math.cos(a) * HALF, top - HALF + Math.sin(a) * HALF]
}), [at + HALF, foot]]

/** A line of broken brick from one spot to another, down in steps as high as two or four courses. */
function ragged([u0, y0]: Spot, [u1, y1]: Spot, random: () => number): Spot[] {
  const line: Spot[] = [[u0, y0]]
  const n = Math.max(2, Math.round(Math.abs(u1 - u0) / 0.5))
  let y = y0
  for (let i = 1; i <= n; i++) {
    const u = u0 + (u1 - u0) * (i - 0.25 + (i < n ? random() * 0.3 : 0.25)) / n
    line.push([u, y])
    if (i === n) break
    const goal = y0 + (y1 - y0) * i / n + (random() - 0.5) * 0.55
    y = Math.round(goal / 0.15) * 0.15
    line.push([u, y])
  }
  line.push([u1, y1])
  return line
}

/** The wall's outline from its right foot over its broken top to its left foot, as it is seen from the park. */
function outline(steps: number): Spot[] {
  const random = chance(1875)
  const top: Spot[] = [[LEFT - 0.4, 9.5], [LEFT - 0.4, 10], [-15, 12.25], [-12.6, 11.25], ...ragged([-12.6, 10.9], [-9.2, 9.35], random)]
  const arc = head(middle(2), HIGH, steps * 2)
  // the third upper window has lost the right half of its head, the fourth all but its feet
  top.push(...ragged([-9.2, 9.5], [-6.4, 9.05], random), ...arc.slice(1, steps + 1).reverse(), [middle(2) - HALF, HIGH[0]], [middle(2) + HALF, HIGH[0]])
  top.push(...ragged([middle(2) + HALF, 7.9], [middle(3) - HALF, 7.3], random), [middle(3) - HALF, HIGH[0]], [middle(3) + HALF, HIGH[0]])
  top.push(...ragged([middle(3) + HALF, 6.8], [9.1, 5.45], random), ...ragged([9.1, 5.1], [middle(5) - HALF, 4.3], random))
  top.push([middle(5) - HALF, LOW[0]], [middle(5) + HALF, LOW[0]], ...ragged([middle(5) + HALF, 3.3], [RIGHT - 2.6, 1.9], random), ...ragged([RIGHT - 2.6, 1.6], [RIGHT + 0.3, 1.05], random))
  return [[LEFT - 0.4, -0.6], ...top, [RIGHT + 0.3, -0.6]].map(([u, y]): Spot => [u, y]).reverse()
}

/** How high the wall stands at a spot, where no window goes through it. */
function topAt(line: readonly Spot[], u: number): number {
  let most = 0
  line.forEach(([a, y], i) => {
    const [b, z] = line[(i + 1) % line.length]
    if (a !== b && u >= Math.min(a, b) && u <= Math.max(a, b)) most = Math.max(most, y + (z - y) * (u - a) / (b - a))
  })
  return most
}

/** Two rings of brick on edge about the head of a window, with a stone at its crown and at each foot. */
function ringed(k: Kit, y: number, at: number, top: number, whole: boolean, share = 1) {
  const spring = top - HALF
  for (const [face, way] of [[FRONT, 1], [FRONT - THICK, -1]] as const) {
    if (way < 0 && !whole) continue
    const n = whole ? 26 : 10
    for (let i = 0; i < n * share; i++) {
      const [a0, a1] = [Math.PI * (1 - i / n), Math.PI * (1 - (i + 1) / n)]
      const on = (a: number, r: number, out: number): Point => [at + Math.cos(a) * r, y + spring + Math.sin(a) * r, face + way * out]
      const tone = ['#8a5644', '#744738', '#80503f'][i % 3]
      const [r0, r1, D] = [HALF - 0.02, HALF + 0.44, 0.05]
      const q = (a: Point, b: Point, c: Point, d: Point, colour: string) => (way > 0 ? k.quad('oldbrick', a, b, c, d, colour) : k.quad('oldbrick', b, a, d, c, colour))
      q(on(a0, r0, D), on(a1, r0, D), on(a1, r1, D), on(a0, r1, D), tone)
      q(on(a0, r1, D), on(a1, r1, D), on(a1, r1, 0), on(a0, r1, 0), tone)
      q(on(a1, r0, D), on(a0, r0, D), on(a0, r0, 0), on(a1, r0, 0), INK.soot)
    }
    const stone = (u: number, h: number, w: number, high: number) => k.box('ashlar', [u - w, y + h, Math.min(face, face + way * 0.09)], [u + w, y + h + high, Math.max(face, face + way * 0.09)], INK.blond, '')
    if (share === 1) stone(at, top - 0.06, 0.17, 0.58)
    stone(at - HALF - 0.21, spring - 0.3, 0.25, 0.3)
    if (share === 1) stone(at + HALF + 0.21, spring - 0.3, 0.25, 0.3)
  }
}

/** Thin bars of rusted iron that held the glass. Some have gone. */
function bars(k: Kit, y: number, at: number, [foot, top]: readonly [number, number], lost: number, whole: boolean) {
  const gone = at === middle(0) && foot === HIGH[0] // one may look out of this window, and little is left in it
  const v = FRONT - THICK * 0.55
  const spring = top - HALF
  const over = (x: number) => spring + Math.sqrt(Math.max(0, HALF * HALF - x * x))
  const bar = (a: Spot, b: Spot, r = 0.03) => limb(k, 'rusty', [at + a[0], y + a[1], v], [at + b[0], y + b[1], v], r, r, INK.rust, 4)
  const uprights = whole ? [-1.13, -0.57, 0, 0.57, 1.13] : [-0.85, 0, 0.85]
  uprights.forEach((x, i) => gone && i > 1 ? null : bar([x, foot], [x, (i + lost) % 4 === 1 ? foot + (spring - foot) * 0.45 : over(x)], i === 2 && whole ? 0.045 : 0.028))
  const n = gone ? 1 : whole ? 4 : 2
  for (let i = 1; i <= n; i++) {
    const h = foot + (spring - foot) * i / n
    bar([-HALF, h], [(i + lost) % 3 ? HALF : 0.57, h], i === n ? 0.045 : 0.025)
  }
  if (whole && !gone) tube(k, 'rusty', Array.from({ length: 11 }, (_, i): Point => [at - Math.cos(i / 10 * Math.PI) * 0.86, y + spring + Math.sin(i / 10 * Math.PI) * 0.86, v]), 0.025, INK.rust, 4)
}

/** Ivy: leaves that hang over one another, thickest by the second bay. */
function ivy({ to, at, whole, detail }: Work, line: readonly Spot[]) {
  const random = chance(77)
  const y = at(0, FRONT)
  const open = (u: number, h: number, by: number) => Array.from({ length: BAYS }, (_, bay) => bay).some((bay) => {
    const x = Math.abs(u - middle(bay))
    if (x > HALF - by) return false
    return [LOW, HIGH].some(([foot, top]) => h > foot + by && h < top - HALF + Math.sqrt(Math.max(0, HALF * HALF - x * x)) - by)
  })
  /** Where it climbs: about which u, how far to either side, and how high. */
  const climbs = [[-14.6, 1.9, 11], [-20.4, 1, 6.2], [-8.8, 1.1, 8.4], [-3, 0.7, 4.6], [9, 0.9, 4.2], [17, 2.2, 1.6]] as const
  const thick = (u: number, h: number) => climbs.reduce((most, [c, wide, high]) => {
    const reach = wide * (0.72 + 0.5 * (h / high) * (1.2 - h / high) * 2) * (1 + 0.28 * Math.sin(h * 1.9 + c) + 0.16 * Math.sin(h * 4.7 + u))
    return Math.max(most, Math.min(1 - Math.abs(u - c - 0.35 * Math.sin(h * 0.9 + c)) / reach, (high + 0.6 * Math.sin(u * 2.1) - h) / 0.9))
  }, 0)
  const spots: { at: Point; turn: number; size: number; colour: [number, number, number] }[] = []
  const most = whole ? detail.corners ? 15000 : 8500 : detail.shadows ? 3400 : 1100
  const grown = whole ? 1 : detail.shadows ? 1.25 : 1.8
  for (let i = 0; i < most; i++) {
    const [c, wide, tall] = climbs[[0, 0, 0, 0, 1, 2, 2, 3, 4, 5][i % 10]]
    const [u, h] = [Math.max(LEFT - 0.35, c + (random() - 0.5) * wide * 2.6), random() * (tall + 0.6)]
    if (thick(u, h) < 0.06 + random() ** 4 * 0.5 || open(u, h, 0.25) || h > topAt(line, u) + 0.15) continue
    const pier = Math.abs(u - LEFT - Math.round((u - LEFT) / BAY) * BAY) < 0.62 ? 0.2 : 0 // it climbs over the piers too
    spots.push({ at: [u, y + h, FRONT + pier + 0.05 + random() * 0.16], turn: random() * 6.28, size: (0.24 + random() * 0.16) * grown, colour: [0.55 + random() * 0.6, 0.6 + random() * 0.6, 0.4 + random() * 0.35] })
  }
  to.crowd(to.shape('ivy', () => hanging()), spots.map(({ at, size, colour }) => ({ at, size, turn: (random() - 0.5) * 0.9, colour: leafy(colour) })), { name: 'own ivy', frame: 'building', finish: 'leaves', casts: false, receives: true })
}
const leafy = ([r, g, b]: [number, number, number]) => new Color(r, g, b)
/** Two sprays of ivy, flat on the wall behind them but for their lower edge. */
function hanging() {
  const plant = new Plant()
  const light = new Vector3(0, 0.45, 0.9).normalize()
  plant.spray(new Vector3(0, 0, 0.02), new Vector3(0.12, 0.35, 1), light, 1, 1, 0.4, LOOSE, new Color('#34522a'))
  plant.spray(new Vector3(0.1, -0.12, 0.1), new Vector3(-0.2, 0.5, 1), light, 0.8, 0.8, 2.2, OVAL, new Color('#48682f'))
  return plant.build(1)
}

/** Six iron columns of the shed in two rows, with a beam over each three. */
function columns(work: Work) {
  const { k, at, whole } = work
  const rows = [-44.5, -50.5]
  const posts = [-22, -16, -10]
  const stands = rows.flatMap((v) => posts.map((u) => ({ at: [u, at(u, v), v] as const })))
  many(work, 'own shed columns', (s) => {
    s.box('ashlar', [-0.42, -0.3, -0.42], [0.42, 0.28, 0.42], INK.blond)
    s.lathe('rusty', 0, 0, [[0.26, 0.28], [0.26, 0.38], [0.19, 0.46], [0.165, 0.6], [0.15, 2.4], [0.14, 4.35], [0.19, 4.42], [0.19, 4.5], [0.15, 4.56], [0.16, 4.66], [0.28, 4.82], [0.28, 4.9]], '#4b3a36', whole ? 12 : 7)
  }, stands)
  k.group = 'own shed beams'
  for (const v of rows) {
    const y = at(-16, v) + 4.9
    k.box('rusty', [-22.6, y, v - 0.15], [-9.4, y + 0.05, v + 0.15], '#54413b', '')
    k.box('rusty', [-22.6, y + 0.05, v - 0.03], [-9.4, y + 0.33, v + 0.03], '#4b3a36', '')
    k.box('rusty', [-22.6, y + 0.33, v - 0.15], [-9.4, y + 0.38, v + 0.15], '#54413b', '')
    if (whole) for (let u = -22.4; u < -9.5; u += 0.6) for (const side of [-1, 1]) ball(k, 'rusty', here, [u, y + 0.08, v + side * 0.1], [0.025, 0.025, 0.025], '#5f4a42', 4, 2, [0, 1])
  }
}

/** The outline of the old floor, two courses of brick in the grass, and the bricks that lie about the wall's low end. */
function floor(work: Work) {
  const { k, at } = work
  k.group = 'own floor lines'
  for (const u of [LEFT - 0.2, RIGHT + 0.1]) for (let v = FRONT + 0.4; v < -18; v += 3) if (!trodden(u, v + 1.5, 1.6)) k.box('oldbrick', [u - 0.24, at(u, v) - 0.3, v], [u + 0.24, at(u, v) + 0.14 - (v > -24 ? 0.07 : 0), Math.min(v + 3, -18)], shaded(INK.brick, 1.06))
  if (!work.whole) return
  const random = chance(9)
  many(work, 'garden things fallen bricks', (s) => s.box('oldbrick', [-0.11, 0, -0.053], [0.11, 0.068, 0.053], '#97513f', ''), Array.from({ length: 120 }, (_, i) => {
    const [u, v] = [8 + random() * 15, FRONT + 0.25 + random() ** 2 * 2.4]
    return { at: [u, at(u, v) - 0.01 + (i % 5 ? 0 : 0.06), v] as const, turn: random() * 6.3 }
  }), { spare: 'detail' })
}

export function wall(work: Work) {
  const { k, at, whole } = work
  const y = at(0, FRONT)
  const steps = whole ? 9 : 5
  const line = outline(steps)
  const up = (ring: readonly Spot[]) => ring.map(([u, h]): Spot => [u, y + h])
  k.group = 'own wall'
  const holes = [...LOWER.map((bay) => head(middle(bay), LOW, steps * 2)), ...UPPER.map((bay) => head(middle(bay), HIGH, steps * 2))]
  cut(k, 'oldbrick', up(line), holes.map(up), FRONT, FRONT - THICK, INK.brick, { edge: '#8a5142', behind: '#7c4739' })
  // piers between the bays, as high as the wall still stands there, each with a cap that sheds the rain
  for (let bay = 0; bay <= BAYS; bay++) {
    const u = LEFT + bay * BAY + (bay ? bay === BAYS ? -0.1 : 0 : 0.1)
    const top = Math.min(topAt(line, u) - 0.25, 10.4)
    for (const [front, back] of [[FRONT + 0.22, FRONT - 0.02], [FRONT - THICK + 0.02, FRONT - THICK - 0.22]]) {
      k.box('oldbrick', [u - 0.55, y - 0.5, back], [u + 0.55, y + top, front], shaded(INK.brick, 0.96))
      k.box('ashlar', [u - 0.64, y - 0.5, back - 0.06], [u + 0.64, y + 0.62, front + 0.09], '#a78d68')
    }
  }
  // a plinth, the band between the storeys and the sills, in sandstone black with a century of soot
  k.box('ashlar', [LEFT - 0.46, y - 0.5, FRONT - THICK - 0.08], [RIGHT + 0.25, y + 0.55, FRONT + 0.08], '#9c8362')
  k.box('ashlar', [LEFT - 0.44, y + BAND, FRONT - 0.02], [7.6, y + BAND + 0.3, FRONT + 0.12], '#b0966e', '')
  k.box('ashlar', [LEFT - 0.44, y + BAND + 0.3, FRONT - 0.02], [7.4, y + BAND + 0.38, FRONT + 0.2], INK.blond, '')
  const sill = (bay: number, foot: number) => k.box('ashlar', [middle(bay) - HALF - 0.18, y + foot - 0.24, FRONT - THICK - 0.1], [middle(bay) + HALF + 0.18, y + foot + 0.035, FRONT + 0.16], INK.blond, '')
  for (const bay of [...LOWER, 5]) sill(bay, LOW[0])
  for (const bay of [...UPPER, 2, 3]) sill(bay, HIGH[0])
  // the coping of the gable that still stands, and a round hole high in it
  for (const [[u0, h0], [u1, h1]] of [[[LEFT - 0.55, 9.95], [-15, 12.28]], [[-15, 12.28], [-12.5, 11.24]]] as [Spot, Spot][]) {
    const [a, b] = [[u0, y + h0], [u1, y + h1]]
    const at = (p: number[], up_: number, v: number): Point => [p[0], p[1] + up_, v]
    const [f, g] = [FRONT + 0.14, FRONT - THICK - 0.14]
    k.quad('ashlar', at(a, 0, f), at(b, 0, f), at(b, 0.2, f), at(a, 0.2, f), INK.blond)
    k.quad('ashlar', at(b, 0, g), at(a, 0, g), at(a, 0.2, g), at(b, 0.2, g), INK.blond)
    k.quad('ashlar', at(a, 0.2, f), at(b, 0.2, f), at(b, 0.2, g), at(a, 0.2, g), '#cbb48d')
    k.quad('ashlar', at(a, 0, g), at(b, 0, g), at(b, 0, f), at(a, 0, f), '#8a7556')
  }
  const eye: Point = [-15, y + 10.5, 0]
  for (const [v, way] of [[FRONT, 1], [FRONT - THICK, -1]]) for (let i = 0; i < 16; i++) {
    const on = (n: number, r: number, out: number): Point => [eye[0] + Math.cos(n / 8 * Math.PI) * r, eye[1] + Math.sin(n / 8 * Math.PI) * r, v + way * out]
    const q = (a: Point, b: Point, c: Point, d: Point, finish: string, colour: string) => (way > 0 ? k.quad(finish, a, b, c, d, colour) : k.quad(finish, b, a, d, c, colour))
    q(on(i, 0.72, 0.06), on(i + 1, 0.72, 0.06), on(i + 1, 0.46, 0.06), on(i, 0.46, 0.06), 'ashlar', INK.blond)
    q(on(i, 0.72, 0), on(i + 1, 0.72, 0), on(i + 1, 0.72, 0.06), on(i, 0.72, 0.06), 'ashlar', INK.blond)
    k.tri('oldbrick', way > 0 ? on(i, 0.47, 0.02) : on(i + 1, 0.47, 0.02), way > 0 ? on(i + 1, 0.47, 0.02) : on(i, 0.47, 0.02), [eye[0], eye[1], v + way * 0.02], '#4a2c26')
  }
  for (const bay of LOWER) ringed(k, y, middle(bay), LOW[1], whole)
  for (const bay of UPPER) ringed(k, y, middle(bay), HIGH[1], whole)
  ringed(k, y, middle(2), HIGH[1], whole, 0.5)
  k.group = 'own wall bars'
  LOWER.forEach((bay, i) => bars(k, y, middle(bay), LOW, i, whole))
  UPPER.forEach((bay, i) => bars(k, y, middle(bay), HIGH, i + 2, whole))
  // lamps let into the ground at the foot of the piers
  many(work, 'own wall washers', (s) => {
    s.lathe('iron', 0, 0, [[0.2, -0.1], [0.2, 0.05], [0.14, 0.06]], INK.iron, 10)
    s.lathe('glow', 0, 0, [[0.14, 0.055], [0, 0.07]], '#ffcf94', 10)
  }, Array.from({ length: BAYS }, (_, bay) => ({ at: [LEFT + bay * BAY + 0.1, at(LEFT + bay * BAY, FRONT + 0.75), FRONT + 0.75] as const })), { casts: false })
  columns(work)
  floor(work)
  ivy(work, line)
}
