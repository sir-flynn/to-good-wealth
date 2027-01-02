import { Color, PlaneGeometry, SphereGeometry, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Collector } from '../../kit/parts'
import { fromGeometry } from '../../kit/shape'
import { rockAt } from './land'
import { EAVES, type Fine, GABLE, MAST, RIDGE, SPAN } from './measures'
import { noise } from '../../kit/noise'

const [FRESH, BOARD, BRONZE, IRON] = ['#c49d72', '#ad8360', '#6b4b30', '#3b342f']
const UP = new Vector3(0, 1, 0)
const shade = (hex: string, by: number) => `#${new Color(hex).multiplyScalar(by).getHexString()}`

/** A squared beam from one point to another, `high` measured upwards across it, and its top along its line. */
export function beam(k: Kit, a: Point, b: Point, wide: number, high: number, colour: string, finish = 'timber') {
  const [from, to] = [new Vector3(...a), new Vector3(...b)]
  const way = to.clone().sub(from).normalize()
  const side = new Vector3().crossVectors(way, UP)
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0)
  side.normalize().multiplyScalar(wide / 2)
  const down = new Vector3().crossVectors(side, way).normalize().multiplyScalar(-high)
  if (down.y > 0) down.negate()
  const long = from.distanceTo(to)
  const at = (end: number, s: number, d: number): Point => {
    const p = (end ? to : from).clone().addScaledVector(side, s).addScaledVector(down, d)
    return [p.x, p.y, p.z]
  }
  const own = noise(a[0] * 3.1, a[1], a[2] * 3.1) * 40
  const along = (y0: number, y1: number): [number, number][] => [[own, y0 + own], [own + long, y0 + own], [own + long, y1 + own], [own, y1 + own]]
  k.quad(finish, at(0, 1, 1), at(1, 1, 1), at(1, 1, 0), at(0, 1, 0), colour, along(0, high))
  k.quad(finish, at(1, -1, 1), at(0, -1, 1), at(0, -1, 0), at(1, -1, 0), colour, along(0, high))
  k.quad(finish, at(0, 1, 0), at(1, 1, 0), at(1, -1, 0), at(0, -1, 0), colour, along(0, wide))
  k.quad(finish, at(0, -1, 1), at(1, -1, 1), at(1, 1, 1), at(0, 1, 1), shade(colour, 0.8), along(0, wide))
  k.quad(finish, at(0, -1, 1), at(0, 1, 1), at(0, 1, 0), at(0, -1, 0), shade(colour, 0.86), along(0, high))
  k.quad(finish, at(1, 1, 1), at(1, -1, 1), at(1, -1, 0), at(1, 1, 0), shade(colour, 0.86), along(0, high))
}

/** A quarter turn for each arm, from the one to the north. The last two, to the south and the west, are still open. */
const ARMS = [{ turn: 0, boarded: true }, { turn: 1, boarded: true }, { turn: 2, boarded: false }, { turn: 3, boarded: false }]
const PITCH = (RIDGE - EAVES) / SPAN
/** How far the boards hang over the eaves, and how thick they lie. */
const [OVER, THICK] = [0.42, 0.05]

