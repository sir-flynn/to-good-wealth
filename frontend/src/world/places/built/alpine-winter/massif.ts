import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { farSnow } from './land'
import { ABOVE_SEA, SUMMIT, way } from './measures'
import { mix, smooth } from '../../kit/noise'
import { crests, noise } from './noise'

// The Matterhorn, 4,478 metres, as it stands over Zermatt: the ridge that everybody climbs comes straight towards whoever looks, with the
// broad east face on its left and the steep north face on its right. Its four ridges run to the four quarters between the winds.

/** Down from the summit, in metres: where the ridges step. */
const DOWN = [0, 30, 120, 210, 278, 300, 420, 620, 780, 1000, 1240, 1480, 1700]
/** How far out each ridge has come at those heights. */
const RIDGES: readonly (readonly [bearing: number, out: readonly number[]])[] = [
  [57, [10, 24, 60, 92, 130, 200, 285, 430, 560, 720, 900, 1120, 1340]], // towards us
  [147, [55, 78, 120, 168, 210, 224, 300, 412, 510, 760, 1080, 1420, 1800]], // the left skyline, which leans out below
  [237, [10, 30, 90, 150, 200, 220, 320, 470, 600, 800, 1030, 1300, 1600]],
  [327, [45, 62, 86, 104, 124, 222, 318, 480, 604, 790, 985, 1230, 1560]], // the right skyline, with its shoulder
]
const along = (list: readonly number[], down: number) => {
  const i = Math.min(DOWN.length - 2, DOWN.findLastIndex((each) => each <= down))
  return mix(list[i], list[i + 1], Math.min(1, (down - DOWN[i]) / (DOWN[i + 1] - DOWN[i])))
}
const SCALE = 1.08

/** Its snow and rock, `rows` down and `columns` round. */
function tooth(rows: number, columns: number) {
  const [position, normal, lie, index]: number[][] = [[], [], [], []]
  const at = (t: number, round: number): [number, number, number] => {
    const down = Math.min(1700, 1740 * t ** 1.2)
    const face = Math.floor(round) % 4
    const free = Math.min(1, down / 160)
    const s = round - Math.floor(round)
    const [[b0, r0], [b1, r1]] = [RIDGES[face], RIDGES[(face + 1) % 4]]
    // no ridge is a straight line: each swings to and fro on its way down
    const swing = (ridge: number) => (noise(down / 330, ridge * 13 + 2) - 0.5) * 30 * free + (ridge ? 0 : -7 * smooth(100, 500, down))
    const [p, q] = [way(b0 + swing(face), along(r0, down)), way(b1 + swing((face + 1) % 4), along(r1, down))]
    // the faces are hollow between their ridges, the more the lower one comes
    const hollow = 1 - (0.1 + 0.14 * t) * Math.sin(Math.PI * s) ** 0.8
    const inner = Math.sin(Math.PI * s)
    const arc = (face + s) * 900
    const rib = (crests(arc / 260, down / 900 + face * 7, 4) - 0.5) * 150 * free * (0.25 + 0.75 * inner)
    const step = ((down / 150 + noise(arc / 300, down / 300) * 2.6) % 1 - 0.5) * 15 * free
    const gap = (noise(down / 62, face * 31 + (s > 0.5 ? 31 : 0)) - 0.5) * 64 * free * Math.abs(1 - 2 * s) ** 5
    const [u, v] = [mix(p[0], q[0], s) * hollow, mix(p[1], q[1], s) * hollow]
    const far = Math.hypot(u, v) || 1
    const out = (far + rib + step + gap) / far
    // the head leans to the right, as everybody knows it
    const lean = way(327, 84 * (1 - smooth(0, 520, down)) - 22 * (1 - smooth(0, 90, down)))
    const crest = (v * way(147, 1)[1] + u * way(147, 1)[0]) / 100 * -26 * (1 - smooth(0, 160, down)) // its top is a crest that dips to the left
    return [SUMMIT.at[0] + (u * out + lean[0]) * SCALE, SUMMIT.y * 1 + (1700 * SCALE - 1700) * 0.45 - (down - crest) * SCALE, SUMMIT.at[1] + (v * out + lean[1]) * SCALE]
  }
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const loose = i % (columns / 4) && j && j < rows ? 0.6 : 0
    const [t, round] = [Math.max(0.0004, (j + (noise(i * 3.1, j * 5.7) - 0.5) * loose) / rows), (i % columns + (noise(i * 7.3 + 50, j * 2.9) - 0.5) * loose) / columns * 4]
    const p = at(t, round)
    if (j === rows) p[1] -= 420 // its foot goes down into the glaciers
    position.push(...p)
    const wide = 300 + 1500 * t
    lie.push((i / columns * 4) * wide * 0.5 + 400 * Math.floor(i / columns * 4), (noise(p[0] / 210, p[2] / 210) - 0.5) * 0.2, 0)
    if (j < rows && i < columns) {
      const [a, b, c, d] = [j * (columns + 1) + i, j * (columns + 1) + i + 1, (j + 1) * (columns + 1) + i, (j + 1) * (columns + 1) + i + 1]
      index.push(...((i + j) % 2 ? [a, b, c, b, d, c] : [a, b, d, a, d, c]))
    }
  }
  normalsOf(position, index, normal)
  // the last column is the first again
  for (let j = 0; j <= rows; j++) for (let k = 0; k < 3; k++) {
    const [a, b] = [(j * (columns + 1)) * 3 + k, (j * (columns + 1) + columns) * 3 + k]
    normal[a] = normal[b] = (normal[a] + normal[b]) / 2
  }
  // nobody ever stands behind it
  const [p, q] = way(57, 1)
  const seen = index.filter((_, i) => {
    const at = i - i % 3
    return [0, 1, 2].some((n) => normal[index[at + n] * 3] * p + normal[index[at + n] * 3 + 2] * q > -0.3)
  })
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), lie: values(lie, 3) }, seen)
}

