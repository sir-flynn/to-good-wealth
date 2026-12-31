// Finding room: whether a plot stands clear of water, streets and its neighbours, and the nearest place where it does.
import { dice } from '../../../src/scene/town/kit/dice'
import { fromLine, inside, type Spot } from '../../../src/scene/town/kit/sums'
import type { Boat } from '../../../src/scene/town/plans/plan'
import { measured, type Field } from './land'
import { corners, type Plot } from './rows'
import type { Sketch } from './sketch'

export const HULLS = { row: [4.2, 1.5], fishing: [9, 3.1], sail: [7.6, 2.3], barge: [13, 2.3], ferry: [14, 4.4] }

/** How far a point is from a shape: nothing inside it. */
export const away = (edge: readonly Spot[], x: number, z: number) => (inside(edge, x, z) ? 0 : fromLine([...edge, edge[0]], x, z))

/** Whether two four-sided plots stand clear of each other. */
export function apart(a: readonly Spot[], b: readonly Spot[]) {
  for (const shape of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const [[ax, az], [bx, bz]] = [shape[i], shape[(i + 1) % 4]]
      const [nx, nz] = [bz - az, ax - bx]
      const reach = (other: readonly Spot[]) => other.map(([x, z]) => x * nx + z * nz)
      const [p, q] = [reach(a), reach(b)]
      if (Math.max(...p) <= Math.min(...q) + 1e-6 || Math.max(...q) <= Math.min(...p) + 1e-6) return true
    }
  }
  return false
}

/** The streets and lines of a sketch as points a metre and a half apart, each with half its width. */
function lanes(sketch: Sketch) {
  const works = Object.values(sketch.works).flatMap((work) => ('line' in work ? [work] : []))
  return [...sketch.streets, ...works].flatMap(({ line, wide }) => {
    const way = measured(line)
    return Array.from({ length: Math.ceil(way.long / 1.5) + 1 }, (_, i) => {
      const p = way.point(Math.min(way.long, i * 1.5))
      return [p.x, p.z, wide / 2] as const
    })
  })
}

export function surveyor(sketch: Sketch) {
  const taken: Spot[][] = []
  const points = lanes(sketch)
  const { field } = sketch
  const grounds = [...(sketch.squares ?? []).map(({ edge }) => edge), ...(sketch.lawns ?? []), ...(sketch.open ?? [])]
  /** `keepOff` is for plots that may not stand on a square or a lawn either. */
  const free = (plot: Plot, keepOff: boolean, dry = 1.6) => {
    const edge = corners(plot)
    if (edge.some(([x, z]) => field(x, z) < dry)) return false
    if (points.some(([x, z, half]) => Math.hypot(x - plot.x, z - plot.z) < 26 && away(edge, x, z) < half - 0.25)) return false
    const roomy = corners(plot, 0.35)
    if (taken.some((other) => !apart(roomy, other))) return false
    if (!keepOff) return true
    const [c, s] = [Math.cos(plot.turn), Math.sin(plot.turn)]
    const middle: Spot = [plot.x - (s * plot.deep) / 2, plot.z - (c * plot.deep) / 2]
    return grounds.every((each) => away(each, ...middle) > plot.deep / 2)
  }
  return {
    take: (plot: Plot) => { taken.push(corners(plot)) },
    free,
    /** The plot, moved as little as will do; nothing when there is no room anywhere. */
    nearest(plot: Plot, keepOff: boolean): Plot | null {
      for (let far = 0; far <= 48; far += far < 12 ? 0.5 : 1.5) {
        const round = far ? 12 + Math.floor(far) * 2 : 1
        for (let i = 0; i < round; i++) {
          const a = (i / round) * Math.PI * 2
          const moved = { ...plot, x: plot.x + Math.sin(a) * far, z: plot.z + Math.cos(a) * far }
          if (free(moved, keepOff, 1)) return moved
        }
      }
      return null
    },
    /** Small houses wherever a street still has room beside it, and then a few that stand back from one. */
    fill(most: number, seed: number): Plot[] {
      const r = dice(seed)
      const found: Plot[] = []
      const add = (plot: Plot) => {
        if (!free(plot, true)) return false
        taken.push(corners(plot))
        found.push(plot)
        return true
      }
      for (const [wide, deep] of [[14, 8], [9.6, 7.6], [7.2, 6.8]]) {
        for (const { line, wide: street, kind } of sketch.streets) {
          if (kind !== 'street') continue
          const way = measured(line)
          for (const side of [1, -1]) {
            for (let s = -2; s < way.long + 3 && found.length < most; s += 1) {
              const p = way.point(s)
              const [nx, nz] = [-p.tz * side, p.tx * side]
              if (nz < 0.1) continue // nobody turns their back on the board
              add({ x: p.x - nx * (street / 2 + 0.6), z: p.z - nz * (street / 2 + 0.6), turn: Math.atan2(nx, nz), wide, deep, bow: 0 })
            }
          }
        }
      }
      for (let tries = 0; tries < 700 && found.length < most; tries++) {
        const [x, z] = [r.between(-54, 54), r.between(-32, 30)]
        const [wide, deep] = r.pick([[10, 7.6], [8, 7]])
        if (points.some(([a, b, half]) => Math.hypot(a - x, b - z) < half + 9)) add({ x, z, turn: r.between(-0.25, 0.25) - x * 0.006, wide, deep, bow: 0 })
      }
      return found
    },
  }
}

/** A boat where it floats, moved as little as will do, clear of the others. */
export function mooring(boat: Boat, field: Field, others: readonly Boat[], piers: readonly { a: Spot; b: Spot }[]): Boat | null {
  const [long, wide] = HULLS[boat.kind]
  const [c, s] = [Math.cos(boat.turn), Math.sin(boat.turn)]
  const hull = ([x, z]: Spot) => [-0.5, -0.2, 0.15, 0.45].flatMap((v) => [-0.5, 0.5].map((u): Spot => {
    const [a, b] = [u * (wide + 0.7) * (Math.abs(v) > 0.4 ? 0.6 : 1), v * (long + 0.6)]
    return [x + a * c + b * s, z + b * c - a * s]
  }))
  const kept = others.map((each) => ({ at: each.at, reach: (HULLS[each.kind][0] + long) / 2, turn: each.turn, wide: HULLS[each.kind][1] }))
  for (let far = 0; far <= 16; far += 0.5) {
    const round = far ? 14 : 1
    for (let i = 0; i < round; i++) {
      const a = (i / round) * Math.PI * 2
      const at: Spot = [boat.at[0] + Math.sin(a) * far, boat.at[1] + Math.cos(a) * far]
      const points = hull(at)
      if (points.some(([x, z]) => field(x, z) > -0.35 || Math.abs(x) > 60 || z > 48) || piers.some(({ a: from, b }) => points.some((p) => fromLine([from, b], ...p) < 1.7))) continue
      if (kept.some((each) => {
        const d = Math.hypot(at[0] - each.at[0], at[1] - each.at[1])
        if (d > each.reach + 0.5) return false
        const along = Math.abs((at[0] - each.at[0]) * Math.cos(each.turn) - (at[1] - each.at[1]) * Math.sin(each.turn))
        return Math.abs(Math.sin(boat.turn - each.turn)) > 0.3 || along < (wide + each.wide) / 2 + 0.7
      })) continue
      return { ...boat, at }
    }
  }
  return null
}
