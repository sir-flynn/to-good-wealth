import type { Point, Spot } from '../../kit/building/Faces'
import type { PlaceDetail } from '../../detail'
import { CLIFF, CREAM, FACE, LINTEL, MOUTH, NICHE, OUTER, outer, PLAZA, siq, SIQ_END, STREAK, TOMBS, VARNISH } from './measures'
import { climbed, floorAt, landAt } from './mass'
import { clamp, mix, noise, rough, smooth } from '../../kit/noise'
import { between, type Sheets, type Tone, tone } from './sheets'

// One cliff goes all the way round: in from the far end of the Siq, round the plaza, over the niche of the front, out along one side of the
// Outer Siq and back along the other, and away again down the Siq. It faces the floor, and has no back: whoever comes in over the rock sees
// through it.

interface Foot { at: Spot; /** Towards the floor. */ out: Spot; /** Metres along the cliff. */ run: number }

/** Part of the edge of the plaza, from one angle to another in turns of a quarter: 0 is its north-west end, 1 the side of the Siq. */
const edge = (from: number, to: number, steps = 60): Spot[] => Array.from({ length: steps + 1 }, (_, i) => {
  const { middle: [u, v], long, deep, square } = PLAZA
  const a = (from + (to - from) * i / steps) * Math.PI / 2
  const round = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / square)
  return [u + long * round(Math.cos(a)), v + deep * round(Math.sin(a))]
})
/** A line by steps of some function. */
const line = (from: number, to: number, steps: number, at: (s: number) => Spot) => Array.from({ length: steps + 1 }, (_, i) => at(from + (to - from) * i / steps))

/** Its whole foot, from the left wall of the Siq to the right one, with how finely it is drawn there. */
function foot(step: number): Foot[] {
  const wall = (side: 1 | -1) => (v: number): Spot => [siq(v).u + side * siq(v).half, v]
  const side = (way: 1 | -1) => (u: number): Spot => [u, outer(u).v + way * outer(u).half]
  const [left, right] = [siq(MOUTH).u - siq(MOUTH).half, siq(MOUTH).u + siq(MOUTH).half]
  const [out, home] = [edge(1, 3), edge(3, 5)]
  const parts: Spot[][] = [
    [...line(SIQ_END, MOUTH + 0.8, 90, wall(-1)), ...out.filter(([u, v]) => (v > PLAZA.middle[1] ? u < left - 0.9 : u < -NICHE - 1)), [-NICHE, FACE]],
    [[-NICHE, FACE], [NICHE, FACE]],
    [[NICHE, FACE], ...home.filter(([u, v]) => v < PLAZA.middle[1] && u > NICHE + 1 && v < side(-1)(Math.max(u, OUTER.from))[1] - 1), ...line(OUTER.from + 7, OUTER.to, 30, side(-1)),
      ...line(0, 1, 8, (t) => [OUTER.to + Math.sin(t * Math.PI) * 8, outer(OUTER.to).v - Math.cos(t * Math.PI) * outer(OUTER.to).half]), ...line(OUTER.to, OUTER.from + 5, 30, side(1)),
      ...edge(0, 1).filter(([u, v]) => v > outer(OUTER.from).v + outer(OUTER.from).half + 1 && u > right + 0.9), ...line(MOUTH - 1.3, SIQ_END, 90, wall(1))],
  ]
  let run = 0
  const feet: Foot[] = []
  parts.forEach((part, n) => {
    // rounded off while it is fine, so that every level has the same corners
    let now = even(part, 1)
    if (n !== 1) for (let pass = 0; pass < 2; pass++) now = now.map((p, i) => (i < 2 || i > now.length - 3 ? p : [mix(p[0], (now[i - 1][0] + now[i + 1][0]) / 2, 0.6), mix(p[1], (now[i - 1][1] + now[i + 1][1]) / 2, 0.6)]))
    now = even(now, step)
    now.slice(n ? 1 : 0).forEach((at) => feet.push({ at, out: [0, 1], run: 0 }))
  })
  feet.forEach((each, i) => {
    const [[a, b], [c, d]] = [feet[Math.max(0, i - 1)].at, feet[Math.min(feet.length - 1, i + 1)].at]
    const long = Math.hypot(c - a, d - b)
    each.out = [-(d - b) / long, (c - a) / long]
    if (i) run += Math.hypot(each.at[0] - a, each.at[1] - b)
    each.run = run
  })
  return feet
}

