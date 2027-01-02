import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import { smooth } from '../../kit/noise'
import type { Kind } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { CASTLE, CHURCH, inland, inNorth, inSouth, YELLOW } from './land'
import { CORNER_SW, NORTH_HILL, onRow, ROW, SEABED, SOUTH_SHORE, SQUARE, towards } from './measures'
import { house } from './rows'

// What holds the harbour: olive terraces and pines behind the row, the dark wood in the south, villas in their gardens, and rock along the sea.

/** Villas by their bearing and their distance inland from the quays of the north, the way they face, and what they are like. */
const VILLAS = [
  { b: 153, d: 62, high: 9.5, wide: 13, wall: '#d5c392' }, { b: 163, d: 88, high: 10, wide: 15, wall: '#cb907c' }, { b: 171, d: 54, high: 9, wide: 11, wall: '#dfbd78' },
  { b: 178, d: 104, high: 10.5, wide: 14, wall: '#d5cab2' }, { b: 142, d: 96, high: 10, wide: 14, wall: '#cba264' }, { b: 186, d: 70, high: 9, wide: 12, wall: '#cf9a80' }, { b: 132, d: 52, high: 9, wide: 13, wall: '#d5c392' },
] as const
const north = (b: number, d: number): Spot => onRow(b, ROW.deep - d)
/** More in the valley and on the south side, where the map has houses too: where, which way they face, how wide and high. */
const OTHERS = [
  { at: [-176, -78], b: 120, wide: 12, high: 12, wall: '#c98f7c' }, { at: [-170, -52], b: 100, wide: 10, high: 13, wall: '#dfbd78' }, { at: [-168, -28], b: 80, wide: 12, high: 11, wall: '#bb7a62' }, { at: [-196, -44], b: 95, wide: 13, high: 12, wall: '#d5c392' },
  { at: [-214, -12], b: 75, wide: 13, high: 10, wall: '#cf9a80' }, { at: [-160, 22], b: 50, wide: 12, high: 9, wall: '#d5cab2' }, { at: [-118, 66], b: 30, wide: 14, high: 9.5, wall: '#dfbd78' }, { at: [-36, 104], b: 0, wide: 13, high: 9, wall: '#cf9a80' },
] as const
const gardens: Spot[] = [...VILLAS.map(({ b, d }) => north(b, d)), ...OTHERS.map(({ at }): Spot => [at[0], at[1]])]

/** Where nothing may grow: houses, quays, the church and what stands on the headland. */
function free(u: number, v: number, r: number): boolean {
  if (inland(u, v) < 2 + r) return false
  if (inNorth(u, v) > 0 && inNorth(u, v) < 21 + r * 0.6 && u < 38 && u > -125) return false
  if (u < SQUARE.east && u > SQUARE.west - 13 - r && v > SQUARE.north - 12 && v < CORNER_SW[1] + 14) return false
  if (inSouth(u, v) < 16 + r * 0.6 && v > -40 && u < 36) return false
  if (Math.hypot(u - CHURCH.at[0] - 3, v - CHURCH.at[1] - 9) < 33 + r * 0.4 || Math.hypot(u - CASTLE[0] + 8, v - CASTLE[1] + 7) < 24 + r * 0.5 || Math.hypot(u - YELLOW[0], v - YELLOW[1]) < 9.5 + r * 0.5) return false
  return gardens.every(([a, b]) => Math.hypot(u - a, v - b) > 8 + r * 0.7)
}

const DARK = (light: number, warm = 1) => new Color(0.74 * light * warm, 0.84 * light, 0.72 * light)

/** Whether olives stand there, on terraces, and not a wood. */
const tended = (u: number, v: number, ground: number) => u > -148 && inNorth(u, v) > inSouth(u, v) && inNorth(u, v) > 0 && ground > 7 && ground < 62 && Math.sin(u / 24 + 1.3) + Math.sin(v / 31 + u / 50) > -0.1
const REACH = 335

