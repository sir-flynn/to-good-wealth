import { BufferAttribute, BufferGeometry, Color } from 'three'
import { fromGeometry } from '../../kit/shape'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import type { Point } from '../../kit/building/Faces'
import { STRAW, TURN, WHITE } from './measures'

const RAD = Math.PI / 180

/** Smooth noise along a line, from nought to one. */
function wave(x: number) {
  const own = (n: number) => Math.abs(Math.sin(n * 127.1 + 11.7) * 43758.5453) % 1
  const [i, f] = [Math.floor(x), x - Math.floor(x)]
  const t = f * f * (3 - 2 * f)
  return own(i) * (1 - t) + own(i + 1) * t
}
const hump = (x: number, middle: number, wide: number) => Math.exp(-(((x - middle) / wide) ** 2))
/** Smooth noise over a plane, from nought to one. */
function field(x: number, y: number) {
  const own = (n: number, m: number) => Math.abs(Math.sin(n * 127.1 + m * 311.7 + 4.3) * 43758.5453) % 1
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [f, g] = [x - i, y - j].map((t) => t * t * (3 - 2 * t))
  return (own(i, j) * (1 - f) + own(i + 1, j) * f) * (1 - g) + (own(i, j + 1) * (1 - f) + own(i + 1, j + 1) * f) * g
}
/** Sharp along its tops and wide between them, as ridges are. */
const ridged = (x: number, y: number) => 1 - Math.abs(2 * field(x, y) - 1)

/** How high the crest stands over the court, by true direction in degrees: a summit and two shoulders, broken along its edge. */
const crest = (way: number) => 1180 * (0.2 * hump(way, 8.4, 2.2) + (0.8 * hump(way, 9, 9.5) ** 1.5 + 0.2 * hump(way, 17.5, 3.4) + 0.14 * hump(way, 1.2, 2.6) + 0.34 * hump(way, 25, 6) + 0.2 * hump(way, -7, 5)) * (0.88 + 0.17 * wave(way * 0.8 + 2) + 0.07 * wave(way * 2.6) + 0.04 * wave(way * 6.1)))

interface Range { name: string; from: number; till: number; across: number; up: number; foot: number; top: number; back: number; high: (way: number) => number; /** How deep its gullies are cut, and its colours from the foot up. */ cut: number; tones: readonly [low: string, rock: string, scree: string] }
/** A range of mountains by true direction and distance: spurs run down from its crest, and break up into more the lower they come. */
function range({ to }: Work, { name, from, till, across, up, foot, top, back, high, cut, tones }: Range) {
  const position = new Float32Array((across + 1) * (up + 2) * 3)
  const colour = new Float32Array(position.length)
  const [low, rock, scree, tone] = [...tones.map((each) => new Color(each)), new Color()]
  for (let i = 0; i <= across; i++) for (let j = 0; j <= up + 1; j++) {
    const way = from + (till - from) * i / across
    const t = Math.min(1, j / up)
    const far = j > up ? back : foot + (top - foot) * t
    // spurs bend as they come down
    const lean = way * 0.62 + 1.1 * field(way * 0.3, t * 2.2)
    const spur = ridged(lean, t * 0.9) ** 1.4 * 0.62 + ridged(lean * 2.7 + 5, t * 2.1) * 0.38 * (1.1 - t)
    const cliff = Math.min(1, Math.max(0, (t - 0.6 - 0.16 * field(way * 0.9, 7)) / 0.09)) // the grey wall under the crest
    const slope = 0.8 * t ** 1.25 + 0.2 * (0.35 * t + 0.65 * cliff)
    const y = j > up ? high(way) * 0.5 : high(way) * slope * (1 - cut * (1 - spur) * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.92)) ** 0.7) - 160 * (1 - t) ** 2
    const a = (way + TURN) * RAD
    const n = (i * (up + 2) + j) * 3
    position.set([Math.sin(a) * far, y, -Math.cos(a) * far], n)
    tone.copy(low).lerp(rock, Math.min(1, Math.max(0, t * 2.6 - 0.45 + 0.5 * spur))).lerp(scree, Math.max(0, 1 - Math.abs(t - 0.52) * 5) * (1 - spur) * 0.9)
    tone.multiplyScalar(0.72 + 0.4 * spur).toArray(colour, n)
  }
  const index: number[] = []
  for (let i = 0; i < across; i++) for (let j = 0; j <= up; j++) {
    const [a, b] = [i * (up + 2) + j, (i + 1) * (up + 2) + j]
    index.push(a, b, b + 1, a, b + 1, a + 1)
  }
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setAttribute('color', new BufferAttribute(colour, 3)).setIndex(index)
  shape.computeVertexNormals()
  to.add(fromGeometry(shape), { name, frame: 'building', finish: 'sierra' })
}

