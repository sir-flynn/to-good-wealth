import { BufferAttribute, BufferGeometry } from 'three'

/** What a part of the far shore is made of, read by its shader. */
export const SHORE = { land: 0, wall: 1, foliage: 2, window: 3 } as const
export type ShoreKind = (typeof SHORE)[keyof typeof SHORE]

type Point = readonly [across: number, up: number]
type Corner = readonly [x: number, y: number, z: number]

/** Collects flat-shaded triangles for the far shore. */
export class ShoreShapes {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly kinds: number[] = []

  vertex([x, y, z]: Corner, [nx, ny, nz]: Corner, kind: ShoreKind): void {
    this.positions.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.kinds.push(kind)
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3))
    geometry.setAttribute('kind', new BufferAttribute(new Float32Array(this.kinds), 1))
    return geometry
  }
}

/** Draws upright shapes that face the terrace from one spot on the shore: `across` runs to the right, `up` from the ground. */
export function standing(shapes: ShoreShapes, bearing: number, distance: number, ground: number) {
  const right = [Math.cos(bearing), Math.sin(bearing)]
  const inwards: Corner = [-Math.sin(bearing), 0, Math.cos(bearing)]
  const at = (across: number, up: number, nearer: number): Corner =>
    [-inwards[0] * (distance - nearer) + right[0] * across, ground + up, -inwards[2] * (distance - nearer) + right[1] * across]
  const triangle = (points: readonly [Point, Point, Point], kind: ShoreKind, nearer: number) => {
    const [a, b, c] = points
    const clockwise = (b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0])
    for (const [across, up] of clockwise ? [a, c, b] : points) shapes.vertex(at(across, up, nearer), inwards, kind)
  }
  return {
    triangle,
    panel(x0: number, x1: number, y0: number, y1: number, kind: ShoreKind, nearer = 0) {
      triangle([[x0, y0], [x1, y0], [x1, y1]], kind, nearer)
      triangle([[x0, y0], [x1, y1], [x0, y1]], kind, nearer)
    },
  }
}
