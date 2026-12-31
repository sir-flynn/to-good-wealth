import { type BufferGeometry, type Color, CylinderGeometry, Vector3 } from 'three'
import { chance } from '../random'
import { shapeOf, type Shape, values } from '../shape'
import { COLUMNS, ROWS } from './leafSheet'

const [X, Y, F, POINT, NORMAL] = Array.from({ length: 5 }, () => new Vector3())
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const

/** A plant as it is put together: flat sprays of leaves over solid, darker shapes. */
export class Plant {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly uv: number[] = []

  corner(at: Vector3, light: Vector3, { r, g, b }: Color, u: number, v: number) {
    this.position.push(at.x, at.y, at.z)
    this.normal.push(light.x, light.y, light.z)
    this.color.push(r, g, b)
    this.uv.push(u, v)
  }

  /** A flat spray: its middle, the way it faces, the way its light falls, its size, a turn about its own middle, its drawing and its colour. */
  spray(at: Vector3, face: Vector3, light: Vector3, w: number, h: number, spin: number, cell: number, colour: Color) {
    F.copy(face).normalize()
    X.set(-F.z, 0, F.x)
    if (X.lengthSq() < 0.01) X.set(1, 0, 0)
    X.normalize()
    Y.crossVectors(F, X).normalize()
    const [c, s, edge] = [Math.cos(spin), Math.sin(spin), 0.008]
    const [column, row] = [cell % COLUMNS, Math.floor(cell / COLUMNS)]
    const across = [(column + edge) / COLUMNS, (column + 1 - edge) / COLUMNS]
    const up = [1 - (row + 1 - edge) / ROWS, 1 - (row + edge) / ROWS]
    for (const [i, j] of CORNERS) {
      const [a, b] = [i * w / 2, j * h / 2]
      POINT.copy(at).addScaledVector(X, a * c - b * s).addScaledVector(Y, a * s + b * c)
      this.corner(POINT, light, colour, across[i > 0 ? 1 : 0], up[j > 0 ? 1 : 0])
    }
  }

  /** A solid shape clothed in leaves or bark. `tone` gives the colour at a point, and `light` the way its light falls there. */
  solid(shape: BufferGeometry, cell: number, tone: (at: Vector3) => Color, light?: (at: Vector3) => Vector3, share = 0.62) {
    const { position, normal } = (shape.index ? shape.toNonIndexed() : shape).attributes
    const random = chance(position.count)
    const inCell = [[0, 0], [share, 0], [share / 2, share]]
    const at = new Vector3()
    for (let i = 0; i < position.count; i += 3) {
      const [u, v] = [random() * (1 - share), random() * (1 - share)]
      inCell.forEach(([du, dv], k) => {
        at.fromBufferAttribute(position, i + k)
        const colour = tone(at)
        const falls = light ? light(at) : NORMAL.fromBufferAttribute(normal, i + k)
        this.corner(at, falls, colour, (cell % COLUMNS + 0.02 + (u + du) * 0.96) / COLUMNS, 1 - (Math.floor(cell / COLUMNS) + 0.02 + (v + dv) * 0.96) / ROWS)
      })
    }
  }

  trunk(foot: number, top: number, h: number, colour: Color, cell: number, sides: number) {
    this.solid(new CylinderGeometry(top, foot, h, sides, 1, true).translate(0, h / 2, 0), cell, () => colour, undefined, 0.5)
  }

  /** Finished, and a unit high. */
  build(tall: number): Shape {
    return shapeOf({
      position: values(this.position.map((value, i) => (i % 3 === 1 ? value / tall : value)), 3), normal: values(this.normal, 3), color: values(this.color, 3), uv: values(this.uv, 2),
    })
  }
}
