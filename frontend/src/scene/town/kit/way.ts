import type { Bag } from './bag'
import type { Ink } from './inks'
import type { Spot } from './sums'

/** A line that can be measured along. */
export function along(line: readonly Spot[]) {
  const at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const long = at[at.length - 1]
  return {
    long,
    /** The place `s` metres along, moved `off` metres to the left of the way it runs, and `turn`, with which something faces along it. */
    point(s: number, off = 0) {
      let i = 1
      while (i < at.length - 1 && at[i] < s) i++
      const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1)
      const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
      const l = Math.hypot(bx - ax, bz - az) || 1
      const [tx, tz] = [(bx - ax) / l, (bz - az) / l]
      return { x: ax + (bx - ax) * t + tz * off, z: az + (bz - az) * t - tx * off, turn: Math.atan2(tx, tz) }
    },
  }
}

/** A flat ribbon along a line, from `a` to `b` metres to its left, lying on whatever `high` says. */
export function ribbon(bag: Bag, line: readonly Spot[], a: number, b: number, high: (x: number, z: number) => number, by: Ink, step = 2) {
  const way = along(line)
  const n = Math.max(1, Math.ceil(way.long / (bag.least > 0.6 ? step * 2.5 : step)))
  for (let i = 0; i < n; i++) {
    const [s, t] = [(way.long * i) / n, (way.long * (i + 1)) / n]
    const [p, q, u, v] = [way.point(s, b), way.point(s, a), way.point(t, a), way.point(t, b)]
    bag.quad([p.x, high(p.x, p.z), p.z], [q.x, high(q.x, q.z), q.z], [u.x, high(u.x, u.z), u.z], [v.x, high(v.x, v.z), v.z], by)
  }
}
/** A wall along a line, from one height to another above whatever `high` says. */
export function curtain(bag: Bag, line: readonly Spot[], off: number, y0: number, y1: number, high: (x: number, z: number) => number, by: Ink, step = 2) {
  const way = along(line)
  const n = Math.max(1, Math.ceil(way.long / (bag.least > 0.6 ? step * 2.5 : step)))
  for (let i = 0; i < n; i++) {
    const [s, t] = [(way.long * i) / n, (way.long * (i + 1)) / n]
    const [p, q] = [way.point(s, off), way.point(t, off)]
    const [a, b] = [high(p.x, p.z), high(q.x, q.z)]
    bag.quad([p.x, a + y0, p.z], [q.x, b + y0, q.z], [q.x, b + y1, q.z], [p.x, a + y1, p.z], by, [[s, y0], [t, y0], [t, y1], [s, y1]])
  }
}