interface Crown { u: number; v: number; ground: number; wood: boolean; lump: number; /** How high the crowns are there. */ tall: number }
/** The roof of a wood over a net of spots, given in rows: crowns that grow into one another, out of which the taller trees stand. */
function leafRoof({ to, detail }: Work, name: string, rows: readonly (readonly Crown[])[]) {
  const [position, colour, metres, index]: number[][] = [[], [], [], []]
  // on small screens the ground far off is drawn from every third point, and stands metres higher in a fold of the hill
  const clear = detail.ground === 1 ? 1.6 : detail.ground * 2.6
  const known = new Map<string, number>()
  const corner = (i: number, j: number) => {
    const key = `${i},${j}`
    const found = known.get(key)
    if (found !== undefined) return found
    const { u, v, ground, lump, tall } = rows[j][i]
    const inner = [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([a, b]) => rows[j + b]?.[i + a]?.wood)
    position.push(u, ground + (inner ? clear + lump ** 1.3 * tall : -0.6), v)
    const tone = 0.8 + lump * 0.5
    colour.push(0.068 * tone, 0.105 * tone, 0.034 * tone)
    metres.push(inner ? lump : 0, 0)
    known.set(key, position.length / 3 - 1)
    return position.length / 3 - 1
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < rows[j].length; i++) {
    if (![rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]].every(({ wood }) => wood)) continue
    const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)]
    index.push(a, c, b, b, c, d)
  }
  const normal = new Array<number>(position.length).fill(0)
  for (let k = 0; k < index.length; k += 3) {
    const [p, q, r] = [0, 1, 2].map((c) => [0, 1, 2].map((x) => position[index[k + c] * 3 + x]))
    const [e, f] = [q.map((x, c) => x - p[c]), r.map((x, c) => x - p[c])]
    const out = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
    for (let c = 0; c < 3; c++) out.forEach((each, x) => { normal[index[k + c] * 3 + x] += each })
  }
  for (let k = 0; k < normal.length; k += 3) {
    const size = Math.hypot(normal[k], normal[k + 1], normal[k + 2]) || 1
    for (let c = 0; c < 3; c++) normal[k + c] /= size
  }
  if (index.length) to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(colour, 3), metres: values(metres, 2) }, index), { name, frame: 'building', finish: 'leafage', casts: detail.mouldings, receives: true })
}

function canopy(work: Work) {
  const { at, detail } = work
  const random = chance(31)
  const step = detail.mouldings ? 5.4 : detail.shadows ? 7.5 : 10
  const [n, m] = [Math.ceil(620 / step), Math.ceil(480 / step)]
  leafRoof(work, 'own canopy', Array.from({ length: m }, (_, j) => Array.from({ length: n }, (_, i): Crown => {
    const [u, v] = [-272 + (i + (random() - 0.5) * 0.5) * step, -240 + (j + (random() - 0.5) * 0.5) * step]
    const ground = at(u, v)
    const wood = Math.hypot(u, v) < REACH && Math.hypot(u - 27, v - 23) > 30 && ground > 1.5 && inNorth(u, v) < 190 && free(u, v, 1.5) && !tended(u, v, ground)
    return { u, v, ground, wood, lump: random(), tall: 5.2 }
  })))
  // the slopes round the valley, up to the ridge: the ways that the harbour looks, and only where nobody would build
  const [turns, grows] = detail.mouldings ? [116, 1.036] : detail.shadows ? [76, 1.06] : [58, 1.085]
  const rings = Math.ceil(Math.log(1250 / 262) / Math.log(grows))
  leafRoof(work, 'own far canopy', Array.from({ length: turns }, (_, j) => Array.from({ length: rings }, (_, i): Crown => {
    const b = towards(256 + (j + (random() - 0.5) * 0.6) / turns * 122)
    const d = 262 * grows ** (i + (random() - 0.5) * 0.6)
    const [u, v] = [b[0] * d, b[1] * d]
    const ground = at(u, v)
    return { u, v, ground, wood: ground > 13 && Math.hypot(u - CHURCH.at[0], v - CHURCH.at[1]) > 60 && (Math.hypot(u, v) > REACH - 26 || (u < -216 || v < -186)), lump: random(), tall: 5.5 + d * 0.011 }
  })))
}