/** The same line in even steps, longer ones far from the plaza. */
function even(points: readonly Spot[], step: number): Spot[] {
  const made: Spot[] = [points[0]]
  let left = step
  for (let i = 1; i < points.length; i++) {
    let [a, b] = points[i - 1]
    const [c, d] = points[i]
    let long = Math.hypot(c - a, d - b)
    while (long > left) {
      const t = left / long
      ;[a, b] = [mix(a, c, t), mix(b, d, t)]
      long -= left
      made.push([a, b])
      left = step * (1 + (step === 1 ? 0 : b > 60 ? smooth(66, 130, b) * 3 : smooth(100, 130, a) * 1.5))
    }
    left -= long
  }
  const [end, before] = [points[points.length - 1], made[made.length - 1]]
  if (Math.hypot(end[0] - before[0], end[1] - before[1]) < step * 0.5 && made.length > 1) made.pop()
  return [...made, end]
}

/** The beds of the rock, from the foot up: where each begins below the head of the niche, and by shares above it. Low leaves every other one out. */
const BEDS = [0, 3.1, 5.2, 9.4, 12.1, 17.6, 20.2, 25.5, 28.4, 33.9, 37.2, 41.2]
const UPPER_BEDS = [0, 0.16, 0.37, 0.5, 0.74]
interface Row { /** Metres below the head of the niche, or a share of what is above it. */ at: number; bed: number; /** How far up its bed. */ part: number }
/** Rows of points with two close together wherever one bed ends and the next begins, so that a ledge has an edge. */
function rowsOf(beds: readonly number[], end: number, step: number, gap: number, first: number): Row[] {
  return beds.flatMap((from, n) => {
    const to = beds[n + 1] ?? end
    const count = Math.max(1, Math.round((to - from) / step))
    const [low, high] = [n ? from + gap : from, n + 1 < beds.length ? to - gap : to]
    return Array.from({ length: count + 1 }, (_, i) => ({ at: mix(low, high, i / count), bed: first + from, part: i / count }))
  })
}

/** How far one bed stands out: in blocks with upright breaks between them, a few of which have fallen out. */
function blocks(bed: number, run: number) {
  const long = 4 + noise(Math.round(bed * 7), 1, 5) * 7
  const q = run / long + bed * 3.7 + rough(run * 0.13, bed, 2, 2) * 0.9
  const c = Math.floor(q)
  const stands = (n: number) => {
    const by = noise(n, Math.round(bed * 10), 9)
    return by < 0.13 ? -2.3 : by * 1.9 - 1.05
  }
  return mix(stands(c), stands(c + 1), smooth(0.88, 1, q - c))
}

/** How far the rock stands out of its own plain line at a spot: beds, blocks, cracks, and a hollow foot. */
function worn(u: number, y: number, v: number, run: number, high: number, { bed, part }: Row, whole: number) {
  const broken = (1 - whole * 0.75) * (0.3 + 0.7 * smooth(0.36, 0.62, noise(run * 0.045, y * 0.05, 21))) // some of it is whole, and some in pieces
  const crack = Math.abs(noise(run * 0.1 + rough(u * 0.1, y * 0.07, v * 0.1, 2) * 1.6, y * 0.014, 7) - 0.5)
  return rough(u * 0.055, y * 0.05, v * 0.055, 2) * 7 + (blocks(bed, run) - (1 - part) ** 2 * 0.5) * broken - smooth(0.055, 0, crack) * 2.2 * smooth(0, 14, y) + rough(u * 0.3, y * 0.42, v * 0.3, 3) * 0.8 - smooth(5, 0.5, y) * 1.1 - 3.6 * (y / high) ** 2
}
/** The beds dip and rise a little along the cliff. */
const dips = (run: number, y: number) => rough(run * 0.021, y * 0.02, 33, 2) * 5 * smooth(0, 8, y)

