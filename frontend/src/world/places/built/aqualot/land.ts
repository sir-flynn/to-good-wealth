import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { bearing, bearingOf, fromRock, rockHalf } from './measures'

/** How far off the shore lies at a bearing, past the Rock: found on the land as it is, so that the same town fits the true one. */
export function shoreAt(at: Work['at'], degrees: number): number {
  for (let r = 380; r < 2600; r += 8) {
    const [u, v] = bearing(degrees, r)
    const [along, out] = fromRock(u, v)
    if (at(u, v) > 0.8 && Math.abs(out) > rockHalf(along) + 20) return r
  }
  return Infinity
}

const fract = (x: number) => x - Math.floor(x)
const dot = (i: number, j: number) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453)
/** Smooth noise, 0 to 1. */
export function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [a, b] = [smooth(0, 1, x - i), smooth(0, 1, y - j)]
  return (dot(i, j) * (1 - a) + dot(i + 1, j) * a) * (1 - b) + (dot(i, j + 1) * (1 - a) + dot(i + 1, j + 1) * a) * b
}

const [FROM, TO, NEAR, FAR] = [205, 428, 420, 6200]
/**
 * The slopes behind the town, laid over the land as it is, on a closer net than its own: spurs and gullies, with bare limestone on the spurs and
 * along the top. Gives back the height of what is drawn, so that whatever is built there stands on it and not on what lies under it.
 */
export function slopes({ to, at, whole }: Work): Work['at'] {
  const [round, deep] = whole ? [176, 72] : [116, 46]
  const spots = Array.from({ length: deep + 1 }, (_, j) => Array.from({ length: round + 1 }, (_, i) => {
    const [b, r] = [FROM + (TO - FROM) * i / round, NEAR * (FAR / NEAR) ** (j / deep)]
    const [u, v] = bearing(b, r)
    const y = at(u, v)
    // a spur runs down the hill, a little askew, with smaller ones on its sides
    const spur = 1 - (2 * noise(b * 0.3 + r / 900, r / 2600) - 1) ** 2
    const rib = 1 - Math.abs(2 * noise(b * 1.15 - r / 420, r / 700 + 5) - 1)
    const high = smooth(90, 420, y)
    const lift = (whole ? 1.5 : 5) + smooth(1100, 2600, r) * (whole ? 14 : 34) + high * (spur * (14 + y * 0.03) + rib * (7 + y * 0.022) + noise(b * 2.6, r / 130) * (6 + y * 0.018))
    return { u, v, y: y < 0.8 ? -6 : y + lift, land: y >= 0.8, bare: smooth(190, 760, y) * 0.5 + high * (spur * 0.42 + rib * 0.3 - 0.3), lived: smooth(252, 262, b) * smooth(412, 396, b) * smooth(1900, 1350, r) }
  }))
  const cross = (row: typeof spots[number], i: number, j: number) => {
    const [a, b, c, d] = [row[Math.max(0, i - 1)], row[Math.min(round, i + 1)], spots[Math.max(0, j - 1)][i], spots[Math.min(deep, j + 1)][i]]
    const [p, q] = [[b.u - a.u, b.y - a.y, b.v - a.v], [d.u - c.u, d.y - c.y, d.v - c.v]]
    const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    const long = Math.hypot(...n) * (n[1] < 0 ? -1 : 1)
    return n.map((each) => each / long)
  }
  const normal = spots.flatMap((row, j) => row.flatMap((_, i) => cross(row, i, j)))
  const index: number[] = []
  const four = (i: number, j: number) => [spots[j][i], spots[j][i + 1], spots[j + 1][i + 1], spots[j + 1][i]]
  for (let j = 0; j < deep; j++) for (let i = 0; i < round; i++) {
    if (!four(i, j).every(({ land }) => land)) continue
    const n = j * (round + 1) + i
    index.push(n, n + round + 2, n + round + 1, n, n + 1, n + round + 2)
  }
  if (index.length) to.add(shapeOf({ position: values(spots.flatMap((row) => row.flatMap(({ u, v, y }) => [u, y, v])), 3), normal: values(normal, 3), bare: values(spots.flatMap((row) => row.flatMap(({ bare, lived }) => [bare, lived])), 2) }, index), { name: 'slopes', frame: 'building', finish: 'hillside', receives: false })
  return (u, v) => {
    const [x, z] = [(bearingOf(u, v) - FROM) / (TO - FROM) * round, Math.log(Math.hypot(u, v) / NEAR) / Math.log(FAR / NEAR) * deep]
    const [i, j] = [Math.floor(x), Math.floor(z)]
    if (i < 0 || j < 0 || i >= round || j >= deep) return at(u, v)
    const [a, b, c, d] = four(i, j)
    if (![a, b, c, d].every(({ land }) => land)) return at(u, v)
    const [s, t] = [x - i, z - j]
    return s > t ? a.y + (b.y - a.y) * s + (c.y - b.y) * t : a.y + (d.y - a.y) * t + (c.y - d.y) * s
  }
}

/** How far off the shore lies, smoothed over a few degrees so that a street can follow it. */
export function coastOf(at: Work['at']): (degrees: number) => number {
  const found = Array.from({ length: 172 }, (_, i) => shoreAt(at, 250 + i))
  const even = found.map((_, i) => {
    const near = found.slice(Math.max(0, i - 3), i + 4).filter(Number.isFinite)
    return near.length ? near.reduce((sum, each) => sum + each, 0) / near.length : Infinity
  })
  return (b) => {
    const i = Math.min(even.length - 2, Math.max(0, Math.floor(b - 250)))
    return even[i] + (even[i + 1] - even[i]) * Math.min(1, Math.max(0, b - 250 - i))
  }
}

/** The quay and the sea wall along the shore as it is found, in pieces where it jumps behind a headland. */
export function shoreLine(at: Work['at'], from: number, to: number, step = 0.6): Spot[][] {
  const lines: Spot[][] = [[]]
  let last = Infinity
  for (let b = from; b <= to; b += step) {
    const r = shoreAt(at, b)
    if (!Number.isFinite(r) || Math.abs(r - last) > 55) lines.push([])
    if (Number.isFinite(r)) lines[lines.length - 1].push(bearing(b, r - 6))
    last = r
  }
  return lines.filter((line) => line.length > 2)
}