function woods({ plant, at, detail, whole }: Work) {
  const random = chance(77)
  const sets = new Map<string, { kind: Kind; ring: 0 | 1 | 2; trees: { at: Spot; high: number; wide?: number; tint: Color; y?: number }[] }>()
  const put = (kind: Kind, ring: 0 | 1 | 2, tree: { at: Spot; high: number; wide?: number; tint: Color; y?: number }) => {
    const key = `${kind} ${ring}`
    if (!sets.has(key)) sets.set(key, { kind, ring, trees: [] })
    sets.get(key)!.trees.push(tree)
  }
  const step = whole ? 8.2 : detail.shadows ? 9.6 : 12.4
  for (let v = -235; v < 232; v += step) for (let u = -270; u < 350; u += step) {
    const [a, b] = [u + (random() - 0.5) * step, v + (random() - 0.5) * step]
    const [n, m] = [random(), random()]
    const from = Math.hypot(a - 27, b - 23)
    if (from > REACH - 5 || from < 14) continue
    const ground = at(a, b)
    const [up, down] = [inNorth(a, b), inSouth(a, b)]
    if (ground < 2 || !free(a, b, 3.4)) continue
    // what the hills themselves hide from every view is left out
    if (up > 185 || (down > 130 && b > 160)) continue
    const ring = whole && from < 100 ? 1 : 0
    const light = 0.84 + random() * 0.44
    const grown = whole ? 1.08 : 1.3
    const tall = whole && from < 150 ? 1 : ring
    if (tended(a, b, ground)) {
      if (n < 0.72) put('olive', ring, { at: [a, b], high: (4.4 + m * 2) * grown, tint: new Color(0.7 * light, 0.76 * light, 0.62 * light) })
      else if (n < 0.86) put('cypress', tall, { at: [a, b], high: 9 + m * 5, tint: DARK(light) })
      else put('broad', ring, { at: [a, b], high: (5.5 + m * 3) * grown, wide: (3 + m * 1.4) * grown, tint: DARK(light) })
    } else if (n > 0.74) put('umbrella', tall, { at: [a, b], high: 12 + m * 5, tint: DARK(light * 1.08) })
    else if (n > 0.66) put('cypress', tall, { at: [a, b], high: 11 + m * 4, tint: DARK(light) })
    else if (n < 0.5) put('broad', ring, { at: [a, b], high: (8 + m * 5) * grown, wide: (4.2 + m * 2) * grown, tint: DARK(light * (down > up ? 0.9 : 1)) })
  }
  for (const { kind, ring, trees } of sets.values()) plant(kind, trees.map((each) => ({ ...each, y: at(...each.at) - 0.5 })), ring)
  // low trees along the foot of the southern wood, over the wall of the open quay
  plant('broad', Array.from({ length: 24 }, (_, i) => {
    const [b, d] = [towards(-11 + i * 2.1), SOUTH_SHORE.r - 15 - (i % 2) * 5]
    return { at: [SOUTH_SHORE.at[0] + b[0] * d, SOUTH_SHORE.at[1] + b[1] * d] as Spot, high: 5.5 + random() * 2.5, wide: 3.1 + random(), tint: DARK(0.85 + random() * 0.3) }
  }), 0)
  // low scrub on the bank under the church, which has to stay in sight
  plant('bush', Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34 * 200 - 20) * Math.PI / 180
    const d = 25 + random() * 13
    return { at: [CHURCH.at[0] + 3 + Math.sin(a) * d * 1.05, CHURCH.at[1] + 9 + Math.cos(a) * d] as Spot, high: 1.3 + random() * 1.4, tint: DARK(0.85 + random() * 0.4) }
  }).filter(({ at: [u, v] }) => inland(u, v) > 23 && (u > SQUARE.east || v < SQUARE.north - 14)), whole ? 1 : 0)
  // the two pines over the castle
  plant('umbrella', [[CASTLE[0] - 15, CASTLE[1] - 5], [CASTLE[0] + 13, CASTLE[1] + 8]].map((spot, i) => ({ at: [spot[0], spot[1]], high: 15 + i * 2, tint: DARK(1.1) })), 1)
}

