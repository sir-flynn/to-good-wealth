import type { Boat } from '../plans/plan'
import type { Bag, Point } from './bag'
import { IRON, K, bulb, ink, plain, type Ink } from './inks'

/** A boat, afloat on y 0 with its bow to +z. It rides the water when `bob` is 1. */
export function boat(bag: Bag, kind: Boat['kind'], hex: string, id: number, bob = 1) {
  const P = (colour: string): Ink => ink(K.plain, colour, 0, 0, id, bob)
  const L = (power: number): Ink => ({ ...bulb(power, '#ffcf94') })
  const wood = P('#a57d68')
  const hull = (long: number, wide: number, deep: number, sheer: number, colour: string) => {
    const [outside, rim] = [P(colour), P('#efe4e2')]
    const parts = bag.least > 0.6 ? [[-0.5, 0.75, 0.1], [0.1, 1, 0.05], [0.5, 0.05, 1]] : [[-0.5, 0.66, 0.1], [-0.3, 0.92, 0], [0, 1, 0], [0.25, 0.8, 0.12], [0.42, 0.38, 0.5], [0.5, 0.03, 1]]
    const ribs = parts.map(([t, k, up]) => ({ z: t * long, half: (wide / 2) * k, y: deep * 0.62 + sheer * up, keel: -deep * 0.38 + up * deep * 0.3 }))
    for (let i = 0; i < ribs.length - 1; i++) {
      const [a, c] = [ribs[i], ribs[i + 1]]
      for (const s of [-1, 1]) {
        const side = (p: Point, q: Point, v: Point, w: Point, by: Ink) => (s > 0 ? bag.quad(q, p, w, v, by) : bag.quad(p, q, v, w, by))
        side([s * a.half * 0.62, a.keel, a.z], [s * c.half * 0.62, c.keel, c.z], [s * c.half, c.y, c.z], [s * a.half, a.y, a.z], outside)
        side([s * (a.half + 0.03), a.y - 0.16, a.z], [s * (c.half + 0.03), c.y - 0.16, c.z], [s * (c.half + 0.05), c.y + 0.02, c.z], [s * (a.half + 0.05), a.y + 0.02, a.z], rim)
      }
      bag.quad([-a.half * 0.94, a.y - 0.25, a.z], [a.half * 0.94, a.y - 0.25, a.z], [c.half * 0.94, c.y - 0.25, c.z], [-c.half * 0.94, c.y - 0.25, c.z], wood)
    }
    const [a] = ribs
    bag.quad([a.half, a.keel, a.z], [-a.half, a.keel, a.z], [-a.half, a.y, a.z], [a.half, a.y, a.z], outside)
  }
  const mast = P('#8a6a58')
  // a mast is drawn as long as its boat is seen from near by, and its light goes with it
  const near = bag.least < 0.6
  const stout = (thick: number) => (near ? Math.max(thick, bag.least * 0.39) : thick)
  switch (kind) {
    case 'row':
      hull(4.2, 1.5, 0.9, 0.35, hex)
      for (const z of [-1, 0.1]) bag.box([-0.6, 0.6], [0.36, 0.44], [z - 0.14, z + 0.14], P('#c79f86'), '')
      break
    case 'fishing':
      hull(9, 3.1, 1.9, 1, hex)
      bag.box([-0.95, 0.95], [0.8, 2.9], [-2.6, -0.5], P('#efe4e2'))
      bag.box([-1.1, 1.1], [2.9, 3.05], [-2.8, -0.2], P('#5a4152'), '')
      for (const s of [-1, 1]) bag.box([s * 0.97 - 0.02, s * 0.97 + 0.02], [1.8, 2.6], [-2.2, -0.9], L(1.1), '')
      bag.box([-0.75, 0.75], [1.8, 2.6], [-0.5, -0.46], L(1.3), '')
      bag.rod([0, 1, 0.8], [0, 6.2, 0.6], stout(0.09), 0.05, mast, 5)
      bag.rod([0, 1.9, 0.75], [0, 4.6, 3.4], 0.05, 0.04, mast)
      bag.rod([0, 6, 0.6], [0, 1.9, 4.3], 0.02, 0.02, IRON, 3)
      bag.rod([0, 6, 0.6], [0, 1.4, -4.2], 0.02, 0.02, IRON, 3)
      if (near) bag.blob([0, 6.3, 0.6], [0.14, 0.14, 0.14], L(3), undefined, 0, 0)
      for (let i = 0; i < 3; i++) bag.box([-0.9 + i * 0.6, -0.4 + i * 0.6], [0.8, 1.2], [1.4, 1.9], P(['#7d95a8', '#c98a3c', '#a9604f'][i]), '')
      break
    case 'sail':
      hull(7.6, 2.3, 1.4, 0.5, '#efe4e2')
      bag.box([-0.62, 0.62], [0.6, 1.25], [-1.1, 1.5], P('#e0d2d2'))
      bag.rod([0, 0.7, 0.7], [0, 9.8, 0.7], stout(0.08), 0.05, P('#d9ccd0'), 5)
      bag.rod([0, 1.7, 0.6], [0, 1.75, -3.2], 0.07, 0.06, P('#d9ccd0'))
      bag.rod([0, 1.86, 0.3], [0, 1.9, -3], 0.17, 0.11, P(hex), 5)
      bag.rod([0, 9.7, 0.7], [0, 1.1, 3.8], 0.02, 0.02, IRON, 3)
      bag.rod([0, 9.7, 0.7], [0, 1, -3.7], 0.02, 0.02, IRON, 3)
      if (near) bag.blob([0, 9.95, 0.7], [0.1, 0.1, 0.1], L(3), undefined, 0, 0)
      break
    case 'barge':
      hull(13, 2.3, 1.3, 0.35, '#3a2d44')
      bag.box([-0.95, 0.95], [0.5, 1.95], [-4.4, 3.6], P(hex))
      bag.box([-1.02, 1.02], [1.95, 2.05], [-4.5, 3.75], P('#4b3a50'), '')
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bag.box([s * 0.97 - 0.02, s * 0.97 + 0.02], [1.1, 1.65], [-3.8 + i * 1.5, -3 + i * 1.5], L(1.2), '')
      bag.lathe(0.3, 1.6, [[0.1, 2], [0.1, 2.7], [0.14, 2.7]], IRON, 6)
      for (const z of [-2.5, 0.2]) {
        bag.box([-0.5, 0.1], [2.05, 2.3], [z - 0.5, z + 0.5], P('#8a5a48'), '')
        bag.blob([-0.2, 2.5, z], [0.36, 0.26, 0.55], ink(K.leaf, '#6f7f45', 1), undefined, 0, 0)
      }
      break
    case 'ferry':
      hull(14, 4.4, 2.2, 0.7, hex)
      bag.box([-1.8, 1.8], [1.1, 3.1], [-5, 3.4], P('#efe4e2'))
      bag.box([-2, 2], [3.1, 3.25], [-5.6, 3.8], P('#dccfd0'), '')
      bag.box([-1.3, 1.3], [3.25, 5], [-1.2, 2.4], P('#efe4e2'))
      bag.box([-1.5, 1.5], [5, 5.14], [-1.5, 2.8], P('#5a4152'), '')
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) bag.box([s * 1.82 - 0.02, s * 1.82 + 0.02], [1.8, 2.65], [-4.7 + i * 1.35, -3.7 + i * 1.35], L(1.3), '')
        bag.box([s * 1.32 - 0.02, s * 1.32 + 0.02], [3.95, 4.65], [-0.9, 2.1], L(1.2), '')
        if (bag.shows(0.5)) bag.rod([s * 1.95, 4.05, -5.5], [s * 1.95, 4.05, -1.3], 0.04, 0.04, P('#efe4e2'))
        bag.box([s * 0.8 - 0.55, s * 0.8 + 0.55], [3.25, 3.65], [-4.4, -4], P('#8a5a48'), '')
      }
      bag.box([-1.05, 1.05], [3.95, 4.7], [2.4, 2.44], L(1.4), '')
      bag.lathe(0, -0.4, [[0.55, 5.1], [0.5, 6.4]], P(hex), 8)
      bag.lathe(0, -0.4, [[0.53, 6.4], [0.5, 6.9], [0, 6.9]], P('#3a2d44'), 8)
      bag.rod([0, 5.1, 1.8], [0, 8.4, 1.8], stout(0.07), 0.04, mast, 5)
      if (near) bag.blob([0, 8.5, 1.8], [0.16, 0.16, 0.16], L(3), undefined, 0, 0)
      break
  }
}

