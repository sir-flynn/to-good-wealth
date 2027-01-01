import { Matrix4, Vector3 } from 'three'
import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'

/** A point of a surface, by how far across it and along it. */
export type Surface = (a: number, b: number) => readonly [x: number, y: number, z: number]
type Tone = string | ((a: number, b: number) => string)
interface Sheet { flip?: boolean; /** Where its pattern lies, in metres. */ metres?: (a: number, b: number) => Spot; from?: readonly [number, number]; to?: readonly [number, number] }

const SMALL = 1e-3

/** Draws in axes of its own: aircraft, people and furniture, which stand at any angle and are mostly round. x is to the left of whoever faces z. */
export class Pencil {
  constructor(readonly k: Faces, readonly place = new Matrix4()) {}

  /** The same, in axes that are moved and turned within these. */
  within(x: number, y: number, z: number, turn = 0, lean = 0, size = 1) {
    return new Pencil(this.k, this.place.clone().multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(lean)).multiply(new Matrix4().makeScale(size, size, size)))
  }

  private point([x, y, z]: Point): Point {
    const { elements: e } = this.place
    return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]
  }

  quad(finish: string, a: Point, b: Point, c: Point, d: Point, colour: string, metres?: readonly Spot[]) {
    this.k.quad(finish, this.point(a), this.point(b), this.point(c), this.point(d), colour, metres)
  }

  tri(finish: string, a: Point, b: Point, c: Point, colour: string) {
    this.k.tri(finish, this.point(a), this.point(b), this.point(c), colour)
  }

  /** A curved surface, lit as one. It faces the way a x b does. */
  sheet(finish: string, across: number, along: number, at: Surface, colour: Tone, { flip = false, metres, from = [0, 0], to = [1, 1] }: Sheet = {}) {
    const [A, B, normal] = [new Vector3(), new Vector3(), new Vector3()]
    const side = (i: number, j: number) => [from[0] + (to[0] - from[0]) * i / across, from[1] + (to[1] - from[1]) * j / along] as const
    const facing = (a: number, b: number): Point => {
      // a little inside where the surface ends in a point
      const [p, q] = [Math.min(Math.max(a, from[0] + SMALL), to[0] - SMALL), Math.min(Math.max(b, from[1] + SMALL * 3), to[1] - SMALL * 3)]
      A.set(...at(p + SMALL, q)).sub(B.set(...at(p - SMALL, q)))
      normal.set(...at(p, q + SMALL)).sub(B.set(...at(p, q - SMALL)))
      A.cross(normal).transformDirection(this.place)
      return flip ? [-A.x, -A.y, -A.z] : [A.x, A.y, A.z]
    }
    const spots = Array.from({ length: across + 1 }, (_, i) => Array.from({ length: along + 1 }, (_, j) => {
      const [a, b] = side(i, j)
      return { at: this.point(at(a, b)), facing: facing(a, b), metres: metres?.(a, b) ?? [a, b] as const }
    }))
    for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
      const four = [spots[i][j], spots[i + 1][j], spots[i + 1][j + 1], spots[i][j + 1]]
      if (flip) four.reverse()
      const [a, b] = side(i + 0.5, j + 0.5)
      const [p, q, r, s] = four.map((each) => each.at)
      const tone = typeof colour === 'string' ? colour : colour(a, b)
      const same = (m: Point, n: Point) => Math.hypot(m[0] - n[0], m[1] - n[1], m[2] - n[2]) < 1e-4
      // where two corners fall together the face has three: a quad takes its slant from its first corner, which has to be one of the others
      const turned = same(p, q) ? [2, 3, 0, 1] : same(p, s) ? [1, 2, 3, 0] : [0, 1, 2, 3]
      const pick = <T>(list: readonly T[]) => turned.map((n) => list[n])
      const [w, x, y, z] = pick([p, q, r, s])
      this.k.quad(finish, w, x, y, z, tone, pick(four.map((each) => each.metres)), pick(four.map((each) => each.facing)))
    }
  }

  /** Something turned about a line from one point to another: radius and how far along, in metres. */
  turned(finish: string, a: Point, b: Point, profile: readonly (readonly [radius: number, along: number])[], colour: Tone, sides = 12) {
    const way = new Vector3(...b).sub(new Vector3(...a)).normalize()
    const p = Math.abs(way.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
    const q = new Vector3().crossVectors(way, p).normalize()
    p.crossVectors(q, way)
    for (let i = 1; i < profile.length; i++) {
      const [[r0, s0], [r1, s1]] = [profile[i - 1], profile[i]]
      this.sheet(finish, sides, 1, (t, h) => {
        const [r, s, c, n] = [r0 + (r1 - r0) * h, s0 + (s1 - s0) * h, Math.cos(t * Math.PI * 2), Math.sin(t * Math.PI * 2)]
        return [a[0] + way.x * s + (p.x * c + q.x * n) * r, a[1] + way.y * s + (p.y * c + q.y * n) * r, a[2] + way.z * s + (p.z * c + q.z * n) * r]
      }, colour, { metres: (t, h) => [t * Math.PI * 2 * Math.max(r0, r1), s0 + (s1 - s0) * h] })
    }
  }

  /** A limb, a hose, a rail: a rod through a few points, bent evenly, each with a thickness of its own. */
  tube(finish: string, points: readonly Point[], radii: readonly number[], colour: Tone, sides = 8, pieces = 3) {
    const last = points.length - 1
    const of = (t: number, k: 0 | 1 | 2) => {
      const i = Math.min(last - 1, Math.floor(t))
      const f = t - i
      const [p, q, r, s] = [points[Math.max(0, i - 1)][k], points[i][k], points[i + 1][k], points[Math.min(last, i + 2)][k]]
      return 0.5 * (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f ** 3)
    }
    const [way, aside, ahead] = [new Vector3(), new Vector3(), new Vector3()]
    this.sheet(finish, sides, last * pieces, (a, b) => {
      const t = Math.min(last - 1e-4, b * last)
      way.set(of(t + 1e-4, 0) - of(t, 0), of(t + 1e-4, 1) - of(t, 1), of(t + 1e-4, 2) - of(t, 2)).normalize()
      aside.set(1, 0, 0)
      if (Math.abs(way.x) > 0.9) aside.set(0, 0, 1)
      ahead.crossVectors(way, aside).normalize()
      aside.crossVectors(ahead, way)
      const i = Math.min(last - 1, Math.floor(t))
      const r = mix(radii[i], radii[i + 1], t - i)
      const [c, n] = [Math.cos(a * Math.PI * 2) * r, Math.sin(a * Math.PI * 2) * r]
      return [of(t, 0) + aside.x * c + ahead.x * n, of(t, 1) + aside.y * c + ahead.y * n, of(t, 2) + aside.z * c + ahead.z * n]
    }, colour)
  }

  bar(finish: string, a: Point, b: Point, radius: number, colour: string, sides = 5) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    this.turned(finish, a, b, [[radius, 0], [radius, long]], colour, sides)
  }

  box(finish: string, [x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string, skip = 'b') {
    const side = (a: Point, b: Point, c: Point, d: Point) => this.quad(finish, a, b, c, d, colour)
    side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    if (!skip.includes('t')) side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    if (!skip.includes('b')) side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }

  /** A cushion, a case, a loaf: a box with all its edges rounded, `soft` of 0.2 for a case and 0.6 for a pillow. */
  soft(finish: string, [x0, y0, z0]: Point, [x1, y1, z1]: Point, colour: string, soft = 0.3, fine = 8) {
    const [cx, cy, cz] = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]
    const power = (value: number) => Math.sign(value) * Math.abs(value) ** soft
    this.sheet(finish, fine * 2, fine, (a, b) => {
      const [t, h] = [a * Math.PI * 2, b * Math.PI]
      const out = power(Math.sin(h))
      return [cx + (x1 - x0) / 2 * out * power(Math.sin(t)), cy - (y1 - y0) / 2 * power(Math.cos(h)), cz + (z1 - z0) / 2 * out * power(Math.cos(t))]
    }, colour)
  }
}

/** A pencil that stands on the ground plan, turned about the vertical. */
export const standing = (k: Faces, [u, v]: Spot, y = 0, turn = 0, size = 1) => new Pencil(k).within(u, y, v, turn, 0, size)
/** The turn that makes something's z point in a true direction. */
export const facing = (bearing: number) => Math.atan2(Math.cos((bearing - 35) * Math.PI / 180), Math.sin((bearing - 35) * Math.PI / 180))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Blades that lean out from one root, up to a metre high. */
export function tuft(blades: number) {
  const own = chance(blades)
  const [position, normal]: number[][] = [[], []]
  for (let i = 0; i < blades; i++) {
    const [turn, lean, high, wide] = [own() * 6.3, 0.1 + own() * 0.5, 0.55 + own() * 0.5, 0.035 + own() * 0.03]
    const [x, z, r] = [Math.sin(turn), Math.cos(turn), own() * 0.3]
    position.push(x * r - z * wide, 0, z * r + x * wide, x * r + z * wide, 0, z * r - x * wide, x * (r + lean), high, z * (r + lean))
    for (let n = 0; n < 3; n++) normal.push(x * 0.3, 0.95, z * 0.3)
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3) })
}
