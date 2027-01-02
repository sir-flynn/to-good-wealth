import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three'
import type { Profile } from '../../../models/kit/turned/crisp'

/** Everything of clear glass in one shape. `edge` is how near the rim of a pane a point is, or below zero for a drinking glass. */
export class Panes {
  private readonly points: number[] = []
  private readonly normals: number[] = []
  private readonly edges: number[] = []
  private readonly index: number[] = []

  private point(p: Vector3, n: Vector3, edge: number) {
    this.points.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    this.edges.push(edge)
    return this.edges.length - 1
  }

  /** A flat pane from a corner along two of its sides. */
  pane(corner: Vector3, u: Vector3, v: Vector3, rim = 0.09) {
    const n = new Vector3().crossVectors(u, v).normalize()
    const [ru, rv] = [rim / u.length(), rim / v.length()]
    const ring = (a: number, b: number, edge: number) => [[a, b], [1 - a, b], [1 - a, 1 - b], [a, 1 - b]].map(([s, t]) => this.point(corner.clone().addScaledVector(u, s).addScaledVector(v, t), n, edge))
    const [outer, inner] = [ring(0, 0, 1), ring(ru, rv, 0)]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.index.push(outer[i], outer[j], inner[j], outer[i], inner[j], inner[i])
    }
    this.index.push(inner[0], inner[1], inner[2], inner[0], inner[2], inner[3])
  }

  /** A glass to drink from, turned on a lathe: [radius, height] from the foot up. */
  turned(profile: Profile, sides: number, at: Matrix4) {
    const first = this.edges.length
    profile.forEach(([r, y], i) => {
      const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]]
      for (let k = 0; k < sides; k++) {
        const turn = (k / sides) * Math.PI * 2
        const n = new Vector3(Math.sin(turn) * (b[1] - a[1]), a[0] - b[0], Math.cos(turn) * (b[1] - a[1]))
        this.point(new Vector3(Math.sin(turn) * r, y, Math.cos(turn) * r).applyMatrix4(at), n.lengthSq() < 1e-9 ? n.set(0, 1, 0) : n.transformDirection(at), -1)
      }
    })
    for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < sides; k++) {
      const [a, b] = [first + i * sides + k, first + i * sides + ((k + 1) % sides)]
      this.index.push(a, b, b + sides, a, b + sides, a + sides)
    }
  }

  build(): BufferGeometry {
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(new Float32Array(this.points), 3))
    shape.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3))
    shape.setAttribute('edge', new BufferAttribute(new Float32Array(this.edges), 1))
    shape.setIndex(this.index)
    return shape
  }
}
