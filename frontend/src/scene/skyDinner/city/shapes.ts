import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import type { Kind } from './plan'

/** What a piece of a house is, for its shader. */
const WALL = 0
const ROOF = 1
const THING = 2
const GILT = 3

/** A place on a house: a share of its size, and then so many metres on, which stay the same for a small house and a large one. */
type Place = readonly [share: readonly [number, number, number], metres?: readonly [number, number, number]]

/** Builds one kind of house, one metre wide, deep and tall, which is then stretched to each that stands. */
class Mould {
  private readonly shares: number[] = []
  private readonly metres: number[] = []
  private readonly normals: number[] = []
  private readonly parts: number[] = []

  face(places: readonly Place[], normal: readonly [number, number, number], part: number) {
    for (const i of places.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
      const [share, metres = [0, 0, 0]] = places[i]
      this.shares.push(...share)
      this.metres.push(...metres)
      this.normals.push(...normal)
      this.parts.push(part)
    }
  }

  /** An upright block between two corners, without a floor. `m` are the metres to add at each: [x0, y0, z0, x1, y1, z1]. */
  block([x0, y0, z0]: readonly number[], [x1, y1, z1]: readonly number[], m: readonly number[] = [0, 0, 0, 0, 0, 0], part = WALL, top = part === WALL ? ROOF : part) {
    const at = (x: 0 | 1, y: 0 | 1, z: 0 | 1): Place => [[x ? x1 : x0, y ? y1 : y0, z ? z1 : z0], [m[x ? 3 : 0], m[y ? 4 : 1], m[z ? 5 : 2]]]
    this.face([at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1)], [0, 0, 1], part)
    this.face([at(1, 0, 0), at(0, 0, 0), at(0, 1, 0), at(1, 1, 0)], [0, 0, -1], part)
    this.face([at(1, 0, 1), at(1, 0, 0), at(1, 1, 0), at(1, 1, 1)], [1, 0, 0], part)
    this.face([at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(0, 1, 0)], [-1, 0, 0], part)
    this.face([at(0, 1, 1), at(1, 1, 1), at(1, 1, 0), at(0, 1, 0)], [0, 1, 0], top)
  }

  /** A block whose walls stand a little above its roof, as most do. */
  walled([x0, z0, x1, z1]: readonly number[], foot: number, top: number, wall = 1.1, thick = 0.45) {
    const corners = [[x0, z1, 1, -1], [x1, z1, -1, -1], [x1, z0, -1, 1], [x0, z0, 1, 1]]
    const outer = (i: number, y: number): Place => [[corners[i % 4][0], y, corners[i % 4][1]]]
    const inner = (i: number, drop: number): Place => [[corners[i % 4][0], top, corners[i % 4][1]], [corners[i % 4][2] * thick, -drop, corners[i % 4][3] * thick]]
    const sides = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]] as const
    sides.forEach((out, i) => {
      this.face([outer(i, foot), outer(i + 1, foot), outer(i + 1, top), outer(i, top)], out, WALL)
      this.face([outer(i, top), outer(i + 1, top), inner(i + 1, 0), inner(i, 0)], [0, 1, 0], ROOF)
      this.face([inner(i, 0), inner(i + 1, 0), inner(i + 1, wall), inner(i, wall)], [-out[0], 0, -out[2]], ROOF)
    })
    this.face([0, 1, 2, 3].map(i => inner(i, wall)), [0, 1, 0], ROOF)
  }

  /** Something of its own size that stands on a roof, in metres from a place on it. */
  thing([x, y, z]: readonly [number, number, number], w: number, h: number, d: number, lift = -1.1, part = THING) {
    this.block([x, y, z], [x, y, z], [-w / 2, lift, -d / 2, w / 2, lift + h, d / 2], part)
  }

  /** A wooden tank for water on thin legs, under a pointed lid. */
  tank([x, y, z]: readonly [number, number, number], sides = 6) {
    const [foot, top, r] = [1.6, 5.6, 1.75]
    this.block([x, y, z], [x, y, z], [-1, -1.1, -1, 1, foot, 1], THING)
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map(k => (k / sides) * Math.PI * 2)
      const round = (at: number, h: number, out = r): Place => [[x, y, z], [Math.cos(at) * out, h, Math.sin(at) * out]]
      const facing = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)] as const
      this.face([round(b, foot), round(a, foot), round(a, top), round(b, top)], facing, THING)
      this.face([round(b, top, r * 1.12), round(a, top, r * 1.12), [[x, y, z], [0, top + 1.5, 0]]], [facing[0] * 0.6, 0.8, facing[2] * 0.6], THING)
    }
  }

  build(): BufferGeometry {
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(new Float32Array(this.shares), 3))
    shape.setAttribute('metres', new BufferAttribute(new Float32Array(this.metres), 3))
    shape.setAttribute('normal', new BufferAttribute(new Int8Array(this.normals.map(n => Math.round(n * 127))), 3, true))
    shape.setAttribute('part', new BufferAttribute(new Uint8Array(this.parts), 1))
    return shape
  }
}

