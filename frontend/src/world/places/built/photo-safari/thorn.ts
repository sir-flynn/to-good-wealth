import { Color, Vector3 } from 'three'
import { chance, type Random } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { Clay, mixed, stand, type Station, type Three } from './Clay'
import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'
import { from, LOOSE, THORN, TREE } from './measures'
import type { Work } from '../kind'

/** A flat plate of leaf: its middle, how far it reaches, and how thick it is. */
interface Plate { at: Vector3; wide: number; deep: number }
interface Look { bark: string; leaf: string; sun: string }
const UMBRELLA: Look = { bark: '#5a4e46', leaf: '#656a3b', sun: '#a3a062' }
const UP = new Vector3(0, 1, 0)

/** Sprays of fine leaf strewn through a plate: most of them near its top, all lit from above, and every one tilted another way, so that the plate is ragged from the side. */
export function strew(clay: Clay, { at, wide, deep }: Plate, many: number, size: number, { leaf, sun }: Pick<Look, 'leaf' | 'sun'>, random: Random) {
  const [side, over, middle, face, light] = Array.from({ length: 5 }, () => new Vector3())
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996 + random()
    const far = Math.sqrt((i + 0.5) / many) * (0.94 + 0.12 * Math.sin(a * 3 + at.x) + 0.1 * random())
    const up = (1 - far ** 3) * (random() ** 0.7) - 0.25 * random()
    middle.set(at.x + Math.cos(a) * far * wide, at.y + up * deep, at.z + Math.sin(a) * far * wide)
    face.set(random() - 0.5, 0.35 + random() * 0.75, random() - 0.5).normalize()
    side.set(Math.cos(a * 7), 0, Math.sin(a * 7)).cross(face).normalize()
    over.crossVectors(face, side)
    light.set(Math.cos(a) * far * 0.7, 0.75, Math.sin(a) * far * 0.7).normalize()
    const half = size * (0.38 + random() * 0.3)
    const colour = mixed(leaf, sun, 0.15 + up * 0.55 + (random() - 0.5) * 0.5).multiplyScalar((0.85 + random() * 0.3) * (0.66 + 0.45 * Math.max(0, up) + 0.16 * far)) // dark beneath, where the sky does not reach
    const turn = Math.floor(random() * 4)
    clay.put(LOOSE.thorn, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q], n) => {
      const [s, t] = [[0, 0], [1, 0], [1, 1], [0, 1]][(n + turn) % 4]
      return { at: middle.clone().addScaledVector(side, p * half).addScaledVector(over, q * half), light, colour, s, t }
    }), [0, 1, 2, 0, 2, 3])
  }
}

interface Size { high: number; reach: number; /** Where the stem parts, and how thick it is at its foot. */ fork: number; foot: number; limbs: number; outer: number; sprays: number; spray: number; /** Ribs under each plate. */ ribs: number }

