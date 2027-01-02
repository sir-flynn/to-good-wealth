import { Vector3 } from 'three'
import { chance, type Random } from '../../kit/random'
import { type Shape, shapeOf, values } from '../../kit/shape'
import { mix, rgb } from './sheet'

/** What grows is put together from single leaves. `loose` says how far the wind moves each corner. */
export class Growth {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly color: number[] = []
  private readonly loose: number[] = []
  corner(p: Vector3, n: Vector3, tone: readonly number[], loose: number) {
    this.position.push(p.x, p.y, p.z)
    this.normal.push(n.x, n.y, n.z)
    this.color.push(...tone)
    this.loose.push(loose)
  }
  /** A round stem through some points, as thick at each as is said. */
  stem(points: readonly Vector3[], thick: (i: number) => number, tone: (i: number) => readonly number[], sides: number, loose = 0) {
    const ring = (i: number, k: number): [Vector3, Vector3] => {
      const way = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize()
      const a = new Vector3(1, 0, 0).addScaledVector(way, -way.x).normalize()
      const n = a.multiplyScalar(Math.cos(k / sides * 6.2832)).add(new Vector3().crossVectors(way, new Vector3(1, 0, 0).addScaledVector(way, -way.x).normalize()).multiplyScalar(-Math.sin(k / sides * 6.2832)))
      return [points[i].clone().addScaledVector(n, thick(i)), n]
    }
    for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [ring(i, k), ring(i, k + 1), ring(i + 1, k + 1), ring(i + 1, k)]
      for (const [[p, n], j] of [[a, i], [b, i], [c, i + 1], [a, i], [c, i + 1], [d, i + 1]] as const) this.corner(p, n, tone(j), loose)
    }
  }
  build(): Shape {
    return shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3), color: values(this.color, 3), loose: values(this.loose, 1) })
  }
}

/** What stands still and yet gives way to a lens, as leaves do: a stem. */
const SOLID = 0.001
const UP = new Vector3(0, 1, 0)
const [DEEP, FRESH, OLD, STRAW, RIB, BARK, SCAR] = ['#2e4a1c', '#7f9c3a', '#8f8a3c', '#9a7a4c', '#9aa052', '#8d8171', '#6c6256'].map(rgb)

interface Frond { root: Vector3; turn: number; /** Degrees over the level at its foot, and how far it bends on its way. */ rise: number; bend: number; long: number; pairs: number; /** Joints of each of its leaves. */ joints: 1 | 2; wide: number; tone: readonly number[]; hang: number; sway: number }
/** One frond: a rib in an arch, and on both sides of it narrow leaves that droop, the more the older it is. */
export function feather(to: Growth, random: Random, { root, turn, rise, bend, long, pairs, joints, wide, tone, hang, sway }: Frond) {
  const out = new Vector3(Math.sin(turn), 0, Math.cos(turn))
  const side = new Vector3(out.z, 0, -out.x)
  const STEPS = 9
  const rib = [root.clone()]
  const ways: Vector3[] = []
  for (let i = 0; i < STEPS; i++) {
    const a = (rise - bend * ((i + 0.5) / STEPS) ** 1.15) * Math.PI / 180
    const way = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP, Math.sin(a))
    ways.push(way)
    rib.push(rib[i].clone().addScaledVector(way, long / STEPS))
  }
  ways.push(ways[STEPS - 1])
  const at = (t: number): [Vector3, Vector3] => {
    const i = Math.min(STEPS - 1, Math.floor(t * STEPS))
    return [rib[i].clone().lerp(rib[i + 1], t * STEPS - i), ways[i].clone().lerp(ways[i + 1], t * STEPS - i).normalize()]
  }
  // the rib, flat above and as wide as a hand at its foot
  for (let i = 0; i < STEPS; i += joints === 2 ? 1 : 3) {
    const j = Math.min(STEPS, i + (joints === 2 ? 1 : 3))
    const [w, x] = [0.055 * (1 - i / STEPS) + 0.008, 0.055 * (1 - j / STEPS) + 0.008]
    const corners = [[i, -w], [i, w], [j, x], [i, -w], [j, x], [j, -x]] as const
    for (const [n, s] of corners) to.corner(rib[n].clone().addScaledVector(side, s).addScaledVector(UP, 0.01), UP, RIB, sway * (n / STEPS) ** 1.5)
  }
  for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
    const t = 0.13 + 0.87 * (i + 0.5 + (random() - 0.5) * 0.5) / pairs
    const [p, way] = at(Math.min(0.999, t))
    const reach = long * 0.215 * Math.min(1, 0.45 + t * 2.4) * (1 - 0.72 * Math.max(0, t - 0.42) ** 1.3 / 0.5) * (0.86 + random() * 0.24)
    const lift = new Vector3().crossVectors(way, side).multiplyScalar(-1)
    const forward = 0.45 + t * 0.75
    const dir = side.clone().multiplyScalar(s).addScaledVector(way, forward).addScaledVector(lift, 0.28 - hang * 0.5).normalize()
    const droop = hang * (0.5 + random() * 0.45)
    const half = way.clone().multiplyScalar(wide / 2)
    const light = new Vector3().copy(out).multiplyScalar(0.35).addScaledVector(side, s * 0.35).addScaledVector(UP, 0.8).normalize()
    const shade = mix(tone, DEEP, random() * 0.45)
    const end = mix(tone, FRESH, 0.25)
    const own = sway * (0.25 + t)
    const [a, b] = [p.clone().sub(half), p.clone().add(half)]
    const tip = p.clone().addScaledVector(dir, reach * (1 - droop * 0.25)).addScaledVector(UP, -reach * droop)
    if (joints === 1) {
      to.corner(a, light, shade, own)
      to.corner(b, light, shade, own)
      to.corner(tip, light, end, own * 1.4)
      continue
    }
    const m = p.clone().addScaledVector(dir, reach * 0.55).addScaledVector(UP, -reach * droop * 0.28)
    const [c, d] = [m.clone().sub(half.clone().multiplyScalar(0.8)), m.clone().add(half.clone().multiplyScalar(0.8))]
    for (const [q, colour, k] of [[a, shade, 1], [b, shade, 1], [d, tone, 1.2], [a, shade, 1], [d, tone, 1.2], [c, tone, 1.2], [c, tone, 1.2], [d, tone, 1.2], [tip, end, 1.5]] as const) to.corner(q, light, colour, own * k)
  }
}