/** A timber jetty on piles from a to b, with a lamp at its end. */
export function jetty(bag: Bag, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y: number, wide = 2) {
  const long = Math.hypot(bx - ax, bz - az)
  bag.at(ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
    bag.box([-wide / 2, wide / 2], [y - 0.18, y], [0, long], ink(K.boards, '#a58478', 0.3))
    for (let z = 1; z < long + 0.5; z += 3) for (const s of [-1, 1]) bag.rod([s * wide * 0.46, -1.5, Math.min(z, long - 0.1)], [s * wide * 0.46, y + 0.75, Math.min(z, long - 0.1)], 0.15, 0.14, plain('#5b4450'), 5)
  })
}

/** A humped stone bridge from bank to bank, with an arch beneath and a wall either side. `roof` puts one over it. */
export function bridge(bag: Bag, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], { wide, high, rise, stone }: { wide: number; high: number; rise: number; stone: Ink }) {
  const long = Math.hypot(bx - ax, bz - az)
  bag.at(ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
    const n = bag.least > 0.6 ? 7 : 14
    const top = (t: number) => high + rise * Math.sin(Math.PI * t)
    const under = (t: number) => {
      const k = (t - 0.5) / 0.36
      return Math.abs(k) < 1 ? 0.1 + (rise + high - 0.75) * Math.sqrt(1 - k * k) : -1.4
    }
    const [h, cap, way] = [wide / 2, plain('#dccfd0'), ink(K.paving, '#a8959c')]
    for (let i = 0; i < n; i++) {
      const [t, u] = [i / n, (i + 1) / n]
      const [a, c] = [t * long, u * long]
      bag.quad([-h, top(t), a], [-h, top(u), c], [h, top(u), c], [h, top(t), a], way, [[-h, a], [-h, c], [h, c], [h, a]])
      bag.quad([-h, under(t), a], [h, under(t), a], [h, under(u), c], [-h, under(u), c], stone)
      for (const s of [-1, 1]) {
        const face = (x: number, y0: (v: number) => number, y1: (v: number) => number, by: Ink) => {
          const [p, q, v, w]: Point[] = [[x, y0(t), a], [x, y0(u), c], [x, y1(u), c], [x, y1(t), a]]
          const uv = [[a, p[1]], [c, q[1]], [c, v[1]], [a, w[1]]] as [number, number][]
          if (x * s > 0 && s > 0) bag.quad(q, p, w, v, by, [uv[1], uv[0], uv[3], uv[2]])
          else bag.quad(p, q, v, w, by, uv)
        }
        face(s * h, under, (v) => top(v) + 0.85, stone)
        face(s * (h - 0.32), top, (v) => top(v) + 0.85, stone)
        const [x0, x1] = [Math.min(s * (h + 0.08), s * (h - 0.42)), Math.max(s * (h + 0.08), s * (h - 0.42))]
        bag.quad([x0, top(t) + 0.95, a], [x0, top(u) + 0.95, c], [x1, top(u) + 0.95, c], [x1, top(t) + 0.95, a], cap)
        const e = s > 0 ? x1 : x0
        if (bag.shows(0.4)) bag.quad([e, top(t) + 0.78, a], [e, top(u) + 0.78, c], [e, top(u) + 0.95, c], [e, top(t) + 0.95, a], cap)
      }
    }
    bag.shade(-h, h, long * 0.2, long * 0.8, high + rise * 0.8)
  })
}
