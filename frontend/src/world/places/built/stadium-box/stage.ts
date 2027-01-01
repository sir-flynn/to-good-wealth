import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Placing } from '../../kit/parts'
import { ballRound, type Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { CU, CV } from './measures'

/** What the stadium's parts are made with. All their heights are above the pitch, and `floor` is that of the pitch itself. */
export interface Stage extends Work {
  floor: number
  add(shape: Shape, about: Omit<Placing, 'frame'>): void
  /** A kit of its own for one part, set down by `done`. What throws no shadow is cheaper by half. */
  kit(name: string, about?: { casts?: boolean; spare?: 'detail' }): { k: Kit; done(): void }
}

/** Glass and lamps throw no shadow. */
const CLEAR = ['railing', 'glassroof', 'lit', 'lounge', 'curtain', 'window', 'netting', 'clear']

export function stageOf(work: Work): Stage {
  const floor = work.at(CU, CV)
  const { to, random, detail } = work
  const add: Stage['add'] = (shape, about) => {
    const { attributes: { position, ...rest }, index } = shape
    const array = position.array.map((value, i) => (i % 3 === 1 ? value + floor : value))
    to.add({ attributes: { position: { array, size: 3 }, ...rest }, index, ball: ballRound(array) }, { ...about, frame: 'building' })
  }
  return {
    ...work, floor, add,
    kit(name, { casts = false, spare } = {}) {
      const k = new Kit(random)
      k.fine = detail.mouldings
      k.group = name
      return {
        k,
        done() {
          for (const { group, finish, shape } of k.raise()) add(shape, { name: `${group} ${finish}`, finish, casts: casts && !CLEAR.includes(finish), receives: true, ...(spare && { spare }) })
        },
      }
    },
  }
}

const sub = (a: Point, b: Point) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/** A straight bar of so many sides from one point to another, for lattices, masts, rails and cables. */
export function bar(k: Kit, finish: string, a: Point, b: Point, radius: number, colour: string, sides = 4, to = colour) {
  const [x, y, z] = sub(b, a)
  const long = Math.hypot(x, y, z)
  if (long < 1e-3) return
  const way = [x / long, y / long, z / long]
  const aside = Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const size = (p: number[]) => { const l = Math.hypot(...p); return p.map((value) => value / l) }
  const u = size(cross(way, aside))
  const v = cross(way, u)
  const at = (end: Point, i: number): Point => {
    const t = (i + 0.5) / sides * Math.PI * 2
    return [0, 1, 2].map((n) => end[n] + (u[n] * Math.cos(t) + v[n] * Math.sin(t)) * radius) as unknown as Point
  }
  for (let i = 0; i < sides; i++) k.quad(finish, at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), colour === to ? colour : i % 2 ? colour : to)
}

/** A face from any four corners in order round it, turned to be seen from the side that `toward` lies on. */
export function facing(k: Kit, finish: string, [a, b, c, d]: readonly [Point, Point, Point, Point], toward: Point, colour: string, metres?: readonly (readonly [number, number])[]) {
  const [p, q] = [sub(b, a), sub(d, a)]
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const t = sub(toward, a)
  const shown = n[0] * t[0] + n[1] * t[1] + n[2] * t[2] > 0
  const m = metres && (shown ? metres : [metres[3], metres[2], metres[1], metres[0]])
  if (shown) k.quad(finish, a, b, c, d, colour, m)
  else k.quad(finish, d, c, b, a, colour, m)
}
