import { smooth } from '../../kit/noise'
import { shapeOf, values } from '../../kit/shape'
import { noise } from './Clay'
import { byCreek, creekAt, offPath, offWalk } from './ground'
import type { Grove } from './grove'
import { CREEK, OURS, spot } from './measures'

/** Closer together about the middle, and wider apart the further off. */
function lines(step: number, within = step): number[] {
  const half = [0]
  for (let at = 0, wide = step; at < OURS; wide *= at > 27 ? 1.16 : 1) half.push(at = Math.min(OURS, at + (at < 7 ? within : wide)))
  return [...half.slice(1).reverse().map((each) => -each), ...half]
}

/** The floor, drawn closely where somebody walks. */
export function floor({ floor: height, water, share, work: { to } }: Grove) {
  const east = lines(share.grid)
  // the path runs from west to east, and needs more points across it than along it
  const south = lines(share.grid, Math.min(0.65, share.grid))
  const [position, normal, coat, color, index] = [[], [], [], [], []] as number[][]
  const n = east.length
  south.forEach((v, j) => east.forEach((u, i) => {
    const y = height(u, v)
    const e = 0.3
    const [dx, dz] = [(height(u + e, v) - height(u - e, v)) / (2 * e), (height(u, v + e) - height(u, v - e)) / (2 * e)]
    const long = Math.hypot(dx, 1, dz)
    position.push(u, y, v)
    normal.push(-dx / long, 1 / long, -dz / long)
    const aside = Math.abs(byCreek(u, v)[1])
    coat.push(smooth(1.5, 0.3, offPath(u, v)), Math.max(smooth(CREEK.wide / 2 + 0.45, CREEK.wide / 2 - 0.1, aside), 0.4 * smooth(2.4, 0.6, offWalk(u, v))))
    color.push(1, 1, 1)
    if (i < n - 1 && j < south.length - 1 && [u, east[i + 1]].every((x) => [v, south[j + 1]].every((z) => Math.hypot(x, z) < OURS + 2))) {
      const a = j * n + i
      index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
    }
  }))
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), coat: values(coat, 2), metres: values(position.flatMap((each, i) => (i % 3 === 1 ? [] : [each])), 2) }, index), { name: 'forest floor', frame: 'building', finish: 'floor', receives: true })

  // the crowns as somebody sees them who comes flying: one dark carpet. It is gone before the camera is among the trees
  const [P2, C2, I2] = [[], [], []] as number[][]
  const [rings, round] = share.fine ? [22, 72] : [11, 36]
  for (let r = 0; r <= rings; r++) for (let a = 0; a <= round; a++) {
    const [u, v] = spot((OURS + 16) * r / rings, (a % round + (r % 2) / 2) / round * 360)
    P2.push(u, height(u, v) - 2 + (17 + 15 * noise(u * 0.13, v * 0.13) + 9 * noise(u * 0.4, v * 0.4 + 5)) * smooth(OURS + 16, OURS - 14, Math.hypot(u, v) + 18 * noise(u * 0.09, v * 0.09)), v)
    const light = 0.5 + 0.5 * noise(u * 0.4, v * 0.4 + 5)
    C2.push(light, light, light)
    if (r && a) { const b = (r - 1) * (round + 1) + a - 1; I2.push(b, b + 1, b + round + 2, b, b + round + 2, b + round + 1) }
  }
  const points = P2.length / 3
  to.add(shapeOf({ position: values(P2, 3), normal: values(Array.from({ length: points }, () => [0, 1, 0]).flat(), 3), color: values(C2, 3), coat: values(Array.from({ length: points }, () => [0, 2]).flat(), 2), metres: values(Array(points * 2).fill(0), 2) }, I2), { name: 'forest carpet', frame: 'building', finish: 'carpet' })

  // the water, so many metres down it and so far across
  const [P, M, I] = [[], [], []] as number[][]
  const [from, until, step, half] = [-70, 92, 1.5, CREEK.wide / 2 + 0.5]
  for (let along = from, k = 0; along <= until; along += step, k++) {
    for (const side of [-half, 0, half]) {
      const [u, v] = creekAt(along, side)
      P.push(u, water(along), v)
      M.push(along, side)
    }
    if (k) for (const s of [0, 1]) {
      const a = (k - 1) * 3 + s
      I.push(a, a + 1, a + 4, a, a + 4, a + 3)
    }
  }
  const count = P.length / 3
  to.add(shapeOf({ position: values(P, 3), normal: values(Array.from({ length: count }, () => [0, 1, 0]).flat(), 3), color: values(Array(count * 3).fill(1), 3), metres: values(M, 2), coat: values(Array(count * 2).fill(0), 2) }, I), { name: 'forest creek', frame: 'building', finish: 'creek', receives: true })
}
