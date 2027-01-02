import { Color } from 'three'
import { chance } from '../../kit/random'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { blade, sown, type Spot3 } from './leaf'
import { ARRIVAL, BARN, CHURCH, EAST_ROAD, laneAt, northRoadAt, PADDOCK } from './measures'
import { BENCH, onBank, tuft } from './pond'
import { grove, type Sort } from './trees'
import { byPond, card, type Meadow, MEADOWS, mownAt, SWARD } from './trodden'

interface Tree { u: number; v: number; high: number; wide?: number; kind?: Sort; ring?: 3 | 2 | 1 }

/** Trees along the edges of the farm, in its park and about the church, and the nettles, docks and long grass that nobody has cut. */
export function planting(work: Work) {
  const { plant, whole, detail } = work
  const random = chance(88)
  /** Lighter than usual, as half of them are seen against the sun. */
  const bright = () => { const light = 0.96 + random() * 0.28; return new Color(light * (0.92 + random() * 0.16), light, light * (0.86 + random() * 0.2)) }
  const trees: Tree[] = [
    // those nearest to whoever arrives: an ash beyond the pond, and two in the south that close the picture. None keeps the last sun off the barn
    { u: -30, v: -42, high: 13, ring: 3, kind: 'ash' }, { u: -19, v: 31, high: 9.5, ring: 3 }, { u: -27, v: 29, high: 6, kind: 'cherry' },
    // the old mulberry in the yard, low and wide, and cherries that a class has planted
    { u: -7.5, v: 29.5, high: 4.6, wide: 2.6, kind: 'cherry' }, { u: 42, v: 32, high: 4.6, kind: 'cherry' }, { u: 27, v: 24, high: 4.4, kind: 'cherry' }, { u: 33, v: -28.5, high: 4.2, kind: 'cherry' }, { u: -41.5, v: 10, high: 4.8, kind: 'cherry' },
    { u: 51, v: -33, high: 11, kind: 'ash' }, { u: 54, v: -3, high: 7, kind: 'cherry' }, { u: 46, v: 40, high: 9, kind: 'ash' }, { u: 52, v: 50, high: 12 }, { u: 38, v: 53, high: 11, kind: 'ash' }, { u: 20, v: 58, high: 11 }, { u: 2, v: 60, high: 10, ring: 1, kind: 'ash' }, { u: -12, v: 63, high: 12, ring: 1 }, { u: -44, v: 46, high: 13, ring: 1 }, { u: -45, v: 30, high: 12, ring: 1, kind: 'ash' }, { u: -49, v: 12, high: 14, ring: 1 }, { u: -51, v: -2, high: 11, ring: 1, kind: 'ash' },
  ]
  for (let u = -52; u < 50; u += 11) trees.push({ u: u + random() * 3, v: northRoadAt(u) + 11.5 + random() * 2, high: 7 + random() * 6, ring: whole ? 2 : 1, kind: (['plane', 'ash', 'plane', 'cherry'] as const)[Math.round((u + 52) / 11) % 4] })
  // limes and planes of the park
  for (let i = 0; i < 17; i++) if (detail.shadows || i % 3 < 2) trees.push({ u: -72 - (i % 3) * 24 - random() * 9, v: -72 + Math.floor(i / 3) * 27 + random() * 12, high: 15 + random() * 5, ring: 1 })
  // the sun comes over the park in the evening, so a broad gap is left in them
  const gap = ({ u, v, high }: Tree) => { const aside = u * 0.469 - v * 0.883; return u < -60 && aside > -24 && aside < 19 && high > 4 }
  // planes about the church, and nothing before its tower or before the docks
  const [cu, cv] = CHURCH.tower
  for (const [du, dv, high] of [[-22, -28, 15], [-4, -24, 18], [14, -22, 17], [33, -21, 18], [-37, -23, 12], [50, -12, 18], [60, 14, 19], [46, 34, 17], [24, 33, 13], [-38, 17, 7]]) trees.push({ u: cu + du, v: cv + dv, high, ring: 1, kind: high < 14 ? 'ash' : 'plane' })
  const groups = new Map<string, Tree[]>()
  for (const tree of trees.filter((each) => !gap(each))) {
    const key = `${tree.kind ?? 'plane'} ${tree.ring ?? (tree.kind === 'cherry' && !detail.shadows ? 1 : 2)}`
    groups.set(key, [...(groups.get(key) ?? []), tree])
  }
  for (const [key, list] of groups) {
    const [kind, ring] = key.split(' ') as [Sort, string]
    grove(work, kind, Number(ring) as 3 | 2 | 1, list.map((tree) => ({ ...tree, high: kind === 'cherry' ? Math.min(tree.high, 7) : tree.high, tint: bright(), turn: random() * 6.283 })))
  }
  // elder and bramble in the corners
  const shrubs: [number, number, number][] = [[-24.5, -34, 1.5], [-27, -47, 2.6], [-17, -45, 2.2], [33.5, -24.5, 2.2], [46, -3, 2], [-34, 24, 2.2], [-37, 33, 2.6], [36, 23, 1.8], [57, 30, 2.2], [-47.5, -32, 2.6], [14.8, -20, 1.6], [24.6, -23.5, 2]]
  plant('bush', shrubs.map(([u, v, high]) => ({ at: [u, v] as const, high })), detail.shadows ? 2 : 1)
  const hedge: [number, number, number][] = []
  for (let v = -44; v < 62; v += whole ? 1.9 : detail.shadows ? 2.9 : 6) hedge.push([EAST_ROAD - 8.5 + random(), v, 1.3 + random() * 0.6])
  plant('bush', hedge.filter(([, v]) => Math.abs(v - 11) > 3).map(([u, v, high]) => ({ at: [u, v] as const, high, wide: 1.4 })), 1)

  const [nettles, docks, grass]: Spot3[][] = [[], [], []]
  const share = whole ? 0.72 : detail.shadows ? 0.66 : 0.16
  const size = whole ? 1.1 : detail.shadows ? 1.25 : 1.5
  /** Along a line, thicker here and there. */
  const along = (list: Spot3[], [u0, v0]: readonly [number, number], [u1, v1]: readonly [number, number], n: number, off: number, big = 1) => {
    for (let i = 0; i < n * share; i++) {
      const t = (Math.floor(random() * 9) + random() ** 2) / 9
      const spot = [u0 + (u1 - u0) * t + (random() - 0.5) * off * 2, v0 + (v1 - v0) * t + (random() - 0.5) * off * 2] as const
      list.push({ at: spot, size: (0.7 + random() * 0.6) * size * big })
    }
  }
  const side = (v: number, off = 3.1) => [laneAt(v) + off, v] as const
  along(grass, side(-26), side(8), 150, 0.35)
  along(grass, side(14), side(21), 60, 0.35)
  along(grass, side(-50, -3), side(40, -3), 230, 0.7)
  along(nettles, side(-26, 3.4), side(-9, 3.4), 46, 0.4)
  along(nettles, side(14.5, 3.5), side(21, 3.5), 24, 0.4)
  along(docks, side(14, 3.6), side(21, 3.6), 8, 0.4)
  for (const [a, b, n] of [[[PADDOCK.west, PADDOCK.south], [PADDOCK.east, PADDOCK.south], 80], [[PADDOCK.east, PADDOCK.north], [PADDOCK.east, PADDOCK.south], 70], [[PADDOCK.west, PADDOCK.north], [PADDOCK.west, PADDOCK.south], 36], [[BARN.west + 1, BARN.north - 0.5], [BARN.east, BARN.north - 0.5], 50], [[BARN.west + 1, BARN.south + 0.5], [BARN.east, BARN.south + 0.5], 40], [[-15, -26], [34, -26], 110], [[-8, 24.5], [34, 24.5], 90], [[28, 1], [52, 1], 60]] as const) along(grass, a, b, n, 0.25)
  along(nettles, [BARN.east + 0.9, BARN.north], [BARN.east + 0.9, BARN.south], 24, 0.4)
  along(nettles, [-7, 21.7], [8, 21.7], 16, 0.3, 0.7)
  meadow(work, grass, random)
  // and a few tufts of broad blades by the rail where the children stand
  sown(work, 'grass', (c) => tuft(c, whole), grass.filter(({ at: [u, v] }) => Math.abs(u - PADDOCK.west) < 0.5 && v > -3 && v < 12).map((each) => ({ ...each, size: 0.62 })), random)
  sown(work, 'nettles', (c) => {
    for (let s = 0; s < (whole ? 3 : 2); s++) for (let i = 0; i < (whole ? 8 : 5); i++) blade(c, { at: [Math.sin(s * 2.1) * 0.16, 0.12 + i * (whole ? 0.092 : 0.15), Math.cos(s * 2.1) * 0.16], turn: i * 1.571 + s, rise: 0.25, hangs: 0.8, long: 0.17 - i * 0.008, wide: whole ? 0.1 : 0.17, dark: '#33512c', light: '#62873f' })
  }, detail.shadows ? nettles : nettles.slice(0, 12), random)
  sown(work, 'docks', (c) => {
    for (let i = 0; i < 7; i++) blade(c, { at: [0, 0, 0], turn: i * 2.4, rise: 0.75, hangs: 0.7, long: 0.42, wide: 0.15, dark: '#4a6a32', light: '#7f9c4c', steps: 3, widest: 0.5 })
    c.tube('plain', [[0, 0, 0, 0.008], [0.02, 0.35, 0, 0.022], [0.04, 0.62, 0.01, 0.008]], '#85603c', 4, 3, [0, 0, 1])
  }, docks, random)
}

