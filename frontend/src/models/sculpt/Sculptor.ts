import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three'
import type { Finish } from './finish'

/** Merges every part of a model into one geometry whose vertices carry their own material values. */
export class Sculptor {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly colours: number[] = []
  private readonly surfaces: number[] = []
  private readonly indices: number[] = []

  vertex(position: Vector3, normal: Vector3, finish: Finish, glow = finish.glow): number {
    this.positions.push(position.x, position.y, position.z)
    this.normals.push(normal.x, normal.y, normal.z)
    this.colours.push(finish.colour.r, finish.colour.g, finish.colour.b)
    this.surfaces.push(finish.roughness, finish.metalness, glow, finish.pattern)
    return this.positions.length / 3 - 1
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c)
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d)
  }

  /** Adds an existing three.js geometry. */
  add(geometry: BufferGeometry, finish: Finish, matrix = new Matrix4()): void {
    const source = geometry.clone().applyMatrix4(matrix)
    const position = source.getAttribute('position')
    const normal = source.getAttribute('normal')
    const first = this.positions.length / 3
    const p = new Vector3()
    const n = new Vector3()
    for (let i = 0; i < position.count; i++) {
      this.vertex(p.fromBufferAttribute(position, i), n.fromBufferAttribute(normal, i), finish)
    }
    const index = source.getIndex()
    const count = index ? index.count : position.count
    for (let i = 0; i < count; i++) this.indices.push(first + (index ? index.getX(i) : i))
  }

  /** Copies another sculpture in, moved into place. */
  append(other: Sculptor, matrix: Matrix4): void {
    const first = this.positions.length / 3
    const v = new Vector3()
    for (let i = 0; i < other.positions.length; i += 3) {
      this.positions.push(...v.fromArray(other.positions, i).applyMatrix4(matrix).toArray())
      this.normals.push(...v.fromArray(other.normals, i).transformDirection(matrix).toArray())
    }
    for (const value of other.colours) this.colours.push(value)
    for (const value of other.surfaces) this.surfaces.push(value)
    for (const index of other.indices) this.indices.push(first + index)
  }

  get isEmpty(): boolean {
    return this.indices.length === 0
  }

  /** What has been sculpted so far, for looking at without welding it into a geometry first: three numbers to a point, and three points to a triangle. */
  get soFar(): { points: readonly number[]; corners: readonly number[] } {
    return { points: this.positions, corners: this.indices }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colours), 3))
    geometry.setAttribute('surface', new BufferAttribute(new Float32Array(this.surfaces), 4))
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    return geometry
  }
}