const SQUARE = [-0.5, -0.5, 0.5, 0.5] as const

const MOULDS: Record<Kind, (m: Mould) => void> = {
  far(m) { m.block([-0.5, 0, -0.5], [0.5, 1, 0.5]) },
  plain(m) {
    m.walled(SQUARE, 0, 1)
    m.thing([0.18, 1, -0.2], 5, 3.4, 4)
    m.thing([-0.22, 1, 0.16], 2.6, 1.5, 3.2)
    m.thing([-0.05, 1, 0.24], 1.8, 1.2, 1.8)
  },
  stepped(m) {
    m.walled(SQUARE, 0, 0.62)
    m.walled([-0.38, -0.5, 0.38, 0.3], 0.62, 0.85)
    m.walled([-0.24, -0.4, 0.24, 0.12], 0.85, 1)
    m.thing([0.06, 1, -0.14], 4, 3, 4)
  },
  tank(m) {
    m.walled(SQUARE, 0, 1)
    m.thing([-0.2, 1, -0.22], 4.6, 3.2, 5)
    m.tank([0.2, 1, 0.1])
  },
  court(m) {
    m.walled([-0.5, -0.5, -0.16, 0.5], 0, 1)
    m.walled([0.16, -0.5, 0.5, 0.5], 0, 0.94)
    m.walled([-0.16, -0.5, 0.16, -0.1], 0, 0.97)
    m.thing([-0.33, 1, 0.1], 3, 3, 6)
    m.thing([0.33, 0.94, -0.2], 3, 2, 4)
  },
  glass(m) {
    m.block([-0.5, 0, -0.5], [0.5, 0.03, 0.5])
    m.block([-0.45, 0.03, -0.45], [0.45, 0.965, 0.45])
    m.block([-0.33, 0.965, -0.33], [0.33, 1, 0.33], undefined, THING)
  },
  crown(m) {
    m.walled(SQUARE, 0, 0.5)
    m.walled([-0.4, -0.4, 0.4, 0.4], 0.5, 0.78)
    m.walled([-0.29, -0.29, 0.29, 0.29], 0.78, 0.91)
    m.block([-0.17, 0.91, -0.17], [0.17, 0.95, 0.17])
    const tip: Place = [[0, 1.04, 0]]
    for (const [[ax, az], [bx, bz], n] of [[[-1, 1], [1, 1], [0, 0.5, 0.86]], [[1, 1], [1, -1], [0.86, 0.5, 0]], [[1, -1], [-1, -1], [0, 0.5, -0.86]], [[-1, -1], [-1, 1], [-0.86, 0.5, 0]]] as const)
      m.face([[[ax * 0.17, 0.95, az * 0.17]], [[bx * 0.17, 0.95, bz * 0.17]], tip], n, ROOF)
  },
}

/** One kind of house. What stands on its roof is left out where nobody would see it. */
export function mould(kind: Kind): BufferGeometry {
  const made = new Mould()
  MOULDS[kind](made)
  return made.build()
}

const flat = (a: Vector3, b: Vector3, c: Vector3) => b.clone().sub(a).cross(c.clone().sub(a)).normalize()