/** What water and wind did to the walls nearest to whoever arrives, on top of all that: thin beds, scallops, and chips off every edge. */
function weathered(u: number, y: number, v: number, run: number) {
  const warp = rough(run * 0.2, y * 0.16, 41, 2) * 2.6
  const thin = (size: number, seed: number) => { // beds so many metres thick, each broken off at its own places
    const e = y / size + warp / size
    const bed = Math.floor(e)
    const stands = (n: number) => noise(n, Math.floor(run * 0.45 / size + n * 0.37), seed) - 0.5
    return mix(stands(bed), stands(bed + 1), smooth(0.84, 1, e - bed))
  }
  const split = Math.abs(noise(run * 0.42 + y * 0.07, y * 0.1, 51) - 0.5)
  return 0.06 + thin(0.95, 43) * 0.66 + thin(0.34, 45) * 0.17 * smooth(0.35, 0.6, noise(run * 0.3, y * 0.3, 49)) - smooth(0.5, 0.8, noise(run * 0.9 + 3, (y + warp) * 0.7, 47)) * 0.34 - smooth(0.04, 0, split) * 0.45 + rough(u * 1.9, y * 2.3, v * 1.9, 3) * 0.24
}

/** The ledge that the juniper holds on to. */
export const JUNIPER = { u: -21, v: 16, y: 25.5 } as const

/** The shelf of the rock where it turns from a wall into a hill: metres back from its edge, and up. */
const SHOULDER = [[1.6, 1.3], [4, 2.4], [7.4, 2.6], [11.5, 1], [16, -6]] as const

