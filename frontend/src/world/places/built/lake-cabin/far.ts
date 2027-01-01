import type { Point } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { type Shape, shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { towards } from './land'
import { FIRE, HALF, LAKE } from './measures'
import type { Solid } from './Solid'

const RAD = Math.PI / 180
/** The wooded mountains are drawn as rays from the cabin over the land as it lies: from so near to so far, and between these bearings. */
const [NEAR, FAR, FROM, TO] = [115, 8600, -70, 224]
/** Trees on the skyline stand so many degrees apart. */
const APART = 0.17

/** The mountains under their woods, and the trees that stand against the sky. */
export function mountains(s: Solid, { at, whole }: Work, finish: string, plain = false) {
  const [turns, ratio] = whole && !plain ? [1.6, 1.085] : whole ? [3.4, 1.17] : [4.4, 1.2]
  const rings = Math.ceil(Math.log(FAR / NEAR) / Math.log(ratio))
  const rays = Math.round((TO - FROM) / turns)
  const woods = (r: number, u: number, v: number) => {
    const fold = 15 * Math.sin(u / 83 + Math.sin(r / 240) * 1.6) * Math.sin(r / 310 + u / 400) + 7 * Math.sin(u / 37 + r / 51)
    const ground = at(u, v)
    return ground + (2 + 12 * smooth(150, 420, r)) * smooth(LAKE + 0.5, LAKE + 5, ground) + Math.max(0, fold) * smooth(500, 1300, r)
  }
  const rows = Array.from({ length: rings + 1 }, (_, i) => {
    const r = NEAR * ratio ** i
    return Array.from({ length: rays + 1 }, (_, j): Point => {
      const [u, v] = towards(FROM + (TO - FROM) * j / rays, r)
      const y = woods(r, u, v)
      const ends = smooth(0.06, 0, Math.min(j, rays - j) / rays) // at both ends they sink into the land, and show no edge
      return [u, y < LAKE + 0.3 ? LAKE - 3 : i ? y - 30 * ends : at(u, v) - 3, v]
    })
  })
  // dark woods, a little lighter to the south where the sun reaches, grey where snow lies late
  s.skin(finish, rows, (along, round) => (along > 0.93 && round > 0.62 ? '#7e858a' : round > 0.6 ? '#3f5238' : '#35483a'), { closed: false, metres: (i, j) => [(FROM + (TO - FROM) * j / rays) * RAD, NEAR * ratio ** i] })
  const random = chance(540)
  const step = whole ? APART : APART * 2.8
  for (let b = FROM; b < TO; b += step * (0.6 + random() * 0.8)) {
    let best = { slope: 0, at: [0, 0, 0] as Point, r: 1 }
    const turned = (b - FROM) / (TO - FROM) * rays
    const [j, t] = [Math.min(rays - 1, Math.floor(turned)), turned % 1]
    for (let i = 8; i < rows.length; i++) {
      const [p, q] = [rows[i][j], rows[i][j + 1]]
      const [x, y, z] = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t)
      const r = Math.hypot(x, z)
      if ((y - LAKE) / r > best.slope) best = { slope: (y - LAKE) / r, at: [x, y, z], r }
    }
    if (best.r < 700 || best.slope < 0.03) continue
    const [x, y, z] = best.at
    const [high, half] = [(7 + random() * 15) * (1 + best.r / 9000), (3.4 + random() * 2.2) * (1 + best.r / 9000)]
    const [a, c] = [z / best.r * half, -x / best.r * half]
    s.flat(finish, [[x + a, y - 9, z + c], [x - a, y - 9, z - c], [x, y + high, z]], '#50644f', [[b * RAD, best.r], [b * RAD, best.r], [b * RAD, best.r]])
  }
}