/** Dry stone walls that hold the olive terraces, each a line along the slope. */
function terraces({ k, at, detail, random }: Work) {
  k.group = 'own terraces'
  const long = detail.mouldings ? 2.2 : 5
  for (let d = 30; d < 92; d += 8.5) for (let b = 128; b < 192; b += long) {
    const [p, q] = [north(b, d), north(Math.min(192, b + long), d)]
    const [u, v] = p
    const open = Math.sin(u / 24 + 1.3) + Math.sin(v / 31 + u / 50)
    if (open < -0.15 || gardens.some(([x, z]) => Math.hypot(x - u, z - v) < 11) || Math.hypot(u - CHURCH.at[0], v - CHURCH.at[1]) < 36 || at(...p) < 4) continue
    const W = wall(p, q)
    const top = Math.max(at(...p), at(...q)) + 1 + random() * 0.15
    k.face('rubble', W, 0, W.length, top - 3.4, top, 0, '#a59880')
    k.quad('rubble', W.at(W.length, top), W.at(0, top), W.at(0, top + 0.05, -0.7), W.at(W.length, top + 0.05, -0.7), '#b4a78e')
  }
}

function villas({ k, at, detail }: Work) {
  const random = chance(606)
  k.group = 'own villas'
  const set = (middle: Spot, b: number, wide: number, high: number, colour: string, i: number) => {
    const [way, out] = [towards(b + 90), towards(b)]
    const corner = (s: number, d: number): Spot => [middle[0] + way[0] * s + out[0] * d, middle[1] + way[1] * s + out[1] * d]
    const deep = 9
    const foot = at(...middle)
    const low = Math.min(...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, d]) => at(...corner(s * wide / 2, d * deep / 2))))
    house(k, [corner(-wide / 2, deep / 2), corner(wide / 2, deep / 2), corner(wide / 2, -deep / 2), corner(-wide / 2, -deep / 2)],
      { wide, high, wall: colour, bays: 3, bands: i % 2 ? '#e8e1d0' : undefined, blocks: i % 3 === 0, tiles: i % 2 === 0, gables: i % 3 === 1 ? 1 : undefined, terrace: i % 5 === 3 }, { random, fine: detail.mouldings, foot, blinds: false })
    // the terrace it stands on
    const T = (s: number, d: number): Spot => corner(s * (wide / 2 + 3), d)
    const line = [T(-1, deep / 2 + 4.5), T(1, deep / 2 + 4.5), T(1, -deep / 2), T(-1, -deep / 2)]
    for (let j = 0; j < 3; j++) k.face('rubble', wall(line[(j + 3) % 4], line[j]), 0, wall(line[(j + 3) % 4], line[j]).length, low - 6, foot + (j === 1 ? 0.7 : 0.1), 0, '#b0a38a')
    k.cap('plain', line, foot - 0.02, '#b3a07f')
  }
  VILLAS.forEach(({ b, d, wide, high, wall: colour }, i) => set(north(b, d), b, wide, high, colour, i))
  OTHERS.forEach(({ at: [u, v], b, wide, high, wall: colour }, i) => set([u, v], b, wide, high, colour, i + 9))
}