export function cliffs(sheets: Sheets, { shadows, garden, corners }: PlaceDetail, given: (u: number, v: number) => number) {
  const step = !shadows ? 2.5 : garden === 'plain' ? 2.3 : corners ? 1.05 : 1.3
  const feet = foot(step)
  const some = (beds: readonly number[]) => (shadows ? beds : beds.filter((_, n) => n % 2 === 0))
  const lower = rowsOf(some(BEDS), LINTEL, step * 1.12, 0.07, 0)
  const upper = rowsOf(some(UPPER_BEDS), 1, step * 0.07, 0.004, 50).slice(1)
  const [low, high] = [lower.length - 1, upper.length]
  const all = [...lower, ...upper]
  const rows = all.length + SHOULDER.length
  const [rock, streak, cream, varnish] = [CLIFF, STREAK, CREAM, VARNISH].map((hex) => tone(hex))
  const columns = feet.map(({ at: [u, v], out, run }) => {
    const floor = floorAt(u, v)
    const reach = Math.hypot(u, v) > 64 ? climbed(Math.hypot(u, v) + 12) + 3 : 9
    const [a, b] = [u - out[0] * reach, v - out[1] * reach]
    const over = Math.max(landAt(a, b, given(a, b)) - floor, 1)
    const niche = Math.abs(u) <= NICHE + 0.01 && Math.abs(v - FACE) < 0.1
    const toNiche = Math.abs(v - FACE) < 9 ? Math.abs(Math.abs(u) - NICHE) : 9
    return { u, v, out, run, floor, over, reach, niche, toNiche, narrow: v > MOUTH - 3 && Math.abs(u - siq(v).u) < siq(v).half + 4 ? smooth(MOUTH - 2, MOUTH + 0.2, v) * smooth(siq(v).half + 4, siq(v).half + 1.5, Math.abs(u - siq(v).u)) : 0 }
  })
  const point = (i: number, j: number): Point => {
    const { u, v, out, run, floor, over, reach, niche, toNiche, narrow } = columns[j]
    const shoulder = i - low - high - 1
    const row = all[Math.min(i, all.length - 1)]
    const fits = Math.min(1, over / 56)
    let y = shoulder >= 0 ? over + SHOULDER[shoulder][1] * Math.min(1, over / 20) : i <= low ? row.at * fits : mix(LINTEL * fits, over, row.at)
    let d = worn(u, y, v, run, Math.max(over, 20), row, narrow)
    const holds = v < JUNIPER.v && u < 0 ? smooth(4.6, 1, Math.abs(u - JUNIPER.u)) : 0
    if (i <= low) d += holds * (y < JUNIPER.y ? 2.1 * smooth(JUNIPER.y - 7, JUNIPER.y, y) - Math.max(0, d) * 0.6 : -1.3 * smooth(JUNIPER.y + 9, JUNIPER.y + 3, y))
    if (!niche && shoulder < 0) y += dips(run, y) * smooth(1, 9, toNiche) * fits * (1 - holds) * (i <= low ? 1 : 1 - row.at)
    d = Math.max(d, mix(-1.1, -9, smooth(3, 26, y))) // the land lies close behind its foot
    if (narrow) d = mix(d, clamp(d * 0.35, mix(-0.25, -1.1, smooth(MOUTH + 4, MOUTH + 16, v)), 0.5) + smooth(4, 26, y) * smooth(140, 70, v) * 1.1, narrow)
    for (const [at, side, wide, tall, stand] of TOMBS) if ((out[1] > 0 ? 1 : -1) === side && u > 42 && shoulder < 0) { // and stands out round it
      d = mix(d, Math.max(d, 0.85), smooth(wide / 2 + 6, wide / 2 + 2.5, Math.abs(u - at)) * smooth(stand + tall + 12, stand + tall + 4, y))
    }
    for (const [at, side, wide, tall, stand] of TOMBS) { // the rock is cut back to hold a tomb, and hangs over it a little
      if (Math.abs(u - at) > wide || (out[1] > 0 ? 1 : -1) !== side || u < 42) continue
      const aside = smooth(wide / 2 + 1.6, wide / 2 + 0.2, Math.abs(u - at))
      d = mix(d, mix(-0.25, 0.9, smooth(stand + tall - 0.4, stand + tall + 1.6, y)), aside * smooth(stand + tall + 9, stand + tall + 2, y))
    }
    // at the edge of the niche the rock is dressed: true below, and broken away above the front
    const dressed = smooth(5, 0, toNiche) * smooth(LINTEL + 7, LINTEL - 3, y)
    if (!niche) d *= 1 - dressed
    else {
      const arch = smooth(NICHE, NICHE - 3, Math.abs(u))
      d = d * smooth(LINTEL + 1, LINTEL + 9, y) + (1 - smooth(LINTEL, LINTEL + 10, y)) * arch * 0.9
      if (i >= low) y += arch * (rough(u * 0.22, 4, 1, 3) * 5 - 0.6) * smooth(LINTEL + 12, LINTEL, y)
    }
    const back = shoulder >= 0 ? SHOULDER[shoulder][0] * (niche || toNiche < 4 ? 1.7 : Math.max(1, reach / 13)) : 0
    return [u + out[0] * (d - back), floor + y - (i === 0 ? 1.2 : 0), v + out[1] * (d - back)]
  }
  const made = Array.from({ length: rows }, (_, i) => columns.map((_, j) => point(i, j)))
  // where somebody arrives the walls are so near that they are drawn again, several times as finely
  const fine = !shadows ? 3 : garden === 'plain' ? 5 : corners ? 10 : 9
  const close = (j: number) => j > 0 && j < columns.length - 1 && columns[j].v > MOUTH - 5 && columns[j].v < MOUTH + 13 && Math.abs(columns[j].u - siq(columns[j].v).u) < 7
  const top = all.findIndex(({ at }) => at > 16)
  const clampTo = (value: number, most: number) => Math.min(most, Math.max(0, value))
  sheets.group = 'cliffs'
  const paint = (i: number, j: number, [u, y, v]: Point): Tone => {
    // what lies deeper than the rock round it gets less of the sky
    let round = 0
    const { out } = columns[j]
    for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1], [i - 2, j], [i + 2, j], [i, j - 2], [i, j + 2]]) {
      const [p, , q] = made[clampTo(a, rows - 1)][clampTo(b, columns.length - 1)]
      round += (p - u) * out[0] + (q - v) * out[1]
    }
    const open = i > low + high ? 1 : clamp(1 - round / 8 * 0.5, 0.42, 1.12) * (0.72 + 0.28 * smooth(0, 7, y - columns[j].floor))
    const band = noise(u * 0.02, y * 0.16 + rough(u * 0.05, 0, v * 0.05, 2) * 3, v * 0.02)
    let now = between(rock, cream, smooth(0.62, 0.9, band) * 0.5)
    now = between(now, streak, smooth(0.5, 0.15, band) * 0.42)
    now = between(now, varnish, smooth(0.56, 0.86, noise(columns[j].run * 0.16, y * 0.022, 11)) * 0.55 * smooth(8, 30, y))
    // the sunlit front throws its light back into the mouth of the gorge, and up the shaded side of the plaza
    const back = 1 + 0.5 * columns[j].narrow * smooth(MOUTH + 12, MOUTH - 1, v) * smooth(0.5, -0.6, columns[j].out[1]) + 0.3 * smooth(22, 44, v) * smooth(MOUTH + 4, MOUTH, v) * smooth(40, 4, y)
    return [now[0] * open * back, now[1] * open * (0.96 + open * 0.04) * (1 + (back - 1) * 0.86), now[2] * open * (1 + (back - 1) * 0.66)]
  }
  sheets.net('cliff', rows, columns.length, (i, j) => made[i][j], paint, {
    skip: (i, j) => (i < low && columns[j].niche && columns[j + 1].niche) || (i < top && close(j) && close(j + 1)),
  })
  for (let from = 1; from < columns.length; from++) {
    if (!close(from) || close(from - 1)) continue
    let to = from
    while (close(to + 1)) to++
    mouth(sheets, { made, columns, paint, from, to, top, fine })
  }
  // the straight sides of the niche, tooled by hand, from the edge of the rock back to the front
  const edges = [-1, 1].map((side) => columns.findIndex(({ u, v }) => Math.abs(u - side * NICHE) < 0.01 && Math.abs(v - FACE) < 0.1))
  const depth = Math.max(3, Math.round(7 / step))
  edges.forEach((j, n) => {
    const side = n ? 1 : -1
    sheets.net('tooled', low + 1, depth + 1, (i, k) => {
      const [u, y, v] = made[i][j]
      const t = n ? k / depth : 1 - k / depth // to the right as seen from the floor
      return [mix(side * NICHE, u, t) + side * (rough(y * 0.12, t * 2, n, 2) * 0.35) * t * (1 - t) * 4, y, mix(-4, v, t)]
    }, (i, k) => between(tone('#a96b58'), tone('#c0836d'), noise(i * 0.3, k * 0.5, n)))
  })
  // and the raw underside over its head
  const [from, to] = edges
  const deep = 6
  sheets.net('cliff', deep + 1, to - from + 1, (i, k) => {
    const [u, y, v] = made[low][from + k]
    const t = 1 - i / deep // from the back outwards, as it faces down
    return [u, y + (Math.abs(u) < NICHE - 0.1 ? t * 1.8 + rough(u * 0.25, t * 3, 9, 3) * 2.4 * Math.sin(t * Math.PI) : 0), mix(v, -4, t)]
  }, () => tone('#8a5648'))

  /** The places on its face where something could take root: shelves and cracks, each with how level it is. */
  return made.slice(2, low + high).flatMap((row, i) => row.flatMap(([u, y, v], j) => {
    const above = made[i + 3][j]
    const { out, floor, niche } = columns[j]
    const back = -((above[0] - u) * out[0] + (above[2] - v) * out[1])
    return niche || Math.hypot(u, v) > 90 || narrowAt(u, v) ? [] : [{ at: [u, y, v] as Point, out, up: y - floor, level: back / Math.max(0.1, above[1] - y) }]
  }))
}

