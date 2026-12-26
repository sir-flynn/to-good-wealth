import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

const SIGNS = [-1, 1] as const

/** A box with softened edges in 44 triangles: flat faces keep their own normals and the narrow chamfers blend between them. */
export function block(size: readonly [number, number, number], radius: number): BufferGeometry {
  const half = size.map((s) => s / 2)
  const positions: number[] = []
  const normals: number[] = []

  // The corner of the box nearest `signs`, as it sits on the face that looks along `axis`.
  const corner = (axis: number, signs: readonly number[]) => ({
    position: new Vector3().fromArray(signs.map((s, i) => s * (half[i] - (i === axis ? 0 : radius)))),
    normal: new Vector3().setComponent(axis, signs[axis]),
  })
  type Corner = ReturnType<typeof corner>
  const triangle = (a: Corner, b: Corner, c: Corner) => {
    const facing = b.position.clone().sub(a.position).cross(c.position.clone().sub(a.position))
    const outward = a.normal.clone().add(b.normal).add(c.normal)
    for (const v of facing.dot(outward) > 0 ? [a, b, c] : [a, c, b]) {
      positions.push(...v.position)
      normals.push(...v.normal)
    }
  }
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner) => { triangle(a, b, c); triangle(c, b, d) }
  const signs = (axis: number, along: number, next: number, u: number, v: number) => {
    const s = [0, 0, 0]
    s[axis] = along
    s[next] = u
    s[3 - axis - next] = v
    return s
  }

  for (let axis = 0; axis < 3; axis++) {
    const next = (axis + 1) % 3
    for (const u of SIGNS) {
      const face = (v: number, w: number) => corner(axis, signs(axis, u, next, v, w))
      quad(face(-1, -1), face(1, -1), face(-1, 1), face(1, 1))
      for (const v of SIGNS) {
        const edge = (on: number, w: number) => corner(on, signs(axis, u, next, v, w))
        quad(edge(axis, -1), edge(next, -1), edge(axis, 1), edge(next, 1))
      }
    }
  }
  for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) {
    triangle(corner(0, [x, y, z]), corner(1, [x, y, z]), corner(2, [x, y, z]))
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geometry
}
