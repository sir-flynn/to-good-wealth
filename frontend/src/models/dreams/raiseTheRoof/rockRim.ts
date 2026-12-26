import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from '../../sculpt/finish'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facing, placer } from '../../kit/placing/placer'
import { hillTop, rawTuff, shade } from './tuff'

const FLOOR = 0.09
const OUTER = 1.42
const INNER = 1.06

/** Walks round the pit from the front of the left side, along the back, to the front of the right side. */
function station(t: number): { outer: Vector3; inner: Vector3; height: number } {
  const u = t * 3
  const front = 1.3
  let outer: Vector3
  let inner: Vector3
  if (u < 1) {
    outer = new Vector3(-OUTER, 0, front + (-OUTER - front) * u)
    inner = new Vector3(-INNER, 0, front + (-INNER - 0.04 - front) * u)
  } else if (u < 2) {
    outer = new Vector3(-OUTER + (u - 1) * 2 * OUTER, 0, -OUTER)
    inner = new Vector3(-INNER + (u - 1) * 2 * INNER, 0, -INNER - 0.04)
  } else {
    outer = new Vector3(OUTER, 0, -OUTER + (front + OUTER) * (u - 2))
    inner = new Vector3(INNER, 0, -INNER - 0.04 + (front + INNER + 0.04) * (u - 2))
  }
  // the hillside falls towards the front, which is cut away so the church can be seen from roof to steps
  const back = (front - outer.z) / (front + OUTER)
  return { outer, inner, height: 0.13 + 0.89 * Math.min(1, back * 1.12) ** 1.7 }
}

/** Joins the stations between two of their points. */
function skin(s: Sculptor, rows: readonly (readonly Vector3[])[], from: number, to: number, finish: Finish): void {
  const points: number[] = []
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = from; k < to; k++) {
      const [a, b, c, d] = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]]
      for (const p of [a, b, c, a, c, d]) points.push(p.x, p.y, p.z)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  geometry.computeVertexNormals()
  s.add(toCreasedNormals(geometry, 0.55), finish)
}

/** The hill the church was cut from: rough on top, sheer on the inside where it was quarried away. */
export function rockRim(s: Sculptor, high: boolean): void {
  const random = seeded(83)
  const count = high ? 66 : 30
  const rough = (size: number) => (random() - 0.5) * size
  const rows = Array.from({ length: count + 1 }, (_, i) => {
    const { outer, inner, height } = station(i / count)
    const across = (k: number, y: number, jitter: number) => {
      const p = outer.clone().lerp(inner, k)
      return new Vector3(p.x + rough(jitter), y, p.z + rough(jitter))
    }
    return [
      across(0, FLOOR, 0), across(0, height * 0.55, 0), across(0, height - 0.03, 0),
      across(0.12, height + rough(0.03), 0), across(0.4, height + 0.03 + rough(0.07), 0.03), across(0.7, height + 0.01 + rough(0.07), 0.03),
      across(0.96, height - 0.03 + rough(0.04), 0.03), across(1.02, height * 0.68, 0.05), across(1.03, height * 0.36, 0.05), across(1.06, FLOOR, 0.04),
    ]
  })
  skin(s, rows, 0, 2, rawTuff)
  skin(s, rows, 2, 6, hillTop)
  skin(s, rows, 6, 9, rawTuff)

  // hermits' cells cut into the pit walls
  const back = placer(s, 0, facing(0, -INNER - 0.06, 0))
  for (const [x, y] of [[-0.86, 0.5], [0.84, 0.3], [0.9, 0.66], [-0.8, 0.1]]) back([x - 0.05, x + 0.05], [y, y + 0.12], [-0.02, 0.035], shade)
  for (const side of [-1, 1]) {
    const wall = placer(s, 0, facing(side * (INNER - 0.005), -0.6, (-side * Math.PI) / 2))
    for (const [x, y] of [[side * 0.32, 0.12], [side * -0.12, 0.42]]) wall([x - 0.05, x + 0.05], [y, y + 0.12], [-0.03, 0.025], shade)
  }
}
