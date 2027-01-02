import { Vector3 } from 'three'
import type { Half } from '../../world/places/built/aqualot/lines'
import type { Finish } from '../sculpt/finish'
import type { Sculptor } from '../sculpt/Sculptor'

// Skins for something that is the same on both sides, each drawn from half an outline, aft to fore. In metres, as everything aboard.

/** How far out from the outline, how high, and how brightly it shines there, if not as its finish does. */
export type Step = readonly [out: number, y: number, glow?: number]

/** How finely she is made: for somebody who looks closely, for them on the lowest level, and for everybody far off. */
export type Fine = 'high' | 'low' | 'far'

/** The way each point of half an outline faces, forward and outward. */
function facing(line: readonly Half[]): Half[] {
  return line.map(([x, w], i) => {
    // beyond a point on the middle line the outline goes on as its own mirror image
    const before = line[i - 1] ?? (w < 0.01 ? [line[1][0], -line[1][1]] : [x, w])
    const after = line[i + 1] ?? (w < 0.01 ? [line[i - 1][0], -line[i - 1][1]] : [x, w])
    const [dx, dw] = [after[0] - before[0], after[1] - before[1]]
    const long = Math.hypot(dx, dw) || 1
    return [-dw / long, dx / long]
  })
}

/** An outline moved out by so much, or in. */
export const moved = (line: readonly Half[], out: number): Half[] => {
  const faces = facing(line)
  return line.map(([x, w], i): Half => [x + faces[i][0] * out, Math.max(0, w + faces[i][1] * out)])
}

/** The part of an outline that lies between two stations. */
export function between(line: readonly Half[], from: number, to: number): Half[] {
  const found: Half[] = []
  line.forEach((here, i) => {
    const last = line[i - 1]
    if (last) for (const x of [from, to]) if (last[0] < x && here[0] > x) found.push([x, last[1] + (here[1] - last[1]) * (x - last[0]) / (here[0] - last[0])])
    if (here[0] >= from && here[0] <= to) found.push(here)
  })
  return found.sort((a, b) => a[0] - b[0])
}

/** The same line in steps of one length, such as the panes of a wall of glass. */
export function paced(line: readonly Half[], step: number): Half[] {
  const runs = line.map((_, i) => (i ? Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) : 0))
  const long = runs.reduce((sum, run) => sum + run, 0)
  const count = Math.max(2, Math.round(long / step))
  const found: Half[] = [line[0]]
  let [at, gone] = [1, 0]
  for (let i = 1; i < count; i++) {
    const wanted = long * i / count
    while (gone + runs[at] < wanted) gone += runs[at++]
    const t = (wanted - gone) / runs[at]
    found.push([line[at - 1][0] + (line[at][0] - line[at - 1][0]) * t, line[at - 1][1] + (line[at][1] - line[at - 1][1]) * t])
  }
  return [...found, line[line.length - 1]]
}

/** A wall or a rim round both sides, by a profile from its foot up. `soft` rounds the profile as well as the outline. */
export function shell(s: Sculptor, line: readonly Half[], profile: readonly Step[], finish: Finish, soft = false): void {
  const faces = facing(line)
  const bends = profile.slice(1).map(([out, y], i) => {
    const [dy, back] = [y - profile[i][1], profile[i][0] - out]
    const long = Math.hypot(dy, back) || 1
    return [dy / long, back / long] as const
  })
  const bend = (p: number, other: number) => {
    const [a, b] = [bends[p], (soft && bends[other]) || bends[p]]
    return [a[0] + b[0], a[1] + b[1]] as const
  }
  for (const side of [-1, 1]) for (let p = 0; p < bends.length; p++) {
    const rows = [[profile[p], bend(p, p - 1)], [profile[p + 1], bend(p, p + 1)]] as const
    const [low, high] = rows.map(([[out, y, glow], [flat, up]]) => line.map(([x, w], i) => s.vertex(
      new Vector3(x + faces[i][0] * out, y, side * Math.max(0, w + faces[i][1] * out)),
      new Vector3(faces[i][0] * flat, up, side * faces[i][1] * flat).normalize(), finish, glow)))
    for (let i = 0; i + 1 < line.length; i++) {
      if (side > 0) s.quad(low[i], low[i + 1], high[i + 1], high[i])
      else s.quad(high[i], high[i + 1], low[i + 1], low[i])
    }
  }
}

/** Fills an outline from side to side, or only between it and another that has as many points. */
export function cap(s: Sculptor, line: readonly Half[], y: number | ((x: number) => number), finish: Finish, { inner, down = false, glow }: { inner?: readonly Half[]; down?: boolean; glow?: number } = {}): void {
  const way = new Vector3(0, down ? -1 : 1, 0)
  const at = (x: number, z: number) => s.vertex(new Vector3(x, typeof y === 'number' ? y : y(x), z), way, finish, glow)
  for (const side of inner ? [-1, 1] : [1]) {
    const [one, other] = [line.map(([x, w]) => at(x, side * w)), (inner ?? line).map(([x, w]) => at(x, inner ? side * w : -w))]
    for (let i = 0; i + 1 < line.length; i++) {
      if (down === side > 0) s.quad(other[i], other[i + 1], one[i + 1], one[i])
      else s.quad(one[i], one[i + 1], other[i + 1], other[i])
    }
  }
}

/** One flat pane with a brightness for its foot and its head, by its corners: anticlockwise from outside, from the foot. */
export function pane(s: Sculptor, corners: readonly (readonly [x: number, y: number, z: number])[], finish: Finish, [low, high]: readonly [number, number] = [finish.glow, finish.glow]): void {
  const [a, b, c, d] = corners.map((each) => new Vector3(...each))
  const normal = c.clone().sub(a).cross(d.clone().sub(b)).normalize() // across its corners, as two of them may meet in a point
  s.quad(s.vertex(a, normal, finish, low), s.vertex(b, normal, finish, low), s.vertex(c, normal, finish, high), s.vertex(d, normal, finish, high))
}