/** Uncut grass: in the meadow between the pond and the lane, thinner in the pasture, and along every fence. Each sort of flower keeps to its own patches. */
function meadow({ to, at, whole, detail }: Work, edges: readonly Spot3[], random: () => number) {
  const stands = new Map<Meadow, Stand[]>(MEADOWS.map((kind) => [kind, []]))
  const low = !detail.shadows
  const patch = (u: number, v: number, k: number) => Math.sin(u * 0.31 + k * 2.1) * Math.cos(v * 0.27 - k * 1.3) + Math.sin(u * 0.13 - v * 0.19 + k)
  const put = (u: number, v: number, size: number, tall = 1) => {
    if (v < northRoadAt(u) + 8 || mownAt(u, v) < 0.95 || byPond(u, v, 0.55) || Math.hypot(u - BENCH[0], v - BENCH[1]) < 1) return
    const kind = ([['buttercups', 1], ['clover', 2], ['daisies', 3]] as const).find(([, k]) => patch(u, v, k) + random() * 0.8 > 1.05)?.[0] ?? 'grass'
    const light = (low ? 1.2 : 0.84) + random() * 0.3
    stands.get(kind)!.push({ at: [u, at(u, v) - 0.02 + onBank(u, v), v], turn: random() * 6.283, size: [size, size * tall * (0.8 + random() * 0.45), size], colour: new Color(light * (0.94 + random() * 0.18), light, light * (0.85 + random() * 0.2)) })
  }
  const big = whole ? 1 : low ? 2.4 : 1.4
  const over = ([u0, v0, u1, v1]: readonly [number, number, number, number], every: number, size: number, tall: (u: number, v: number) => number) => {
    for (let v = v0; v < v1; v += every) for (let u = u0; u < u1; u += every) {
      const [a, b] = [u + (random() - 0.5) * every, v + (random() - 0.5) * every]
      if (a < laneAt(b) - 2.7 || u0 > -20) put(a, b, size * (0.85 + random() * 0.4), tall(a, b))
    }
  }
  // higher here and lower there, as the wind and the dogs have left it, and short beside the path
  over([-50, -26, -22, 23], (whole ? 0.74 : 0.64) * big, whole ? 1.08 : big ** 0.6, (u, v) => Math.max(0.62, 0.92 + 0.3 * patch(u * 1.7, v * 1.7, 5)) * (mownAt(u, v) < 1.7 ? 0.6 : 1))
  if (whole) over([-13, -51, 42, -27], 1.9, 0.85, () => 0.5)
  for (const { at: [u, v], size = 1 } of edges) if (Math.abs(u - PADDOCK.west) > 0.5 && (!low || random() < 0.45)) put(u, v, 0.5 * size, 0.95)
  // the nearest first, as what it hides is then not worked out
  const far = ({ at: [u, , v] }: Stand) => Math.hypot(u - ARRIVAL.from[0], v - ARRIVAL.from[2])
  for (const all of stands.values()) all.sort((a, b) => far(a) - far(b))
  for (const [kind, all] of stands) if (all.length) to.crowd(to.shape(`meadow ${kind}`, () => card(kind)), all, { name: `own meadow ${kind}`, frame: 'building', finish: SWARD, receives: true })
}