interface Mouth { made: readonly (readonly Point[])[]; columns: readonly { out: Spot; run: number }[]; paint(i: number, j: number, at: Point): Tone; from: number; to: number; top: number; fine: number }
/** One side of the mouth of the gorge, drawn over the net of the cliff between two of its columns. It meets that net all along its edge. */
function mouth(sheets: Sheets, { made, columns, paint, from, to, top, fine }: Mouth) {
  const [rows, across] = [top * fine + 1, (to - from) * fine + 1]
  const blend = (a: readonly number[], b: readonly number[], t: number) => a.map((value, n) => mix(value, b[n], t))
  const spot = (i: number, j: number) => {
    const [r, c] = [Math.min(top - 1, Math.floor(i / fine)), Math.min(to - from - 1, Math.floor(j / fine))]
    return { r, c: from + c, s: i / fine - r, t: j / fine - c }
  }
  const over = (i: number, j: number, get: (i: number, j: number) => readonly number[]) => {
    const { r, c, s, t } = spot(i, j)
    return blend(blend(get(r, c), get(r, c + 1), t), blend(get(r + 1, c), get(r + 1, c + 1), t), s)
  }
  const now = Array.from({ length: rows }, (_, i) => Array.from({ length: across }, (_, j): Point => {
    const [u, y, v] = over(i, j, (a, b) => made[a][b])
    const [a, b, run] = over(i, j, (_, n) => [...columns[n].out, columns[n].run])
    const held = smooth(0, 3, j / fine) * smooth(0, 3, (across - 1 - j) / fine) * smooth(0, 4, (rows - 1 - i) / fine)
    const d = clamp(weathered(u, y, v, run), -1.2, 0.3) * held
    return [u + a * d, y, v + b * d]
  }))
  sheets.net('cliff', rows, across, (i, j) => now[i][j], (i, j, at) => {
    let round = 0
    const { c } = spot(i, j)
    for (const [a, b] of [[i - 2, j], [i + 2, j], [i, j - 2], [i, j + 2], [i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
      const [p, , q] = now[clamp(a, 0, rows - 1)][clamp(b, 0, across - 1)]
      round += (p - at[0]) * columns[c].out[0] + (q - at[2]) * columns[c].out[1]
    }
    // in the shade it is the sky that shows its shape: pale on top of each bed, and dark under it
    const [above, under] = [now[Math.min(rows - 1, i + 1)][j], now[Math.max(0, i - 1)][j]]
    const hangs = ((above[0] - under[0]) * columns[c].out[0] + (above[2] - under[2]) * columns[c].out[1]) / Math.max(0.05, above[1] - under[1])
    const open = clamp(1.04 - round / 8 * 3.4, 0.4, 1.3) * clamp(1 - hangs * 0.5, 0.45, 1.35)
    const tones = over(i, j, (a, b) => paint(a, b, made[a][b]))
    return [tones[0] * open, tones[1] * open, tones[2] * open]
  })
}

const narrowAt = (u: number, v: number) => v > MOUTH - 1 && Math.abs(u - siq(v).u) < siq(v).half + 2
export type Ledge = ReturnType<typeof cliffs>[number]