/** Follows the water's edge from a spot on it, with the land on the right. */
function shoreline([u, v]: Spot, steps: number, long: number): { at: Spot; out: Spot }[] {
  const E = 0.5
  const line: { at: Spot; out: Spot }[] = []
  for (let i = 0; i < steps; i++) {
    for (let n = 0; n < 3; n++) {
      const [a, b] = [(inland(u + E, v) - inland(u - E, v)) / (2 * E), (inland(u, v + E) - inland(u, v - E)) / (2 * E)]
      const size = Math.max(0.2, Math.hypot(a, b))
      const by = inland(u, v) / size / size
      ;[u, v] = [u - a * by, v - b * by]
      if (n < 2) continue
      line.push({ at: [u, v], out: [-a / size, -b / size] })
      ;[u, v] = [u + b / size * long, v - a / size * long]
    }
  }
  return line
}

/** Rock where the wood comes down to the sea. */
function rocks({ to, at, detail }: Work) {
  const random = chance(5)
  const long = detail.mouldings ? 2.6 : 7
  const build = (start: Spot, metres: number, name: string) => {
    const line = shoreline(start, Math.round(metres / long), long)
    const shape = [[3.4, -2.6, 0.5], [1.9, -0.5, 1.1], [1, 0.9, 1.1], [-0.5, 1.7, 1.2], [-1.7, 3.1, 1], [-3.6, 4.2, 0.9], [-7.5, 3.2, 0.2]] as const
    const [position, color, metresAt, index]: number[][] = [[], [], [], []]
    line.forEach(({ at: [u, v], out: [a, b] }, i) => shape.forEach(([o, y, rough], j) => {
      const [push, up] = [(random() - 0.5) * 2.2 * rough, (random() - 0.5) * 1.5 * rough]
      const ends = smooth(0, 3, i) * smooth(line.length - 1, line.length - 4, i)
      const [x, z] = [u + a * (o + push) * (0.4 + 0.6 * ends), v + b * (o + push) * (0.4 + 0.6 * ends)]
      const land = at(x, z)
      position.push(x, j === shape.length - 1 ? Math.min(land - 0.4, 9) : Math.max(SEABED, y * (0.5 + 0.5 * ends) + up), z)
      const tone = 0.34 + random() * 0.16
      color.push(tone * 1.02, tone * 0.93, tone * 0.8)
      metresAt.push(i * long, o)
      if (i && j) {
        const [p, q] = [(i - 1) * shape.length + j - 1, i * shape.length + j - 1]
        index.push(p, p + 1, q, q, p + 1, q + 1)
      }
    }))
    const flat = index.flatMap((n) => position.slice(n * 3, n * 3 + 3))
    const pick = (from: number[], size: number) => index.flatMap((n) => from.slice(n * size, n * size + size))
    const normal: number[] = []
    for (let n = 0; n < flat.length; n += 9) { // every face by itself, as broken stone is
      const [p, q] = [[0, 1, 2].map((c) => flat[n + 3 + c] - flat[n + c]), [0, 1, 2].map((c) => flat[n + 6 + c] - flat[n + c])]
      const out = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
      const size = Math.hypot(...out) || 1
      for (let c = 0; c < 3; c++) normal.push(...out.map((each) => each / size))
    }
    to.add(shapeOf({ position: values(flat, 3), normal: values(normal, 3), color: values(pick(color, 3), 3), metres: values(pick(metresAt, 2), 2) }), { name: `own rocks ${name}`, frame: 'building', finish: 'shoreRock', casts: detail.mouldings, receives: true })
  }
  build([35, 60], 560, 'south')
  const [u, v] = onRow(ROW.from - 1.5, ROW.deep)
  // the same way round, which is towards the quay
  const far: Spot = [NORTH_HILL.at[0] + towards(92)[0] * NORTH_HILL.r, NORTH_HILL.at[1] + towards(92)[1] * NORTH_HILL.r]
  build(far, Math.hypot(u - far[0], v - far[1]) * 1.07, 'north')
}

export function hills(work: Work) {
  canopy(work)
  terraces(work)
  villas(work)
  rocks(work)
  woods(work)
}