/** Low hills beyond the water, and a long island: thin shapes, pale with distance. */
export function farShore(s: Solid, plain = false) {
  const ridge = (from: number, to: number, away: number, high: number, seed: number, colour: string) => {
    const many = Math.round((to - from) / (plain ? 2 : 0.8))
    const line = Array.from({ length: many + 1 }, (_, i) => {
      const b = from + (to - from) * i / many
      const ends = smooth(0, 0.16, i / many) * smooth(1, 0.84, i / many)
      const y = high * ends * (0.62 + 0.24 * Math.sin(b * 0.21 + seed) + 0.1 * Math.sin(b * 0.63 + seed * 2) + 0.05 * Math.sin(b * 1.9 + seed))
      return { foot: towards(b, away), y }
    })
    s.skin('painted', [line.map(({ foot: [u, v] }): Point => [u, LAKE - 1, v]), line.map(({ foot: [u, v], y }): Point => [u, LAKE + y, v])], colour, { closed: false })
  }
  ridge(188, 352, 14_500, 300, 1.3, '#7f8aa0')
  ridge(205, 330, 11_800, 130, 4.1, '#6b7788')
  ridge(236, 256, 9_000, 120, 2.2, '#59665f')
}

/** The sheet of the lake, out to the haze. */
export function sheet(): Shape {
  const out = [0, 12, 30, 60, 120, 300, 900, 3000, 9000, 24_000]
  const lines = [...out.slice(1).reverse().map((at) => -at), ...out]
  const n = lines.length
  const position = lines.flatMap((v) => lines.flatMap((u) => [u, LAKE, v + 30]))
  const index = lines.flatMap((_, j) => lines.flatMap((_, i) => (i < n - 1 && j < n - 1 ? [j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1] : [])))
  return shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), metres: values(new Float32Array(n * n * 2), 2) }, index)
}

/** Banks of mist: some lie along the shore with gaps between them, more the farther out, and long ones stand on the open lake. And smoke, straight up in the still air. */
export function mists({ to }: Work) {
  const [position, about, reach, index]: number[][] = [[], [], [], []]
  const random = chance(615)
  /** A strip that turns to the eye: its foot, half its width on the way up, its height and how thick it is. What is smoke leans a little. */
  const strip = (u: number, y: number, v: number, high: number, thick: number, half: (t: number) => number, steps: number, smoke: boolean) => {
    const [from, seed] = [position.length / 3, random()]
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const lean = smoke ? t ** 1.6 * high * 0.16 : 0
      for (const side of [-1, 1]) {
        position.push(u - lean, y + t * high, v + lean * 0.5)
        about.push(side, smoke ? t : t * high, smoke ? -high : high, thick)
        reach.push(half(t), seed)
      }
      if (i < steps) index.push(...[0, 1, 2, 2, 1, 3].map((k) => from + i * 2 + k))
    }
  }
  const bank = (u: number, v: number, half: number, high: number, thick: number) => strip(u, LAKE + 0.03, v, high, thick, () => half, 1, false)
  for (let i = 0; i < 12; i++) bank(-66 + i * 12 + random() * 7, 24.5 + random() * 11, 9 + random() * 9, 1.5 + random() * 1.8, 0.65 + random() * 0.35)
  for (let i = 0; i < 12; i++) {
    const far = 70 * 1.34 ** i
    bank((random() - 0.5) * far * 1.5, 20 + far, far * (0.3 + random() * 0.25), 2.2 + far * 0.012, 0.9)
  }
  strip(HALF + 0.56, 9.25, -1, 16, 0.85, (t) => 1.7 * (0.12 + 0.88 * t ** 0.8), 8, true)
  strip(FIRE[0], LAKE + 1.1, FIRE[1], 6, 0.3, (t) => 0.6 * (0.12 + 0.88 * t ** 0.8), 8, true)
  // no lens is ever turned away by it, as by nothing that this finish is given to
  to.add(shapeOf({ position: values(position, 3), about: values(about, 4), reach: values(reach, 2) }, index), { name: 'mist', frame: 'building', finish: 'jet', unmirrored: true })
}

/** The light of the sun that is still behind the mountain. */
export function daybreak({ to }: Work) {
  const [u, v] = towards(74, 16_000)
  const [a, b] = [v / 16_000, -u / 16_000]
  const [wide, high, middle] = [9500, 5200, 3500]
  const position: number[] = []
  const across: number[] = []
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    position.push(u + a * x * wide, middle + y * high, v + b * x * wide)
    across.push(x, y)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'daybreak', frame: 'building', finish: 'dawn' })
}