/** The new roof: a cross of four gabled arms on eight masts, which stand on the rock and touch nothing old. */
export function newRoof(k: Kit, to: Collector, zero: number, fine: Fine): Point[] {
  // the west arm throws no shadow but that of its masts: the rest would fall on the carved crosses, and nobody could read them
  const light = new Kit(() => 0.5)
  light.group = 'own rafters'
  const lanterns: Point[] = []
  for (const { turn, boarded } of ARMS) {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn]
    /** Across the arm, up from the church's roof, and outwards along it. */
    const at = (x: number, y: number, out: number): Point => [x * c + out * s, y + zero, x * s - out * c]
    const rock = (x: number, out: number) => rockAt(x * c + out * s, x * s - out * c)
    k.group = 'own new roof'
    const K = turn === 3 ? light : k
    /** The open arms have rafters only from here outwards: the men work inwards from the gable. */
    const begun = boarded ? 0.6 : GABLE - [0, 0, 4.9, 3.7][turn]
    const roofAt = (x: number) => RIDGE - Math.abs(x) * PITCH
    beam(K, at(0, RIDGE, 0), at(0, RIDGE, GABLE), 0.2, 0.5, FRESH)
    for (const side of [-1, 1]) {
      const x = side * SPAN
      beam(K, at(x, EAVES, SPAN - 0.1), at(x, EAVES, GABLE), 0.2, 0.5, FRESH)
      beam(K, at(0, RIDGE - 0.03, 0), at(x, EAVES - 0.03, SPAN), 0.16, 0.34, FRESH) // the valley
      // a mast on its bronze shoe, and braces to the beams
      const foot = rock(x, MAST)
      const [u, , v] = at(x, 0, MAST)
      const sides = [7, 8, 18, 24][fine]
      k.lathe('timber', u, v, [[0.15, zero + foot + 0.1], [0.145, zero + (foot + EAVES) / 2], [0.12, zero + EAVES - 0.48]], FRESH, sides)
      k.lathe('gilt', u, v, [[0.34, zero + foot - 0.4], [0.34, zero + foot + 0.07], [0.3, zero + foot + 0.1], [0.19, zero + foot + 0.12], [0.18, zero + foot + 0.34], [0.15, zero + foot + 0.36]], BRONZE, sides)
      const reach = Math.min(1.5, (EAVES - 0.5 - foot) * 0.55)
      beam(K, at(x, EAVES - 0.42 - reach, MAST - 0.06), at(x, EAVES - 0.4, MAST - reach), 0.11, 0.14, FRESH)
      beam(K, at(x - side * 0.06, EAVES - 0.42 - reach, MAST), at(x - side * reach, EAVES - 0.4, MAST), 0.11, 0.14, FRESH)
      // rafters
      const rafters = Math.round((GABLE - 0.1) / (fine || boarded ? 1.2 : 1.8))
      for (let i = 0; i <= rafters; i++) {
        const out = 0.3 + (GABLE - 0.4) * i / rafters
        if (out < begun) continue
        const reached = out < SPAN ? out : SPAN + OVER - 0.05
        if (boarded && !fine && i % 2) continue
        const low = boarded ? 0.03 : 0
        beam(K, at(side * 0.05, roofAt(0) - low, out), at(side * reached, roofAt(reached) - low, out), 0.09, 0.2, shade(FRESH, 0.94 + 0.1 * noise(i, side, turn)))
      }
      const slope = Math.hypot(1, PITCH)
      const board = (x0: number, x1: number, from: number, until: number, colour: string, edge: boolean) => {
        const [y0, y1] = [roofAt(x0) + 0.015, roofAt(x1) + 0.015]
        const [a, b, e, f] = [at(side * x1, y1, from), at(side * x1, y1, until), at(side * x0, y0, until), at(side * x0, y0, from - (from < SPAN ? x1 - x0 : 0))]
        const higher = ([u, y, w]: Point): Point => [u, y + THICK, w]
        const metres = (near: number, far: number): [number, number][] => [[from + turn * 7, far * slope], [until + turn * 7, far * slope], [until + turn * 7, near * slope], [from + turn * 7, near * slope]]
        const [A, B, E, F] = [a, b, e, f].map(higher)
        const faces = (p: Point, q: Point, r: Point, t: Point, tone: string, m?: [number, number][]) => (side > 0 ? K.quad('timber', p, q, r, t, tone, m) : K.quad('timber', q, p, t, r, tone, m && [m[1], m[0], m[3], m[2]]))
        faces(B, A, F, E, colour, [metres(x0, x1)[1], metres(x0, x1)[0], metres(x0, x1)[3], metres(x0, x1)[2]])
        faces(a, b, e, f, shade(colour, 1.05), metres(x0, x1))
        if (edge) faces(a, A, B, b, shade(colour, 0.9)) // those within would only show as rows of dots
        faces(b, B, E, e, shade(colour, 0.9))
        faces(f, F, A, a, shade(colour, 0.9))
      }
      const WIDE = 0.25 / slope
      const courses = Math.ceil((SPAN + OVER) / WIDE)
      if (boarded) for (let i = 0; i < courses; i++) {
        const [x0, x1] = [i * WIDE, (i + 1) * WIDE]
        const from = Math.min(x1, SPAN)
        board(x0, x1, from, GABLE + 0.22 + (fine > 1 ? (noise(i * 5.3, side, turn) - 0.5) * 0.07 : 0), shade(BOARD, 0.86 + 0.3 * noise(i * 7.1, side * 3, turn * 5)), i === courses - 1)
      } else { // the first of them are nailed along the eaves
        const done = [0.98, 0.9, 0.72, side > 0 ? 0.62 : 0.34]
        done.forEach((share, i) => board(SPAN + OVER - (i + 1) * WIDE, SPAN + OVER - i * WIDE, GABLE + 0.1 - (GABLE - begun) * share, GABLE + 0.1, shade(BOARD, 0.9 + 0.2 * noise(i * 4.7, side, turn)), i === 0))
      }
    }
    // the frame of its gable
    beam(K, at(-SPAN, EAVES, GABLE - 0.1), at(SPAN, EAVES, GABLE - 0.1), 0.18, 0.36, FRESH)
    beam(K, at(-SPAN, EAVES, MAST), at(SPAN, EAVES, MAST), 0.18, 0.4, FRESH)
    beam(K, at(0, RIDGE - 0.4, GABLE - 0.1), at(0, EAVES - 0.1, GABLE - 0.1), 0.16, 0.16, FRESH)
    for (const side of [-1, 1]) if (fine) beam(K, at(side * 0.1, EAVES - 0.05, GABLE - 0.1), at(side * 1.5, roofAt(1.5) - 0.15, GABLE - 0.1), 0.1, 0.12, FRESH)
    if (boarded) { // a cap of bronze over the ridge
      for (const side of [-1, 1]) {
        const [a, b, e, f] = [at(side * 0.26, roofAt(0.26) + 0.1, 0.26), at(side * 0.26, roofAt(0.26) + 0.1, GABLE + 0.28), at(0, RIDGE + 0.13, GABLE + 0.28), at(0, RIDGE + 0.13, 0)]
        if (side > 0) k.quad('gilt', b, a, f, e, BRONZE)
        else k.quad('gilt', a, b, e, f, BRONZE)
      }
    }
    const [u, y, v] = at(1.1, EAVES - 0.88, GABLE - 0.1) // beside the post, and out of the way of whoever looks along the arm
    lanterns.push([u, y, v])
    k.group = 'own lanterns'
    k.lathe('gilt', u, v, [[0.02, y + 0.42], [0.012, y + 0.8]], BRONZE, 5)
    k.lathe('gilt', u, v, [[0.2, y + 0.2], [0.17, y + 0.28], [0.05, y + 0.4], [0.02, y + 0.44]], BRONZE, 8)
    k.lathe('gilt', u, v, [[0.05, y - 0.3], [0.17, y - 0.26], [0.19, y - 0.2], [0.16, y - 0.18]], BRONZE, 8)
    for (let i = 0; i < 4; i++) {
      const [a, b] = [Math.sin(i * Math.PI / 2 + 0.78) * 0.17, Math.cos(i * Math.PI / 2 + 0.78) * 0.17]
      k.lathe('gilt', u + a, v + b, [[0.014, y - 0.2], [0.014, y + 0.22]], IRON, 4)
    }
  }
  for (const { group, finish, shape } of light.raise()) to.add(shape, { name: `${group} ${finish}`, frame: 'building', finish, receives: true })
  to.crowd(to.shape('lantern flame', () => fromGeometry(new SphereGeometry(0.12, 8, 7).scale(1, 1.35, 1), ['position', 'normal'])), lanterns.map((at) => ({ at })), { name: 'lantern flames', frame: 'building', finish: 'lampGlass' })
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), lanterns.map((at) => ({ at })), { name: 'lantern glow', frame: 'building', finish: 'lampGlow' })
  return lanterns
}