/** How finely a palm is made: every leaf of it, half as many, or few and broad ones. */
export type Fine = 2 | 1 | 0
/** How far out its foot a stem stands, so great a share of its height up. */
export const leant = (lean: number, t: number) => lean * (t ** 1.25 * 1.28 - 0.28 * t ** 3.4)
/** A coconut palm twelve metres high, that leans towards its own x by so many metres and rises again at its head. */
export function palm(seed: number, lean: number, fine: Fine): Shape {
  const to = new Growth()
  const random = chance(seed)
  const TALL = 12
  const steps = [5, 9, 26][fine]
  random()
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    return new Vector3(leant(lean, t), t * TALL - 0.25 * (1 - t), 0.12 * (seed % 2 ? 1 : -1) * Math.sin(t * 6.28))
  })
  to.stem(line, (i) => 0.125 + 0.05 * (1 - i / steps) + 0.17 * Math.max(0, 1 - i / steps * 11) ** 2 + (fine === 2 && i % 2 ? 0.01 : 0), (i) => mix(mix(BARK, SCAR, i % 2 * 0.75), STRAW, i / steps * 0.25), [4, 6, 9][fine], SOLID)
  const head = line[steps]
  const many = [13, 17, 21][fine]
  for (let i = 0; i < many; i++) {
    const age = i / (many - 1) // from the spear in the middle to those that hang
    const rise = 78 - 104 * age ** 0.9 + (random() - 0.5) * 12
    const tone = age > 0.94 ? STRAW : mix(mix(FRESH, DEEP, 0.25 + random() * 0.3), age > 0.72 ? OLD : DEEP, age > 0.72 ? 0.4 : 0.15 + random() * 0.2)
    feather(to, random, {
      root: head.clone().add(new Vector3(Math.sin(i * 2.4) * 0.1, 0.1 - age * 0.25, Math.cos(i * 2.4) * 0.1)), turn: i * 2.39996 + random() * 0.3, rise, bend: 46 + age * 42 + random() * 14, long: (4.3 + random() * 0.7) * (age < 0.1 ? 0.75 : 1),
      pairs: [9, 18, 44][fine], joints: fine === 2 ? 2 : 1, wide: [0.36, 0.17, 0.07][fine], tone, hang: 0.18 + age * 0.75, sway: 1,
    })
  }
  if (fine) for (let i = 0; i < 9; i++) { // nuts, green and brown, close under the fronds
    const a = i * 2.1
    const p = head.clone().add(new Vector3(Math.sin(a) * (0.24 + (i % 3) * 0.07), -0.22 - (i % 3) * 0.16, Math.cos(a) * (0.24 + (i % 3) * 0.07)))
    ball(to, p, 0.13, mix(rgb('#6f7f34'), rgb('#8a6236'), i % 3 / 2), fine === 2 ? 6 : 4)
  }
  return to.build()
}