/** The house at the corner where the boulevard meets the avenue: a wedge with a rounded nose, cornices and a small dome over the nose. Metres, standing on y = 0, its nose at the middle and the rest towards -z. */
export function wedge(length: number, tall = 74, steps = 9): BufferGeometry {
  const m = new Mould()
  // right round from the far left corner over the nose to the far right one
  const plan = (out: number): [number, number][] => [
    [-length * 0.58 - out, -length - out],
    ...Array.from({ length: steps + 1 }, (_, i): [number, number] => {
      const a = Math.PI - (Math.PI * i) / steps
      return [Math.cos(a) * (5.5 + out), Math.sin(a) * (5.5 + out) - 2]
    }),
    [5.5 + out, -length - out],
  ]
  const ring = (y0: number, y1: number, out0: number, out1: number, part: number) => {
    const [low, high] = [plan(out0), plan(out1)]
    low.forEach((_, i) => {
      const j = (i + 1) % low.length
      const [a, b, c, d] = ([[low[i], y0], [low[j], y0], [high[j], y1], [high[i], y1]] as const).map(([[x, z], y]) => new Vector3(x, y, z))
      const n = flat(a, b, d).toArray()
      m.face([a, b, c, d].map(({ x, y, z }): Place => [[0, 0, 0], [x, y, z]]), n, part)
    })
  }
  const lid = (y: number, out: number, part: number) => {
    const round = plan(out)
    const middle: Place = [[0, 0, 0], [-8, y, -length * 0.6]]
    round.forEach(([x, z], i) => {
      const [bx, bz] = round[(i + 1) % round.length]
      m.face([middle, [[0, 0, 0], [x, y, z]], [[0, 0, 0], [bx, y, bz]]], [0, 1, 0], part)
    })
  }
  for (const [from, to] of [[0, 9], [10.2, 56], [57.4, tall - 9]]) ring(from, to, 0, 0, WALL)
  for (const [from, to, out] of [[9, 10.2, 1], [56, 57.4, 1.3], [tall - 9, tall - 7.4, 1.8]]) {
    ring(from, to, out * 0.4, out, WALL)
    lid(to, out, ROOF)
  }
  ring(tall - 7.4, tall, -0.6, -4, ROOF) // a steep roof, which ends in a flat one
  lid(tall, -4, ROOF)
  const dome = (i: number, k: number): Place => {
    const [a, b] = [(k / 10) * Math.PI * 2, (i / 4) * Math.PI / 2]
    return [[0, 0, 0], [Math.cos(a) * Math.cos(b) * 5, tall - 1 + Math.sin(b) * 7.5, Math.sin(a) * Math.cos(b) * 5 - 4]]
  }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) {
    const a = ((k + 0.5) / 10) * Math.PI * 2
    m.face([dome(i, k + 1), dome(i, k), dome(i + 1, k), dome(i + 1, k + 1)], [Math.cos(a) * 0.8, 0.2 + i * 0.2, Math.sin(a) * 0.8], GILT)
  }
  return m.build()
}

/** The slender pale tower: eight sides that step in twice, an open lantern of thin piers, and a gilded bud on top. Metres, on y = 0. */
export function spire(tall = 262): BufferGeometry {
  const m = new Mould()
  const point = (k: number, r: number, y: number): Place => {
    const a = ((k + 0.5) / 8) * Math.PI * 2
    return [[0, 0, 0], [Math.cos(a) * r, y * tall, Math.sin(a) * r]]
  }
  const drum = (y0: number, y1: number, r0: number, r1: number, part = WALL, lid = true) => {
    for (let k = 0; k < 8; k++) {
      const a = ((k + 1) / 8) * Math.PI * 2
      const lean = Math.max(0, (r0 - r1) / Math.max(0.01, (y1 - y0) * tall))
      m.face([point(k + 1, r0, y0), point(k, r0, y0), point(k, r1, y1), point(k + 1, r1, y1)], [Math.cos(a) / Math.hypot(1, lean), lean / Math.hypot(1, lean), Math.sin(a) / Math.hypot(1, lean)], part)
      if (lid) m.face([point(k + 1, r1, y1), point(k, r1, y1), [[0, 0, 0], [0, y1 * tall, 0]]], [0, 1, 0], ROOF)
    }
  }
  drum(0, 0.13, 27, 27)
  drum(0.13, 0.66, 15.5, 14.5)
  drum(0.66, 0.672, 16.5, 16.5)
  drum(0.672, 0.79, 12.6, 12)
  drum(0.79, 0.8, 13.6, 13.6)
  for (let k = 0; k < 8; k++) { // the lantern
    const a = ((k + 0.5) / 8) * Math.PI * 2
    const [x, z] = [Math.cos(a) * 10, Math.sin(a) * 10]
    m.block([0, 0, 0], [0, 0, 0], [x - 1, 0.8 * tall, z - 1, x + 1, 0.865 * tall, z + 1])
  }
  drum(0.8, 0.865, 6.5, 6.5)
  drum(0.865, 0.875, 12, 12)
  const bud = [[0.875, 10.4], [0.895, 11], [0.92, 9.2], [0.945, 5.4], [0.965, 2.1], [0.985, 1], [1.04, 0.15]]
  bud.slice(1).forEach(([y, r], i) => drum(bud[i][0], y, bud[i][1], r, GILT, false))
  return m.build()
}
