import { type Color, Vector3 } from 'three'
import { ballOf, type Collector, type Placing } from '../../kit/parts'
import { type Shape, shapeOf, values } from '../../kit/shape'
import { tone } from './Clay'
import { CELL } from './measures'

/** How the sheet of leaves is laid out: see sheet.ts. */
const [ACROSS, UP, EDGE] = [4, 2, 0.006]

/** What is set down by the thousand, each a strip one unit long and one to either side: how much darker it is at its foot, how far its end moves in the air, and for a frond how it arches. */
const KINDS = {
  beard: { cell: CELL.beard, pieces: 2, hangs: true, foot: '#8f8f8f', loose: 0.05, arch: 0.06 },
  string: { cell: CELL.string, pieces: 2, hangs: true, foot: '#9a9a9a', loose: 0.07, arch: -0.05 },
  nap: { cell: CELL.fur, pieces: 1, hangs: false, foot: '#7c7c7c', loose: 0, arch: 0 },
  maple: { cell: CELL.maple, pieces: 1, hangs: false, foot: '#dadada', loose: 0.03, arch: 0 },
  frond: { cell: CELL.fern, pieces: 2, hangs: false, foot: '#8a8a8a', loose: 0.006, arch: 1 },
} as const
export type Kind = keyof typeof KINDS

/** Leaves, fronds and hanging moss: strips cut out of the sheet. */
export class Cards {
  private position: number[] = []
  private normal: number[] = []
  private color: number[] = []
  private uv: number[] = []
  private sway: number[] = []
  private index: number[] = []
  private readonly many = new Map<Kind, { matrices: number[]; colours: number[] }>()

  /** One of a kind: where it begins, half its width, all its length, the way its light falls, and its colour. A frond arches the way of its light, as far as that is long. */
  put(kind: Kind, at: Vector3, side: Vector3, along: Vector3, light: Vector3, { r, g, b }: Color) {
    const some = this.many.get(kind) ?? { matrices: [], colours: [] }
    some.matrices.push(side.x, side.y, side.z, 0, along.x, along.y, along.z, 0, light.x, light.y, light.z, 0, at.x, at.y, at.z, 1)
    some.colours.push(r, g, b)
    this.many.set(kind, some)
  }

  /** A strip along a line of points, `side` being half its width, for shapes that are made once and set down often. The sheet's cell runs up it from its first point, or down for what hangs. */
  strip(cell: number, line: readonly Vector3[], side: Vector3, light: Vector3, [from, to]: readonly [Color, Color], { hangs = false, loose = 0, flip = false } = {}) {
    const first = this.position.length / 3
    const last = line.length - 1
    const [column, row] = [cell % ACROSS, Math.floor(cell / ACROSS)]
    line.forEach(({ x, y, z }, i) => {
      const t = i / last
      const { r, g, b } = from.clone().lerp(to, t)
      for (const k of [-1, 1]) {
        this.position.push(x + side.x * k, y + side.y * k, z + side.z * k)
        this.normal.push(light.x, light.y, light.z)
        this.color.push(r, g, b)
        this.uv.push((column + EDGE + ((k > 0) !== flip ? 1 : 0) * (1 - 2 * EDGE)) / ACROSS, (row + EDGE + (hangs ? 1 - t : t) * (1 - 2 * EDGE)) / UP)
        this.sway.push(loose * t)
      }
    })
    for (let i = 0; i < last; i++) {
      const a = first + i * 2
      this.index.push(a, a + 1, a + 3, a, a + 3, a + 2)
    }
  }

  shape(): Shape {
    return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), uv: values(this.uv, 2), sway: values(this.sway, 1) }, this.index)
  }

  raise(to: Collector, name: string, more: Partial<Placing> = {}) {
    const about = { frame: 'building', finish: 'foliage', receives: true, ...more } as const
    for (const [kind, { matrices, colours }] of this.many) {
      const shape = to.shape(`one ${kind}`, () => one(kind))
      const crowd = { count: colours.length / 3, matrices: Float32Array.from(matrices), colours: Float32Array.from(colours) }
      to.model.parts.push({ ...about, name: `forest ${name} ${kind}`, shape, crowd, ball: ballOf(to.model.shapes[shape], crowd) })
    }
  }
}

function one(kind: Kind): Shape {
  const { cell, pieces, hangs, foot, loose, arch } = KINDS[kind]
  const cards = new Cards()
  const line = Array.from({ length: pieces + 1 }, (_, i) => { const t = i / pieces; return new Vector3(0, t, arch * (t - (arch === 1 ? 0.97 : 1) * t * t)) })
  cards.strip(cell, line, new Vector3(1, 0, 0), new Vector3(0, 0, 1), [tone(foot), tone('#ffffff')], { hangs, loose })
  return cards.shape()
}
