import { BoxGeometry, Color, Vector3 } from 'three'
import { chance, type Random } from './random'
import { type Shape, shapeOf, values } from './shape'

const [A, B, N] = [new Vector3(), new Vector3(), new Vector3()]

/** Triangles with a colour and a way to be lit at every corner: what stones, trees and people are made of here. */
export class Mould {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly index: number[] = []

  corner(at: Vector3, light: Vector3, { r, g, b }: Color) {
    this.position.push(at.x, at.y, at.z)
    this.normal.push(light.x, light.y, light.z)
    this.color.push(r, g, b)
    return this.position.length / 3 - 1
  }

  face(...corners: number[]) {
    for (let i = 2; i < corners.length; i++) this.index.push(corners[0], corners[i - 1], corners[i])
  }

  /** A round limb through some spots, each with its thickness. `tone` gives its colour along and around it. */
  limb(spots: readonly { at: Vector3; r: number }[], sides: number, tone: (along: number, round: number) => Color, rough: (along: number, round: number) => number = () => 1) {
    let before: number[] = []
    const side = new Vector3(1, 0, 0)
    spots.forEach(({ at, r }, i) => {
      A.copy(spots[Math.min(i + 1, spots.length - 1)].at).sub(spots[Math.max(0, i - 1)].at).normalize()
      side.addScaledVector(A, -side.dot(A))
      if (side.lengthSq() < 0.01) side.set(0, 0, 1).addScaledVector(A, -A.z)
      side.normalize()
      B.crossVectors(A, side)
      const ring = Array.from({ length: sides }, (_, j) => {
        const turn = j / sides * Math.PI * 2
        N.copy(side).multiplyScalar(Math.cos(turn)).addScaledVector(B, Math.sin(turn))
        return this.corner(at.clone().addScaledVector(N, r * rough(i, j)), N, tone(i, j))
      })
      if (i) ring.forEach((now, j) => {
        const next = (j + 1) % sides
        this.face(before[j], before[next], ring[next], now)
      })
      before = ring
    })
  }

  /** A stiff blade from its root to its tip, widest a third of the way along. */
  blade(root: Vector3, tip: Vector3, wide: number, light: Vector3, foot: Color, end: Color, whole = true) {
    A.copy(tip).sub(root)
    B.set(A.z, 0, -A.x)
    if (B.lengthSq() < 1e-6) B.set(1, 0, 0)
    B.normalize().multiplyScalar(wide / 2)
    N.copy(root).lerp(tip, whole ? 0.3 : 0)
    const sides = [N.clone().add(B), N.clone().sub(B)].map((at) => this.corner(at, light, foot))
    const point = this.corner(tip, light, end)
    this.face(sides[0], sides[1], point)
    if (whole) this.face(sides[1], sides[0], this.corner(root, light, foot))
  }

  build = (): Shape => shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3) }, this.index)
}

/** Noise that runs smoothly over a ball. */
const swell = (x: number, y: number, z: number, seed: number) => Math.sin(x * 1.7 + seed) * Math.sin(y * 2.1 + seed * 2.3) * Math.sin(z * 1.9 + seed * 0.7) + 0.5 * Math.sin(x * 3.9 + seed * 1.9 + y * 2) * Math.sin(z * 4.3 - y * 2.7 + seed)

/**
 * One weathered block of granite about its own middle, each axis from -1 to 1. Granite splits along joints that stand square to one another, and
 * then its corners are eaten round: so it is a worn box and no ball, with a few sides where a slab has come away, and a groove where the next joint runs.
 */
export function boulder(seed: number, fine: number, { square = 6, cuts = 6, rough = 0.045, grooves = 1, light = '#bba68f', dark = '#8d8276' } = {}): Shape {
  const random = chance(seed)
  const sides = Array.from({ length: cuts }, () => {
    const way = new Vector3(random() - 0.5, (random() - 0.3) * 0.8, random() - 0.5).normalize()
    return { way, off: 0.84 + random() * 0.26, soft: 0.02 + random() * 0.07 }
  })
  const split = Array.from({ length: grooves }, () => ({ y: (random() - 0.4) * 0.9, lean: (random() - 0.5) * 0.3, deep: 0.05 + random() * 0.05 }))
  const phase = random() * 20
  const taper = 0.02 + random() * 0.16
  const reach = ({ x, y, z }: Vector3) => {
    const up = 1 + taper * y
    let r = (Math.abs(x * up) ** square + Math.abs(y) ** square + Math.abs(z * up) ** square) ** (-1 / square)
    for (const { way, off, soft } of sides) {
      const near = way.x * x + way.y * y + way.z * z
      if (near < 0.15) continue
      const cut = off / near
      const h = Math.min(1, Math.max(0, 0.5 + (cut - r) / soft / 2))
      r = cut + (r - cut) * (1 - h) - soft * h * (1 - h) * 0.5
    }
    for (const { y: at, lean, deep } of split) r *= 1 - deep * Math.exp(-(((y * r - at - lean * x) / 0.055) ** 2))
    return Math.min(1.5, r) * (1 + rough * swell(x * 2, y * 2, z * 2, phase) + rough * 0.4 * swell(x * 6, y * 5, z * 6, phase + 3))
  }
  // a box cut finely, blown up to a ball: so its corners lie where those of the block do
  const ball = new BoxGeometry(2, 2, 2, fine, fine, fine).toNonIndexed().attributes.position
  const mould = new Mould()
  const known = new Map<string, number>()
  const [way, at, p, q, side, other] = Array.from({ length: 6 }, () => new Vector3())
  const [pale, grey, tone] = [new Color(light), new Color(dark), new Color()]
  const corners = Array.from({ length: ball.count }, (_, i) => {
    way.fromBufferAttribute(ball, i)
    way.set(Math.tan(way.x * 0.76), Math.tan(way.y * 0.76), Math.tan(way.z * 0.76)).normalize()
    const key = [way.x, way.y, way.z].map((value) => value.toFixed(4)).join()
    const found = known.get(key)
    if (found !== undefined) return found
    at.copy(way).multiplyScalar(reach(way))
    // the way it faces, from two spots beside it
    side.set(-way.z, 0, way.x)
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
    side.normalize()
    other.crossVectors(side, way)
    const step = 0.02
    p.copy(way).addScaledVector(side, step).normalize()
    p.multiplyScalar(reach(p)).sub(at)
    q.copy(way).addScaledVector(other, step).normalize()
    q.multiplyScalar(reach(q)).sub(at)
    const face = q.cross(p).normalize()
    if (face.dot(way) < 0) face.negate()
    tone.copy(grey).lerp(pale, Math.min(1, Math.max(0, 0.55 + 0.5 * swell(way.x * 1.4, way.y * 1.4, way.z * 1.4, phase + 4)))).multiplyScalar(0.62 + 0.38 * Math.min(1, Math.max(0, (at.y + 1) / 0.9)))
    const made = mould.corner(at, face, tone)
    known.set(key, made)
    return made
  })
  for (let i = 0; i < corners.length; i += 3) mould.face(corners[i], corners[i + 1], corners[i + 2])
  return mould.build()
}

/** A way out from a limb: round it by `turn`, and up by `rise`. */
export const outward = (turn: number, rise: number) => new Vector3(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise))
export const between = (random: Random, from: number, to: number) => from + random() * (to - from)