/** The bare limestone mountain in the north, ten kilometres off, a lower range before it under scrub, and the blue ones behind. */
export function mountain(work: Work) {
  const { whole } = work
  const [LOW, ROCK, SCREE] = ['#5d6547', '#98918a', '#b3aa9b']
  range(work, { name: 'far mountain', from: -20, till: 42, across: whole ? 150 : 70, up: whole ? 25 : 9, foot: 6200, top: 9900, back: 11200, high: crest, cut: 0.46, tones: [LOW, ROCK, SCREE] })
  range(work, { name: 'far foothills', from: -16, till: 62, across: whole ? 84 : 30, up: whole ? 7 : 3, foot: 4700, top: 5900, back: 6900, high: (way) => 95 + 190 * wave(way * 0.17 + 3.3) * hump(way, 30, 34) + 46 * wave(way * 0.6), cut: 0.5, tones: ['#56603c', '#66694a', '#7d7659'] })
  range(work, { name: 'far ranges', from: -66, till: 74, across: whole ? 110 : 44, up: 2, foot: 12600, top: 14200, back: 15000, high: (way) => Math.min(1, (way + 66) / 24, (74 - way) / 24) ** 0.8 * (330 + 640 * wave(way * 0.083 + 8) ** 1.3 + 130 * wave(way * 0.37) + 46 * wave(way * 1.1)), cut: 0.3, tones: ['#77797c', '#85878b', '#8d8f92'] })
}

/** A white farm on the hill behind the house, with its walls and cypresses, and the track that winds up to it. */
export function hillFarm({ k, at, plant, whole }: Work) {
  const spot = (way: number, far: number): readonly [number, number] => [Math.sin((way + TURN) * RAD) * far, -Math.cos((way + TURN) * RAD) * far]
  // on a corner of the net that `slopes` lays over the hills, where that lies on the very ground
  const [u, v] = spot(348.1, 3078)
  const y = at(u, v)
  k.group = 'own farm'
  for (const [a, b, c, d, high] of [[-15, -6, 15, 5, 6.5], [15, -5, 27, 4, 4.4], [-25, -4, -15, 12, 4]] as const) {
    k.box('track', [u + a, y - 9, v + b], [u + c, y + high, v + d], WHITE)
    const [low, top, middle] = [y + high, y + high + 2, v + (b + d) / 2]
    k.quad('track', [u + a, low, v + d], [u + c, low, v + d], [u + c, top, middle], [u + a, top, middle], STRAW)
    k.quad('track', [u + c, low, v + b], [u + a, low, v + b], [u + a, top, middle], [u + c, top, middle], STRAW)
  }
  k.box('track', [u - 32, y - 9, v + 19], [u + 30, y + 1.8, v + 19.6], WHITE)
  plant('cypress', [[-30, 8], [31, 2], [33, 8]].map(([a, b]) => ({ at: [u + a, v + b], high: 12, wide: 1.6 })), 0)
  // the track, in bends up the slope
  const steps = whole ? 90 : 36
  const along = (t: number) => spot(348.1 + 5 * (1 - t) * Math.sin(t * 15) + 5 * (1 - t), 1300 + 1760 * t)
  for (let i = 0; i < steps; i++) {
    const [[a, b], [c, d]] = [along(i / steps), along((i + 1) / steps)]
    const long = Math.hypot(c - a, d - b)
    const [p, q] = [(c - a) / long * 4, (d - b) / long * 4]
    const point = (x: number, z: number): Point => [x, at(x, z) + 3.4, z]
    k.quad('track', point(a - q, b + p), point(c - q, d + p), point(c + q, d - p), point(a + q, b - p), '#a08b63')
    k.quad('track', point(a + q, b - p), point(c + q, d - p), point(c - q, d + p), point(a - q, b + p), '#a08b63')
  }
}