/** An umbrella thorn: a short twisted stem, limbs that fan out like the ribs of a shade, and on them thin flat plates of leaf with sky between. */
export function thorn(clay: Clay, { high, reach, fork, foot, limbs, outer, sprays, spray, ribs }: Size, look: Look, random: Random) {
  const { bark } = look
  const rind = (along: number, round: number) => mixed(bark, '#998b7b', 0.1 + 0.35 * Math.max(0, round - 0.3) * (1 - along * 0.5))
  const wild = (span: number) => (random() - 0.5) * span
  const lean = reach * 0.035
  clay.tube('bark', [[0, -0.4, 0, foot * 1.5], [0, 0.12 * fork, 0, foot * 1.05], [lean, fork * 0.42, lean * 0.4, foot * 0.8], [lean * 0.2, fork * 0.8, -lean * 0.5, foot * 0.84], [0, fork * 1.12, 0, foot * 0.6]], rind, 12, 9, [0, 0, 1])
  const inner = Math.max(1, Math.round(outer * 0.55))
  const plates: Plate[] = [{ at: new Vector3(wild(0.6), high * 0.945, wild(0.6)), wide: reach * 0.29, deep: high * 0.036 }]
  for (const [many, far, size, turn] of [[inner, 0.47, 0.28, 0.5], [outer, 0.8, 0.245, 0]] as const) for (let i = 0; i < many; i++) {
    const a = (i + turn + wild(0.5)) / many * 6.283
    const r = reach * (far + wild(0.14))
    plates.push({ at: new Vector3(Math.sin(a) * r, high * (0.95 - 0.07 * (r / reach) ** 2 + wild(0.05)), Math.cos(a) * r), wide: reach * (size + wild(0.1)), deep: high * (0.032 + random() * 0.016) })
  }
  const ways = Array.from({ length: limbs }, (_, i) => {
    const a = (i + wild(0.45)) / limbs * 6.283
    const r = reach * (0.5 + random() * 0.14)
    const y = (share: number) => fork + (high * 0.86 - fork) * share
    const bend = a + wild(0.5)
    const line = ([[0.02, 0], [0.26, 0.3 + wild(0.06)], [0.6, 0.66], [1, 1]] as const).map(([far, up], n): Station => [Math.sin(n === 1 ? bend : a) * r * far, y(up) - (n ? 0 : 0.25), Math.cos(n === 1 ? bend : a) * r * far, foot * [0.52, 0.36, 0.22, 0.09][n]])
    return { a, skin: clay.tube('bark', line, rind, 8, 8) }
  })
  for (const { at, wide, deep } of plates) {
    const a = Math.atan2(at.x, at.z)
    const apart = (b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
    const limb = ways.reduce((best, each) => (apart(each.a) < apart(best.a) ? each : best))
    const begin = limb.skin(0.42 + random() * 0.24, 0.5, -foot * 0.1)
    const hub = at.clone().addScaledVector(UP, -deep * 1.3 - high * 0.03)
    const half = begin.clone().lerp(hub, 0.55).add(new Vector3(wild(0.5), high * 0.03, wild(0.5)))
    clay.tube('bark', [[begin.x, begin.y, begin.z, foot * 0.2], [half.x, half.y, half.z, foot * 0.13], [hub.x, hub.y, hub.z, foot * 0.07]], rind, 6, 5)
    for (let i = 0; i < ribs; i++) {
      const b = (i + random() * 0.8) / ribs * 6.283
      const r = wide * (0.62 + random() * 0.24)
      clay.tube('bark', [[hub.x, hub.y, hub.z, foot * 0.06], [hub.x + Math.sin(b + 0.3) * r * 0.5, hub.y + deep * 0.9, hub.z + Math.cos(b + 0.3) * r * 0.5, foot * 0.035], [hub.x + Math.sin(b) * r, at.y + deep * 0.2, hub.z + Math.cos(b) * r, foot * 0.014]], rind, 4, 3)
    }
  }
  const all = plates.reduce((sum, { wide }) => sum + wide * wide, 0)
  for (const plate of plates) strew(clay, plate, Math.round(sprays * plate.wide ** 2 / all), spray, look, random)
}

/** The great thorn itself, with the bough that leaves it low on the side of the car. */
export function greatThorn({ to, at, detail, whole }: Work) {
  const [u, v] = TREE
  const clay = new Clay(whole ? 1.25 : 0.72)
  const random = chance(233)
  const { high, reach, bough } = THORN
  const ground = at(u, v)
  clay.within(stand([u, ground, v]), () => {
    thorn(clay, { high, reach, fork: 2.3, foot: 0.4, limbs: 7, outer: 8, sprays: whole ? (detail.corners ? 11000 : 9000) : detail.shadows ? 3400 : 2200, spray: whole ? 0.72 : 1.15, ribs: whole ? 7 : 4 }, UMBRELLA, random)
    // old roots that hold the foot of the stem
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + random() * 0.5
      const far = 0.9 + random() * 0.7
      clay.tube('bark', [[Math.sin(a) * 0.22, 0.75, Math.cos(a) * 0.22, 0.2], [Math.sin(a) * 0.5, 0.16, Math.cos(a) * 0.5, 0.17], [Math.sin(a + 0.2) * far, -0.14, Math.cos(a + 0.2) * far, 0.08]], UMBRELLA.bark, 7, 5)
    }
    for (const line of boughLines()) clay.tube('bark', line, (along, round) => mixed('#5f5047', '#b09a80', 0.1 + 0.45 * Math.max(0, round > 0.5 ? 1 - round : round) + along * 0.1), 12, line.length > 5 ? 24 : 7)
    const [tip, spread] = [boughAt(1), from([0, 0], 1, bough.towards + 14)]
    for (const [far, rise, wide] of [[1.1, 1, 1], [0.55, 1.5, 0.7], [1.9, 0.55, 0.75]]) strew(clay, { at: new Vector3(tip[0] + spread[0] * far, tip[1] + rise, tip[2] + spread[1] * far), wide, deep: 0.28 }, whole ? 330 : 90, whole ? 0.36 : 0.7, UMBRELLA, random)
  })
  // not called one of our own, or a camera that is turned by hand would be lifted over the crown, in place of passing under it
  clay.raise(to, 'thorn crown')
}

