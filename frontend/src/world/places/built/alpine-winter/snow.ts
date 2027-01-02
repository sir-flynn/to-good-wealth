import { type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { farSnow, snowAt } from './land'
import { LAMPS, offLane } from './lanes'
import { normalsOf } from './massif'
import { ABOVE_SEA, FIRE, GATE, PAD, sunk } from './measures'
import { smooth } from '../../kit/noise'
import { noise } from './noise'
import { courseOf } from './river'

/** How much wood stands at a spot of the far land: on slopes, and not above the last trees. */
export function woodAt(at: Work['at'], u: number, v: number, drawn = -9999): number {
  const r = Math.hypot(u, v)
  if (r < 330) return 0
  const y = at(u, v) + sunk(u, v)
  const reach = Math.max(25, r * 0.05)
  const slope = Math.hypot(at(u + reach, v) + sunk(u + reach, v) - y, at(u, v + reach) + sunk(u, v + reach) - y) / reach
  return Math.max(smooth(0.2, 0.36, slope), smooth(0.07, 0.13, slope) * smooth(900, 1500, r)) * (1 - smooth(2080, 2290, Math.max(y, drawn) + ABOVE_SEA + (noise(u / 260, v / 260) - 0.5) * 260)) * smooth(330, 430, r)
}

/** Lamplight on the snow: where each stands, how bright, and how far it reaches. */
const GLOWS: readonly (readonly [u: number, v: number, power: number, reach: number])[] = [
  [GATE.u, GATE.v - 2.4, 0.85, 7], [GATE.u - 1.5, GATE.v - 7, 0.3, 7], [FIRE[0], FIRE[1], 1.3, 6.5], [15, -15, 0.16, 7], [-17, -15, 0.16, 7], [19, 6, 0.3, 7], [-3, 15, 0.25, 9], [-21, 6, 0.16, 6],
  ...Array.from({ length: 16 }, (_, i) => [PAD[0] + Math.sin(i / 8 * Math.PI) * 10.6, PAD[1] + Math.cos(i / 8 * Math.PI) * 10.6, 0.5, 1.5] as const),
]
const warm = (u: number, v: number) => GLOWS.reduce((sum, [a, b, power, reach]) => sum + power * Math.exp(-((u - a) ** 2 + (v - b) ** 2) / reach ** 2), 0)

/** Lines that lie `step` apart where there is something to see, and wider and wider beyond. */
function lines(from: number, to: number, step: number, [least, most]: readonly [number, number], grows = 1.13) {
  const near = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)
  const on = (start: number, way: number, end: number) => {
    const all: number[] = []
    for (let [at, by] = [start, step]; at !== end;) all.push(at = Math.abs(end - at) < by * 1.6 ? end : at + way * (by *= grows))
    return all
  }
  return [...on(from, -1, least).reverse(), ...near, ...on(to, 1, most)]
}

const EDGE = 330
/** The valley with the village and its river, which lies as far as this to each side. */
const DALE = { west: -1060, east: -EDGE + 34, north: -1180, south: 1130 }
export interface Sheet { us: number[]; vs: number[]; ys: number[] }
/** The nets of the snow: near the castle, and in the valley. */
export function sheetsOf({ at, detail }: Work): [near: Sheet, dale: Sheet] {
  const step = detail.mouldings ? 1.25 : detail.shadows ? 1.9 : 2.9
  const [us, vs] = [lines(-46, 42, step, [-EDGE, EDGE]), lines(-104, 26, step, [-EDGE, EDGE])]
  const wide = detail.mouldings ? 13 : detail.shadows ? 23 : 32
  const [ud, vd] = [lines(-760, -430, wide, [DALE.west, DALE.east], 1.08), lines(-400, 560, wide, [DALE.north, DALE.south], 1.06)]
  return [{ us, vs, ys: vs.flatMap((v) => us.map((u) => snowAt(at, u, v))) }, { us: ud, vs: vd, ys: vd.flatMap((v) => ud.map((u) => farSnow(at, u, v) + 1.1 * noise(u / 37, v / 37))) }]
}
const lineAt = (all: readonly number[], at: number) => {
  let [low, high] = [0, all.length - 2]
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (all[middle] <= at) low = middle
    else high = middle - 1
  }
  return low
}
const within = ({ us, vs }: Sheet, u: number, v: number) => u > us[0] && u < us[us.length - 1] && v > vs[0] && v < vs[vs.length - 1]
/** The height of the snow just as it is drawn, so that nothing floats over it or sinks in. */
export const topOf = (sheets: readonly Sheet[], at: Work['at']) => (u: number, v: number): number => {
  const sheet = sheets.find((each) => within(each, u, v))
  if (!sheet) return farSnow(at, u, v)
  const { us, vs, ys } = sheet
  const [i, j] = [lineAt(us, u), lineAt(vs, v)]
  const [a, b] = [(u - us[i]) / (us[i + 1] - us[i]), (v - vs[j]) / (vs[j + 1] - vs[j])]
  const y = (p: number, q: number) => ys[(j + q) * us.length + i + p]
  return a + b <= 1 ? y(0, 0) + a * (y(1, 0) - y(0, 0)) + b * (y(0, 1) - y(0, 0)) : y(1, 1) + (1 - a) * (y(0, 1) - y(1, 1)) + (1 - b) * (y(1, 0) - y(1, 1))
}