/** Across the sea on a clear day: a great rock, and the mountains of Africa. */
export function overSea({ to, at }: Work) {
  const position: number[] = []
  const far = 11_500
  const foot = Math.min(-110, at(0, 2500))
  const line = (from: number, till: number, steps: number, high: (way: number) => number) => {
    for (let i = 0; i < steps; i++) {
      const [p, q] = [i, i + 1].map((n) => {
        const way = from + (till - from) * n / steps
        const a = (way + TURN) * RAD
        return { u: Math.sin(a) * far, v: -Math.cos(a) * far, y: high(way) }
      })
      position.push(p.u, foot, p.v, q.u, foot, q.v, q.u, q.y, q.v, p.u, foot, p.v, q.u, q.y, q.v, p.u, p.y, p.v)
    }
  }
  line(206, 209.2, 14, (way) => -118 + 128 * Math.min(1, (way - 206) * 2.2) * Math.min(1, (209.2 - way) * 0.62) ** 0.7)
  line(195, 222, 50, (way) => -118 + 150 * (0.35 + 0.65 * wave(way * 0.5)) * Math.min(1, (way - 195) / 5, (222 - way) / 5) * 0.72)
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from(position), 3))
  to.add(fromGeometry(shape), { name: 'far over the sea', frame: 'building', finish: 'faraway' })
}

/** Cork oaks and scrub: crowns painted over every steep hillside there is, and trees of their own on the nearest slopes. */
export function slopes({ plant, to, at, whole, detail }: Work) {
  const [round, out] = whole ? [110, 24] : [52, 10]
  const position: number[] = []
  const colour: number[] = []
  const index: number[] = []
  for (let i = 0; i <= round; i++) for (let j = 0; j <= out; j++) {
    const a = i / round * Math.PI * 2
    const far = 420 * (5200 / 420) ** (j / out)
    const [u, v] = [Math.sin(a) * far, -Math.cos(a) * far]
    const step = far * 0.05
    const steep = Math.hypot(at(u + step, v) - at(u - step, v), at(u, v + step) - at(u, v - step)) / (2 * step)
    position.push(u, at(u, v) + 1.5, v)
    const share = Math.min(1, Math.max(0, (steep - 0.05) / 0.12, Math.min(0.6, (at(u, v) - 50) / 160))) * 0.85 * (at(u, v) > -60 ? 1 : 0) * Math.min(1, j / 2)
    colour.push(share, share, share)
    if (i < round && j < out) {
      const [n, m] = [i * (out + 1) + j, (i + 1) * (out + 1) + j]
      index.push(n, m, m + 1, n, m + 1, n + 1)
    }
  }
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from(position), 3)).setAttribute('color', new BufferAttribute(Float32Array.from(colour), 3)).setIndex(index)
  shape.computeVertexNormals()
  to.add(fromGeometry(shape), { name: 'far oaks', frame: 'building', finish: 'maquis' })

  const random = chance(404)
  const spots = Array.from({ length: whole ? 140 : detail.shadows ? 130 : 60 }, () => {
    const [way, far] = [(random() * 360 + TURN) * RAD, 260 + random() ** 1.5 * 1300]
    const high = 5 + random() * 5
    return { at: [Math.sin(way) * far, -Math.cos(way) * far] as const, high, wide: high * (0.45 + random() * 0.2) }
  }).filter(({ at: [u, v] }) => !(Math.abs(u - 20) < 40 && v > -400))
  plant('broad', spots, 0)
}