export function ball(to: Growth, p: Vector3, r: number, tone: readonly number[], sides: number, loose = 0) {
  const at = (a: number, h: number) => {
    const n = new Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h))
    return [p.clone().addScaledVector(n, r), n] as const
  }
  const rings = sides > 10 ? 7 : 4
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const [a0, a1, h0, h1] = [i / sides * 6.2832, (i + 1) / sides * 6.2832, (j / rings - 0.5) * 3.1416, ((j + 1) / rings - 0.5) * 3.1416]
    const [a, b, c, d] = [at(a0, h0), at(a1, h0), at(a1, h1), at(a0, h1)]
    for (const [q, n] of [a, b, c, a, c, d]) to.corner(q, n, tone, loose)
  }
}

/** A screw pine: a few limbs on a stem that stands on stilts, each with a whorl of long leaves that break and hang. Five metres high. */
export function pandanus(seed: number, fine: Fine): Shape {
  const to = new Growth()
  const random = chance(seed)
  const fork = new Vector3(0, 2, 0)
  to.stem([new Vector3(0, 0.6, 0), new Vector3(0.05, 1.3, 0), fork], () => 0.11, () => BARK, 5, SOLID)
  for (let i = 0; i < (fine ? 6 : 3); i++) {
    const a = i * 1.05
    to.stem([new Vector3(0, 1.3 - i * 0.07, 0), new Vector3(Math.sin(a) * 0.5, 0.7, Math.cos(a) * 0.5), new Vector3(Math.sin(a) * 0.8, -0.2, Math.cos(a) * 0.8)], () => 0.035, () => SCAR, 3)
  }
  for (let k = 0; k < 5; k++) {
    const a = k * 1.2566 + random() * 0.5
    const far = k ? 0.9 + random() * 0.5 : 0.1
    const head = new Vector3(Math.sin(a) * far, 3 + random() * 1.1 + (k ? 0 : 0.7), Math.cos(a) * far)
    to.stem([fork, fork.clone().lerp(head, 0.55).add(new Vector3(0, -0.2, 0)), head], () => 0.07, () => BARK, 4, SOLID)
    blades(to, random, head, [12, 20, 34][fine], 1.5, 0.11, mix(FRESH, DEEP, 0.3 + random() * 0.25), fine)
  }
  return to.build()
}

/** A whorl of long leaves about a point, that rise, break and hang. */
export function blades(to: Growth, random: Random, root: Vector3, many: number, long: number, wide: number, tone: readonly number[], fine: Fine) {
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996
    const rise = 1.25 - 1.5 * i / many
    const out = new Vector3(Math.sin(a), 0, Math.cos(a))
    const side = new Vector3(out.z, 0, -out.x)
    const reach = long * (0.8 + random() * 0.4)
    const knee = root.clone().addScaledVector(out, Math.cos(rise) * reach * 0.55).addScaledVector(UP, Math.sin(rise) * reach * 0.55)
    const tip = knee.clone().addScaledVector(out, reach * 0.36).addScaledVector(UP, -reach * (0.1 + i / many * 0.45))
    const n = out.clone().multiplyScalar(0.5).addScaledVector(UP, 0.8).normalize()
    const own = mix(tone, i / many > 0.85 ? STRAW : DEEP, random() * 0.5)
    const end = mix(own, FRESH, 0.3)
    const w = fine ? wide / 2 : wide * 0.8
    const [p, q, r, s] = [root.clone().addScaledVector(side, -w), root.clone().addScaledVector(side, w), knee.clone().addScaledVector(side, w), knee.clone().addScaledVector(side, -w)]
    for (const [at, colour, k] of [[p, own, 0], [q, own, 0], [r, own, 0.3], [p, own, 0], [r, own, 0.3], [s, own, 0.3], [s, own, 0.3], [r, own, 0.3], [tip, end, 0.7]] as const) to.corner(at, n, colour, k)
  }
}
/** A low clump of broad strap leaves, as grows at the edge of the sand. */
export function lily(seed: number, fine: Fine): Shape {
  const to = new Growth()
  const random = chance(seed)
  blades(to, random, new Vector3(0, 0.05, 0), [9, 16, 26][fine], 1.1, 0.14, mix(FRESH, DEEP, 0.35), fine)
  return to.build()
}
/** Frond that has come down and dried on the sand. */
export function fallen(seed: number, fine: Fine): Shape {
  const to = new Growth()
  feather(to, chance(seed), { root: new Vector3(0, 0.1, 0), turn: 0, rise: 6, bend: 9, long: 3.6, pairs: fine === 2 ? 34 : 18, joints: 1, wide: fine === 2 ? 0.06 : 0.11, tone: mix(STRAW, BARK, 0.35), hang: 0.22, sway: 0 })
  return to.build()
}
