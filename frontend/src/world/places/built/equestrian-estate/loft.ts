import { Color, Matrix4, Vector3 } from 'three'
import { shapeOf, values } from '../../kit/shape'

/** One ring of a limb: its middle, half its width and half its height, and from here on its colour. */
export type Ring = readonly [x: number, y: number, z: number, wide: number, high: number, colour?: string]
interface Look { sides?: number; /** Pieces between two rings. */ steps?: number; colour?: string; /** The way its width lies. */ side?: readonly [number, number, number]; /** Marks it, given how far along and how far round, a whole turn being 1 and the top 0.25. */ mark?: (along: number, round: number) => string | undefined }

const [T, S, U, P, Q, N] = Array.from({ length: 6 }, () => new Vector3())
const curve = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)

/** Living things: round limbs drawn through a few rings, smooth all over. */
export class Skin {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  /** Where whatever is drawn next stands. */
  place = new Matrix4()

  tube(rings: readonly Ring[], { sides = 8, steps = 2, colour = '#ffffff', side = [1, 0, 0], mark }: Look = {}) {
    const last = rings.length - 1
    const tones: Color[] = []
    for (const ring of rings) tones.push(ring[5] ? new Color(ring[5]) : tones[tones.length - 1] ?? new Color(colour))
    const many = last * steps
    const at = (n: number) => {
      const i = Math.min(last - 1, Math.floor(n / steps))
      const t = n / steps - i
      const ring = (k: number) => rings[Math.min(last, Math.max(0, k))]
      return { i, t, v: [0, 1, 2, 3, 4].map((k) => curve(ring(i - 1)[k] as number, ring(i)[k] as number, ring(i + 1)[k] as number, ring(i + 2)[k] as number, t)) }
    }
    const grid = Array.from({ length: many + 1 }, (_, n) => {
      const { i, t, v: [x, y, z, w, h] } = at(n)
      const [before, after] = [at(Math.max(0, n - 0.25)).v, at(Math.min(many, n + 0.25)).v]
      T.set(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize()
      S.set(...side)
      if (Math.abs(S.dot(T)) > 0.92) S.set(0, 0, 1)
      S.addScaledVector(T, -S.dot(T)).normalize()
      U.crossVectors(T, S)
      const tone = tones[i].clone().lerp(tones[i + 1], t)
      return Array.from({ length: sides }, (_, k) => {
        const a = k / sides * Math.PI * 2
        const marked = mark?.(n / many, k / sides)
        return { at: new Vector3(x, y, z).addScaledVector(S, Math.cos(a) * Math.max(0.002, w)).addScaledVector(U, Math.sin(a) * Math.max(0.002, h)), out: new Vector3().addScaledVector(S, Math.cos(a) / Math.max(0.01, w)).addScaledVector(U, Math.sin(a) / Math.max(0.01, h)).normalize(), tone: marked ? new Color(marked) : tone }
      })
    })
    const light = grid.map((row, n) => row.map(({ out }, k) => {
      P.copy(grid[Math.min(many, n + 1)][k].at).sub(grid[Math.max(0, n - 1)][k].at)
      Q.copy(row[(k + 1) % sides].at).sub(row[(k + sides - 1) % sides].at)
      N.crossVectors(P, Q).normalize()
      if (N.dot(out) < 0) N.negate()
      return N.lengthSq() > 0.5 ? N.clone() : out
    }))
    const put = (n: number, k: number, to?: Vector3) => this.corner(grid[n][k].at, to ?? light[n][k], grid[n][k].tone)
    for (let n = 0; n < many; n++) for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides
      for (const [m, q] of [[n, k], [n, j], [n + 1, j], [n, k], [n + 1, j], [n + 1, k]]) put(m, q)
    }
    for (const n of [0, many]) { // its two ends
      const out = grid[n][0].at.clone().sub(grid[n ? n - 1 : 1][0].at).normalize()
      for (let k = 1; k + 1 < sides; k++) for (const q of n ? [0, k, k + 1] : [0, k + 1, k]) put(n, q, out)
    }
  }

  /** A ball, drawn out as one likes. */
  ball(x: number, y: number, z: number, wide: number, high: number, deep: number, colour: string, sides = 8) {
    const rows = sides > 6 ? 5 : 4
    this.tube(Array.from({ length: rows + 1 }, (_, i): Ring => {
      const a = i / rows * Math.PI
      return [x, y - Math.cos(a) * high, z, Math.sin(a) * wide, Math.sin(a) * deep]
    }), { sides, steps: 1, colour })
  }

  /** A thin sheet with two faces: a mane, a rug's edge, a coat's tail. */
  sheet(a: readonly Vector3[], b: readonly Vector3[], colour: string) {
    const tone = new Color(colour)
    for (let i = 0; i + 1 < a.length; i++) for (const back of [false, true]) {
      const four = [a[i], a[i + 1], b[i + 1], b[i]]
      N.crossVectors(P.copy(four[1]).sub(four[0]), Q.copy(four[3]).sub(four[0])).normalize()
      const out = back ? N.clone().negate() : N.clone()
      for (const k of back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) this.corner(four[k], out, tone)
    }
  }

  private corner(at: Vector3, light: Vector3, { r, g, b }: Color) {
    const point = at.clone().applyMatrix4(this.place)
    const way = light.clone().transformDirection(this.place)
    this.position.push(point.x, point.y, point.z)
    this.normal.push(way.x, way.y, way.z)
    this.color.push(r, g, b)
  }

  shape() {
    return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), metres: values(this.position.flatMap((value, i) => (i % 3 === 1 ? [] : [value])), 2) })
  }
}