type Lie = readonly [wood: number, lamps: number, dark: number]
function net({ us, vs, ys }: Sheet, lies: (u: number, v: number, y: number) => Lie) {
  const [position, normal, lie, index]: number[][] = [[], [], [], []]
  const w = us.length
  vs.forEach((v, j) => us.forEach((u, i) => {
    const rim = !i || !j || i === w - 1 || j === vs.length - 1
    position.push(u, ys[j * w + i] - (rim ? 6 : 0), v)
    lie.push(...lies(u, v, ys[j * w + i]))
    if (i < w - 1 && j < vs.length - 1) {
      const a = j * w + i
      index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1)
    }
  }))
  normalsOf(position, index, normal)
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), lie: values(lie, 3) }, index)
}

/** The land beyond, in rings that widen: finer where one looks out over the valley. It is cut like a cake, so that what lies behind the camera is not drawn. */
function far({ at }: Work, rings: number, fine: number, wide: number): Shape[] {
  const turns: number[] = []
  for (let b = 0; b < 360;) {
    turns.push(b)
    b += b >= 176 && b < 350 ? fine : Math.min(4, fine * 3.4)
  }
  const [position, normal, lie, covered]: [number[], number[], number[], boolean[]] = [[], [], [], []]
  const w = turns.length
  const own = ([u, v]: readonly [number, number], margin: number) => Math.max(Math.abs(u), Math.abs(v)) < EDGE - margin || (u > DALE.west + margin && u < DALE.east + 10 && v > DALE.north + margin && v < DALE.south - margin)
  for (let j = 0; j <= rings; j++) {
    const r = 300 * (16_000 / 300) ** ((j / rings) ** 0.9)
    for (const b of turns) {
      const a = (b - 20) * Math.PI / 180
      const spot = [Math.sin(a) * r, -Math.cos(a) * r] as const
      covered.push(own(spot, 24))
      const y = farSnow(at, ...spot)
      position.push(spot[0], y - (own(spot, 0) ? 1.4 : 0), spot[1])
      lie.push(woodAt(at, ...spot, y) * smooth(7400, 6300, r), 0, 0)
    }
  }
  const all: number[] = []
  const slices = Array.from({ length: wide }, (): number[] => [])
  for (let j = 0; j < rings; j++) for (let i = 0; i < w; i++) {
    const [a, b] = [j * w + i, j * w + (i + 1) % w]
    if (covered[a] && covered[b] && covered[a + w] && covered[b + w]) continue
    const two = [a, b, a + w, b, b + w, a + w]
    all.push(...two)
    slices[Math.floor(turns[i] / 360 * wide)].push(...two)
  }
  normalsOf(position, all, normal)
  return slices.map((index) => { // each with the corners that it needs and no others
    const [places, kept] = [new Map<number, number>(), [] as number[]]
    const mine = index.map((n) => {
      if (!places.has(n)) places.set(n, kept.push(n) - 1)
      return places.get(n)!
    })
    const take = (from: readonly number[]) => values(kept.flatMap((n) => [from[n * 3], from[n * 3 + 1], from[n * 3 + 2]]), 3)
    return shapeOf({ position: take(position), normal: take(normal), lie: take(lie) }, mine)
  }).filter(({ index }) => index!.length)
}

/** Everything that is white, from the gate to the farthest summit. */
export function snow(work: Work, [close, dale]: readonly [Sheet, Sheet], dark: (u: number, v: number) => number) {
  const { to, at, detail } = work
  const fine = detail.mouldings
  to.add(net(close, (u, v) => [0, warm(u, v), dark(u, v)]), { name: 'snow near', frame: 'building', finish: 'winter', receives: true })
  const reach = LAMPS.filter(([u, v]) => within(dale, u, v))
  to.add(net(dale, (u, v) => {
    const off = offLane(u, v)
    const [far_] = courseOf(at).near(u, v)
    const lamps = off > 60 ? 0 : reach.reduce((sum, [a, b]) => sum + Math.exp(-((u - a) ** 2 + (v - b) ** 2) / 260), 0)
    return [Math.max(woodAt(at, u, v), smooth(3, 14, courseOf(at).fold(u, v)) * 0.34) * smooth(18, 60, off) * smooth(12, 30, far_), Math.min(0.9, lamps * 0.62), 0.16 * smooth(34, 8, off)]
  }), { name: 'snow dale', frame: 'building', finish: 'winter' })
  for (const slice of far(work, fine ? 66 : detail.shadows ? 40 : 34, fine ? 0.9 : detail.shadows ? 1.7 : 2.3, 6)) to.add(slice, { name: 'snow far', frame: 'building', finish: 'winter' })
}