/** The middle of the bough at a share of its length, from the foot of the tree. */
export function boughAt(share: number): Three {
  const { y, leaves, towards, long } = THORN.bough
  const STEPS = 24
  let at: Spot = [0, 0]
  for (let i = 0; i < STEPS; i++) at = from(at, long * share / STEPS, leaves + (towards - leaves) * smooth(0.16, 0.58, share * (i + 0.5) / STEPS))
  return [at[0], 2.5 + (y - 2.5) * Math.sin(Math.min(1, share / 0.5) * Math.PI / 2) + 0.35 * Math.max(0, share - 0.82), at[1]]
}
function boughLines(): Station[][] {
  const { leaves, towards } = THORN.bough
  const [a, b] = from([0, 0], 1, towards)
  const [p, q] = from([0, 0], 0.12, leaves)
  const body: Station[] = [[-p, 2.05, -q, 0.29], ...[0.05, 0.14, 0.24, 0.35, 0.46, 0.58, 0.7, 0.83].map((t): Station => [...boughAt(t), 0.275 - 0.13 * t])]
  const [x, y, z] = boughAt(1)
  const twig = (turn: number, far: number, rise: number): Station[] => {
    const [p, q] = from([0, 0], 1, towards + turn)
    return [[x - a * 0.14, y - 0.01, z - b * 0.14, 0.095], [x + p * far * 0.5, y + rise * 0.35, z + q * far * 0.5, 0.06], [x + p * far, y + rise, z + q * far, 0.022]]
  }
  return [[...body, [x, y, z, 0.12], ...twig(8, 1.5, 0.95).slice(1)], twig(-40, 1, 1), twig(50, 1.1, 0.6), twig(-12, 2, 0.5)]
}

/** The thorns of the plain, as shapes of stem and crown, 7 metres high and 5 in reach. 2 for those within a hundred metres, 0 for a few dots. */
export function plainThorn(fine: 0 | 1 | 2, kind: 'umbrella' | 'fever' | number): Map<string, Shape> {
  const clay = new Clay([0.4, 0.5, 0.8][fine])
  const fever = kind === 'fever'
  const random = chance(fever ? 71 : 90 + Number(kind) + fine * 10)
  const look: Look = fever ? { bark: '#a39a4c', leaf: '#6e7640', sun: '#aeac62' } : { ...UMBRELLA, leaf: '#62683b', sun: '#a19f60' }
  if (fine) thorn(clay, { high: 7, reach: fever ? 3.9 : 4.9, fork: fever ? 2.6 : 1.7, foot: 0.2, limbs: fine === 2 ? 5 : 4, outer: fine === 2 ? 6 : 4, sprays: fever && fine === 2 ? 1500 : [0, 120, 560][fine], spray: fever && fine === 2 ? 0.8 : [0, 2.1, 1.25][fine], ribs: fine === 2 ? 3 : 0 }, look, random)
  else {
    clay.stick('bark', [0, -0.3, 0], [0.05, 2.5, 0], [0.26, 0.15], look.bark)
    for (let i = 0; i < 3; i++) clay.stick('bark', [0, 2.2, 0], [Math.sin(i * 2.1) * 2.3, 6.1, Math.cos(i * 2.1) * 2.3], [0.14, 0.05], look.bark)
    strew(clay, { at: new Vector3(0, 6.2, 0), wide: 3.9, deep: 0.55 }, 22, 4.1, look, random)
  }
  return clay.shapes()
}
/** Whistling thorn and its like: a man's height, many thin stems, and little leaf. A metre high and as far in reach. */
export function scrubby(fine: number): Map<string, Shape> {
  const clay = new Clay(fine)
  const random = chance(55)
  for (let i = 0; i < (fine < 0.5 ? 4 : 6); i++) {
    const [a, far] = [i * 1.05 + random() * 0.4, 0.45 + random() * 0.4]
    clay.tube('bark', [[0, -0.1, 0, 0.035], [Math.sin(a) * far * 0.4, 0.4, Math.cos(a) * far * 0.4, 0.022], [Math.sin(a) * far, 0.86, Math.cos(a) * far, 0.007]], '#6f6256', 4, 2)
  }
  for (const [x, y, z, wide, deep] of [[0, 0.78, 0, 0.5, 0.2], [0.42, 0.6, 0.2, 0.38, 0.22], [-0.4, 0.66, -0.16, 0.4, 0.2], [0.05, 0.52, -0.46, 0.34, 0.2], [-0.12, 0.46, 0.5, 0.36, 0.22]]) strew(clay, { at: new Vector3(x, y, z), wide, deep }, Math.round(26 * fine), 0.42, { leaf: '#666b42', sun: '#a5a06a' }, random)
  return clay.shapes()
}
export const leafTint = (random: Random) => { const light = 0.8 + random() * 0.4; return new Color(light * (0.95 + random() * 0.15), light, light * 0.95) }
