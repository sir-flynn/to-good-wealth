import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import { shapeOf, values } from '../../kit/shape'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { HALF, LANE, lie, LONG, OURS, STREET, UNDER } from './measures'

/** The land of the map goes down under our paving, and finds its own height again a little way outside it. */
export function shaped(u: number, v: number, given: number) {
  // on the side of the harbour our houses stand in the water, and the land ends at once
  const out = Math.hypot(Math.max(0, Math.abs(u) - OURS.u + 4), Math.max(0, OURS.v0 + 4 - v, (v - OURS.v1 + 3) * 4))
  const ours = lie(u, v) - UNDER
  return ours + (given - ours) * smooth(0, 16, out)
}

/** The paving: the square, the street behind the hall, the lane below it, and the way down to the harbour. */
export function paving({ to, whole, detail }: Work) {
  const step = whole ? 1 : detail.shadows ? 1.5 : 2.2
  const lines = (from: number, end: number, by: number) => Array.from({ length: Math.ceil((end - from) / by) + 1 }, (_, i) => Math.min(end, from + i * by))
  const [position, normal, metres, color, index]: number[][] = [[], [], [], [], []]
  const sheet = (us: number[], vs: number[], tone = 1) => {
    const first = position.length / 3
    for (const v of vs) for (const u of us) {
      const [a, b] = [(lie(u + 0.5, v) - lie(u - 0.5, v)), (lie(u, v + 0.5) - lie(u, v - 0.5))]
      const long = Math.hypot(a, 1, b)
      // where a wall stands the sky does not reach the ground
      const hall = Math.hypot(Math.max(0, Math.abs(u) - HALF), Math.max(0, Math.abs(v) - LONG))
      const shade = tone * (0.72 + 0.28 * smooth(0, 2, hall))
      position.push(u, lie(u, v), v)
      normal.push(-a / long, 1 / long, -b / long)
      metres.push(u, v)
      color.push(shade, shade, shade)
    }
    const n = us.length
    for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < n; i++) {
      const at = first + j * n + i
      index.push(at, at + n, at + 1, at + 1, at + n, at + n + 1)
    }
  }
  const rows = lines(STREET, LANE + 0.6, step)
  sheet(lines(-14, 10, step), rows)
  const along = lines(-OURS.u, OURS.u, 6)
  sheet(along, [-10.8, -8, STREET], 0.92)
  sheet(along.filter((u) => u <= -14).concat(-14), [20.6, 23, LANE + 0.6], 0.92)
  sheet([10, ...along.filter((u) => u > 10)], [20.6, 23, LANE + 0.6], 0.92)
  sheet([-6, -2, 1, 4.6], lines(LANE + 0.6, OURS.v1, whole ? 2 : 5), 0.88)
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3) }, index), { name: 'paving', frame: 'building', finish: 'cobbles', receives: true })
}

/** What lies between the houses where nothing of ours covers it: yards, small gardens, and grass on the slope. */
export function paint(pen: Pen) {
  const random = chance(1788)
  pen.fillStyle = '#7b7264'
  pen.fillRect(-OURS.u - 2, OURS.v0 + 8, OURS.u * 2 + 4, OURS.v1 - OURS.v0 - 8)
  for (let i = 0; i < 260; i++) {
    const [u, v, r] = [(random() - 0.5) * 100, -60 + random() * 46, 1 + random() * 3]
    pen.fillStyle = ['rgba(96,118,58,.5)', 'rgba(120,128,70,.4)', 'rgba(128,110,84,.45)'][Math.floor(random() * 3)]
    pen.beginPath()
    pen.ellipse(u, v, r, r * 0.7, random() * 3, 0, 7)
    pen.fill()
  }
}
