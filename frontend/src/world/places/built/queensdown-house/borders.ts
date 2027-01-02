import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { House } from './casements'
import { drape } from './drape'
import { LAWN, RANGE, TERRACE, WING } from './measures'

// The garden in May: deep borders on both sides of the terrace wall and along the lawn, a path of old brick, and tubs at the doors.

interface Posy { stems: number; high: number; wide: number; /** Long leaves at its foot, and how high they reach. */ leaves: number; leaf: number; green: string; /** Its flowers: a cup, a ball, or a spire of many. */ bloom: 'cup' | 'ball' | 'spire'; size: number; colours: readonly string[] }

/** One clump of flowers a unit across, lit from above: see `blades` in finishes.ts. */
export function posy({ stems, high, wide, leaves, leaf, green, bloom, size, colours }: Posy): Shape {
  const random = chance(stems * 97 + leaves)
  const [position, normal, color]: number[][] = [[], [], []]
  const florets = bloom === 'ball' ? (size < 0.06 ? 8 : 16) : size > 0.06 ? 13 : 6
  const [foot, tip] = [new Color(green).multiplyScalar(0.55), new Color(green)]
  const put = (spots: readonly (readonly number[])[], tones: readonly Color[], way: readonly number[]) => spots.forEach((spot, i) => {
    position.push(...spot)
    normal.push(...way)
    color.push(tones[i].r, tones[i].g, tones[i].b)
  })
  for (let i = 0; i < leaves; i++) {
    const [a, r] = [i * 2.4 + random(), Math.sqrt(random()) * wide]
    const [c, s, tall, w] = [Math.cos(a), Math.sin(a), leaf * (0.6 + random() * 0.5), 0.035 + leaf * 0.05]
    const at = (t: number, side: number) => [c * (r + t * t * leaf * 0.4) - s * side * w, tall * t * (1.3 - 0.3 * t), s * (r + t * t * leaf * 0.4) + c * side * w]
    put([at(0, -0.5), at(0, 0.5), at(0.5, 1), at(0, -0.5), at(0.5, 1), at(0.5, -1), at(0.5, -1), at(0.5, 1), at(1, 0)], [foot, foot, tip, foot, tip, tip, tip, tip, tip], [c * 0.5, 0.8, s * 0.5])
  }
  for (let i = 0; i < stems; i++) {
    const [a, r] = [i * 2.4 + 1 + random(), Math.sqrt((i + 0.5) / stems) * wide * 0.9]
    const [u, v, tall] = [Math.cos(a) * r, Math.sin(a) * r, high * (0.78 + random() * 0.3)]
    const [lean, turn] = [0.12 * high, random() * 6.3]
    const [x, z] = [u + Math.cos(a) * lean, v + Math.sin(a) * lean]
    put([[u - 0.008, 0, v], [u + 0.008, 0, v], [x, tall, z]], [foot, foot, tip], [0, 1, 0])
    const tone = new Color(colours[i % colours.length])
    const [light, dark] = [tone.clone().multiplyScalar(1.12), tone.clone().multiplyScalar(0.72)]
    if (bloom === 'cup') for (let n = 0; n < 5; n++) { // five petals that stand about a dark heart
      const b = turn + n * 1.257
      const [c, s] = [Math.cos(b), Math.sin(b)]
      const on = (out: number, side: number, h: number) => [x + (c * out - s * side) * size, tall + h * size, z + (s * out + c * side) * size]
      put([on(0.1, 0, -0.5), on(0.5, -0.36, 0.2), on(0.5, 0.36, 0.2), on(0.5, -0.36, 0.2), on(0.42, 0, 0.9), on(0.5, 0.36, 0.2)], [dark, tone, tone, tone, light, tone], [c * 0.7, 0.6, s * 0.7])
    } else for (let n = 0; n < florets; n++) {
      const t = (n + 0.5) / florets
      const b = n * 2.4
      const out = bloom === 'ball' ? Math.sqrt(1 - (t * 2 - 1) ** 2) * size : size * (1.05 - t * 0.85)
      const h = bloom === 'ball' ? (t * 2 - 1) * size : (t - 1) * high * 0.52
      const [px, py, pz, w] = [x + Math.cos(b) * out * 0.6, tall + h, z + Math.sin(b) * out * 0.6, bloom === 'ball' ? size * 0.62 : size * (1.1 - t * 0.5)]
      const [c, s] = [Math.cos(b), Math.sin(b)]
      const each = t > 0.5 ? light : tone
      put([[px - s * w, py - w * 0.5, pz + c * w], [px + s * w, py - w * 0.5, pz - c * w], [px + c * w * 0.5, py + w, pz + s * w * 0.5]], [dark, each, light], [c * 0.6, 0.7, s * 0.6])
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** What grows in them, by name. Low ones go to the front. */
const KINDS = {
  tulips: { stems: 9, high: 0.5, wide: 0.2, leaves: 8, leaf: 0.3, green: '#6f8f5a', bloom: 'cup', size: 0.062, colours: ['#f3ead2', '#f2c7a6', '#f6efe0'] },
  'dark tulips': { stems: 9, high: 0.56, wide: 0.2, leaves: 8, leaf: 0.3, green: '#6f8f5a', bloom: 'cup', size: 0.062, colours: ['#7c1f38', '#c4475a', '#8c2a4c'] },
  alliums: { stems: 5, high: 0.95, wide: 0.24, leaves: 9, leaf: 0.34, green: '#7d9460', bloom: 'ball', size: 0.085, colours: ['#9a68c0', '#ab7ccc'] },
  lupins: { stems: 6, high: 0.95, wide: 0.26, leaves: 14, leaf: 0.44, green: '#5f8a45', bloom: 'spire', size: 0.075, colours: ['#f4e2bd', '#ea9c94', '#f3ead8', '#c98aa8'] },
  delphiniums: { stems: 5, high: 1.35, wide: 0.24, leaves: 14, leaf: 0.5, green: '#567f42', bloom: 'spire', size: 0.085, colours: ['#5a72bc', '#f1eee8', '#9db0e0'] },
  catmint: { stems: 11, high: 0.34, wide: 0.34, leaves: 10, leaf: 0.2, green: '#8ca57c', bloom: 'spire', size: 0.05, colours: ['#8b86d6', '#7a78c8'] },
  daisies: { stems: 9, high: 0.3, wide: 0.28, leaves: 14, leaf: 0.18, green: '#6f9450', bloom: 'cup', size: 0.05, colours: ['#f4f1e6', '#f6e9b4'] },
} as const satisfies Record<string, Posy>
type Flower = keyof typeof KINDS
const [BACK, FRONT, LOW]: readonly Flower[][] = [['lupins', 'alliums', 'lupins', 'delphiniums', 'lupins'], ['tulips', 'daisies', 'catmint', 'dark tulips', 'daisies'], ['tulips', 'dark tulips', 'daisies', 'tulips']]

/** One bed, from a spot to a spot, and the way from its back to its front. */
interface Bed { from: Spot; to: Spot; way: Spot; deep: number; y?: number; /** Nothing tall, for whoever sits in the bay behind it sees the horses over it. */ low?: boolean }
const BEDS: readonly Bed[] = [
  { from: [-12.4, TERRACE.front + 0.25], to: [-2.3, TERRACE.front + 0.25], way: [0, 1], deep: 1.7 }, { from: [2.3, TERRACE.front + 0.25], to: [9.6, TERRACE.front + 0.25], way: [0, 1], deep: 1.7, low: true }, { from: [9.6, TERRACE.front + 0.25], to: [14.2, TERRACE.front + 0.25], way: [0, 1], deep: 1.7 },
  { from: [LAWN.from + 0.5, 14], to: [LAWN.from + 0.5, 32.2], way: [1, 0], deep: 1.6 }, { from: [LAWN.to - 0.3, 19.6], to: [LAWN.to - 0.3, 32.2], way: [-1, 0], deep: 1.5 },
  // at the foot of the walls, on the terrace
  { from: [-9.2, WING.front + 0.1], to: [-8.25, WING.front + 0.1], way: [0, 1], deep: 0.9, y: TERRACE.high }, { from: [-3.9, WING.front + 0.1], to: [-3, WING.front + 0.1], way: [0, 1], deep: 0.8, y: TERRACE.high },
  { from: [-2.9, RANGE.front + 0.1], to: [-1.35, RANGE.front + 0.1], way: [0, 1], deep: 0.7, y: TERRACE.high }, { from: [1.35, RANGE.front + 0.1], to: [2.9, RANGE.front + 0.1], way: [0, 1], deep: 0.7, y: TERRACE.high },
]

export function borders(work: Work) {
  const { to, at, detail, whole } = work
  const random = chance(1935)
  const stands: Partial<Record<Flower, Stand[]>> = {}
  const near = detail.corners ? 1 : whole ? 0.58 : detail.shadows ? 0.34 : 0.06
  const big = detail.corners ? 1 : whole ? 1.15 : detail.shadows ? 1.45 : 2.1
  for (const { from, to: end, way, deep, y: own, low } of BEDS) {
    const long = Math.hypot(end[0] - from[0], end[1] - from[1])
    const along: Spot = [(end[0] - from[0]) / long, (end[1] - from[1]) / long]
    if (own === undefined) drape(work, 'bed', 'gravel', [Math.ceil(long / 2), 1], (s, t) => { // laid so that it faces up, whichever way it runs
      const [x, z] = along[0] ? [s * long, t * deep] : [0, 0]
      return along[0] ? { u: from[0] + x, v: from[1] + z } : { u: Math.min(from[0], from[0] + way[0] * deep) + s * deep, v: from[1] + t * long }
    }, '#4a3b2b', 0.13)
    const rows = deep > 1.2 ? 4 : 2
    for (let row = 0; row < rows; row++) {
      const back = row < rows / 2
      const many = Math.max(1, Math.round(long * (back ? 2.3 : 2.9) * near))
      for (let i = 0; i < many; i++) {
        // in drifts of one kind, as they are planted, and none is ever quite in its row
        const s = (i + 0.2 + random() * 0.6) / many * long
        const kinds = back ? (low ? LOW : BACK) : FRONT
        const kind = kinds[Math.floor(s / 1.7 + row * 1.37 + from[0] * 0.3 + 40) % kinds.length]
        const d = (row + 0.45 + (random() - 0.5) * 0.5) / rows * deep
        const [u, v] = [from[0] + along[0] * s + way[0] * d, from[1] + along[1] * s + way[1] * d]
        const size = (0.85 + random() * 0.4) * big * (own === undefined ? 1 : 0.85)
        const light = 0.9 + random() * 0.2
        ;(stands[kind] ??= []).push({ at: [u, own ?? at(u, v) + 0.06, v], turn: random() * 6.3, size: [size, size * (0.5 + 0.5 / big), size], colour: new Color(light, light, light) })
      }
    }
  }
  for (const [kind, some] of Object.entries(stands)) to.crowd(to.shape(kind, () => posy(KINDS[kind as Flower])), some, { name: `flowers ${kind}`, frame: 'building', finish: 'blades', receives: true })
}

/** A path of old brick: along the border, down the lawn's right side to the gap in the yew, and out to the orchard. */
const WIDE = 1.15
export const PATH: readonly (readonly Spot[])[] = [
  [[-14.2, 13.2], [14.6, 13.2]], [[14.1, 13.2], [18, 13.6], [22, 11.4], [26, 9]], [[0, TERRACE.front - 0.2], [0, 13.2]], [[-14, 13.2], [-18.6, 12.6]],
]
export function paths(work: Work) {
  for (const line of PATH) {
    const many = line.length > 2 ? 14 : 8
    const spot = (t: number): Spot => {
      const x = t * (line.length - 1)
      const i = Math.min(line.length - 2, Math.floor(x))
      const f = x - i
      return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]
    }
    drape(work, 'path', 'oldBrick', [2, many], (s, t) => {
      const [a, b] = [spot(Math.max(0, t - 0.06)), spot(Math.min(1, t + 0.06))]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const by = (s - 0.5) * WIDE
      const [x, z] = spot(t)
      const [u, v] = [x + (b[1] - a[1]) / long * by, z - (b[0] - a[0]) / long * by]
      return { u, v, metres: [u, v] }
    }, '#a07560', 0.13)
  }
}

/** Tubs of clipped box and tulips: terracotta beside the garden doors and on the steps, lead by the front door. */
export function tubs(k: House, { to, detail }: Work) {
  k.group = 'own tubs'
  const sides = k.fine ? 12 : 7
  const pot = (u: number, v: number, y: number, r: number, colour: string) => {
    k.lathe('stucco', u, v, [[r * 0.68, y], [r * 0.92, y + r * 1.15], [r * 1.06, y + r * 1.2], [r * 1.06, y + r * 1.45], [r * 0.9, y + r * 1.45], [r * 0.86, y + r * 1.3], [0, y + r * 1.32]], colour, sides)
    return y + r * 1.3
  }
  const ball = (u: number, v: number, y: number, r: number) => k.lathe('hedge', u, v, Array.from({ length: k.fine ? 9 : 6 }, (_, i): [number, number] => {
    const a = (i / (k.fine ? 8 : 5) - 0.5) * Math.PI
    return [Math.max(0, Math.cos(a) * r), y + r * 0.9 + Math.sin(a) * r]
  }), '#456636', sides)
  for (const u of [-1.5, 1.5]) ball(u, RANGE.front + 1.5, pot(u, RANGE.front + 1.5, TERRACE.high, 0.34, '#b06a4c') - 0.05, 0.4)
  const tulips: Stand[] = []
  for (const [u, v, r] of [[-2.35, 9.7, 0.3], [2.35, 9.7, 0.3], [3.5, 7.2, 0.24], [3.1, 6.6, 0.18], [-3.5, 7, 0.26], [8.95, 6.9, 0.26]]) {
    const y = pot(u, v, TERRACE.high, r, '#a8614a')
    for (let i = 0; i < 2; i++) tulips.push({ at: [u, y - 0.04, v], turn: i * 2, size: [r * 3.6, 0.85, r * 3.6], colour: new Color('#ffffff') })
  }
  if (detail.shadows) to.crowd(to.shape('dark tulips', () => posy(KINDS['dark tulips'])), tulips, { name: 'flowers in tubs', frame: 'building', finish: 'blades', receives: true })
}