/**
 * What its foot stands in: glaciers that hang between its ridges and break over steps of the rock, and spurs that run on from the ridges until
 * the snow has covered them. Only the side that is seen from the castle and the village.
 */
function foot({ at, detail }: Work) {
  const [rows, columns] = detail.mouldings ? [20, 96] : detail.shadows ? [13, 54] : [10, 40]
  const [position, normal, lie, index]: number[][] = [[], [], [], []]
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const turn = -58 + 230 * i / columns
    const r = 820 + 3300 * (j / rows) ** 1.25
    const [u, v] = way(turn, r, SUMMIT.at)
    // how near to one of its ridges, and to one of the lesser ribs between them, neither of which runs straight
    const bent = turn + (noise(r / 420, 3) - 0.5) * 26
    const off = (ridge: number) => Math.abs(((bent - ridge + 540) % 360) - 180) * Math.PI / 180 * r
    const spur = Math.max(...[57, 147, 327].map((ridge) => Math.exp(-((off(ridge) / (170 + r * 0.05)) ** 2)))) * (1 - smooth(1700, 3300, r))
    const ribs = crests(bent / 17, r / 1900 + 2, 3)
    const ice = (1 - spur) * smooth(0.72, 0.5, ribs)
    const fall = 3010 - (r - 820) * 0.25 - Math.max(0, r - 1900) * 0.16
    // the ice goes down in steps
    const step = (fall / 190 + noise(turn / 9, 5) * 1.6) % 1
    const y = fall + ice * 80 * (smooth(0.25, 0.6, step) - step) + spur * 130 + (ribs - 0.5) * 210 * (1 - smooth(2200, 3600, r)) + (noise(u / 130, v / 130) - 0.5) * 50
    const under = farSnow(at, u, v)
    position.push(u, Math.max(y - ABOVE_SEA, under - 8) - (j === rows || !i || i === columns ? 160 : 0), v)
    lie.push(-Math.min(1, Math.max(0, spur * 0.7 + smooth(0.6, 0.85, ribs) * 0.6) * (1 - smooth(2500, 3700, r))), -ice * smooth(0.2, 0.5, step) * smooth(0.95, 0.7, step) * (1 - smooth(2600, 3500, r)), 0)
    if (j < rows && i < columns) {
      const [a, b] = [j * (columns + 1) + i, (j + 1) * (columns + 1) + i]
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  normalsOf(position, index, normal)
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), lie: values(lie, 3) }, index)
}

/** The way each corner faces, from the triangles that meet there. */
export function normalsOf(position: readonly number[], index: readonly number[], normal: number[]) {
  normal.length = position.length
  normal.fill(0)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const [ux, uy, uz, wx, wy, wz] = [0, 1, 2].map((k) => position[b + k] - position[a + k]).concat([0, 1, 2].map((k) => position[c + k] - position[a + k]))
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normal[at + k] += n[k]
  }
  for (let i = 0; i < normal.length; i += 3) {
    const long = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1
    for (let k = 0; k < 3; k++) normal[i + k] /= long
  }
}

export function massif(work: Work) {
  const { to, detail, whole } = work
  const [rows, columns] = detail.mouldings ? [72, 100] : detail.shadows ? [44, 72] : [34, 56]
  to.add(tooth(rows, columns), { name: 'mountain', frame: 'building', finish: 'massif' })
  to.add(foot(work), { name: 'mountain foot', frame: 'building', finish: 'winter' })
  if (!whole) return
  // a cloud like a flag that the wind draws from the top to the left
  const [position, across]: number[][] = [[], []]
  const top = [SUMMIT.at[0], SUMMIT.y - 30, SUMMIT.at[1]]
  const [du, dv] = way(150, 1)
  for (let i = 0; i < 12; i++) for (const [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
    const t = (i + a) / 12
    position.push(top[0] + du * t * 820, top[1] + 40 * Math.sin(t * 3) + 40 * t + b * (40 + 150 * t), top[2] + dv * t * 820)
    across.push(b, t, 2)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }), { name: 'mountain cloud', frame: 'building', finish: 'vapour', spare: 'detail' })
}
