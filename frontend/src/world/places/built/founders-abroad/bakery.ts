import type { Point } from '../../kit/building/Faces'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { Clay, type Three } from './Clay'
import { BAKERY, BRICK, LEVELS, PALE } from './measures'
import { blade, strut } from './shapes'

const Y = LEVELS.c
/** The first oven, small and black with smoke, and the second, which it paid for: where, how wide, and its colour. */
export const OVENS = [{ u: 27.05, v: 13.3, r: 0.72, colour: '#2f2825', rim: '#4a3a32' }, { u: 29.75, v: 13.2, r: 1.08, colour: '#c98a68', rim: '#b5886a' }] as const
/** The top of the benches that the ovens stand on. */
const BENCH = 0.72

/** The bakery: a lean-to of brick against the end of the lowest hall, with two domed ovens. It is the story on the card. */
export function bakery({ k, to, whole, detail, random }: Work) {
  const { u0, u1, v0, v1 } = BAKERY
  k.group = 'own bakery'
  k.cap('paving', [[u0, v0], [u1, v0], [u1, v1 + 1.3], [u0, v1 + 1.3]], Y + 0.06, '#8f5a4a')
  k.box('concrete', [u0, Y - 0.1, v1 + 1.2], [u1, Y + 0.059, v1 + 1.34], '#b9b0a3')
  // walls behind and at the far end, each with both its sides
  k.box('handmade', [u0, Y - 0.3, v0], [u1, Y + 3.45, v0 + 0.26], BRICK)
  k.box('handmade', [u1 - 0.26, Y - 0.3, v0], [u1, Y + 1.1, v1 - 0.4], BRICK)
  k.box('concrete', [u1 - 0.32, Y + 1.1, v0], [u1 + 0.06, Y + 1.17, v1 - 0.35], '#b9b0a3')
  blade(k, [u0 - 0.1, u1 + 0.6], [v1 + 0.9, Y + 2.95], [v0 - 0.3, Y + 3.72], 0.1, { top: 'ribbed', under: 'woven', edge: 'painted', paint: '#4f7397', below: '#c8a86a' })
  const beam = Y + 2.9
  for (const u of [u0 + 0.5, u1 - 0.12]) k.box('painted', [u - 0.06, Y, v1 + 0.24], [u + 0.06, beam, v1 + 0.36], '#4f7397')
  strut(k, 'painted', [u0, beam, v1 + 0.3], [u1 + 0.4, beam, v1 + 0.3], 0.09, 0.14, '#4f7397')

  const clay = new Clay(whole ? 1 : detail.shadows ? 0.62 : 0.5)
  for (const { u, v, r, colour, rim } of OVENS) {
    k.box('handmade', [u - r - 0.14, Y, v - r - 0.1], [u + r + 0.14, Y + BENCH - 0.06, v + r + 0.24], PALE)
    k.box('concrete', [u - r - 0.2, Y + BENCH - 0.06, v - r - 0.16], [u + r + 0.2, Y + BENCH, v + r + 0.32], '#a59a8b')
    const dome = Array.from({ length: 9 }, (_, i): readonly [number, number] => [Math.cos(i / 8 * Math.PI / 2) * r, Y + BENCH + Math.sin(i / 8 * Math.PI / 2) * r * 0.92])
    clay.turned('stucco', [u, v], dome, colour, 20, true)
    // its mouth: an arch of clay with the fire behind it, and a darker mark where the smoke comes out
    const [w, front] = [r * 0.42, v + r + 0.07]
    const arch = Array.from({ length: 11 }, (_, i): readonly [number, number] => { const a = i / 10 * Math.PI; return [Math.cos(a) * w, BENCH + w * 0.55 + Math.sin(a) * w * 0.9] })
    const ring = (grow: number) => [[w * grow, BENCH] as const, ...arch.map(([x, y]) => [x * grow, BENCH + (y - BENCH) * (grow > 1 ? 1 + (grow - 1) * 0.8 : 1)] as const), [-w * grow, BENCH] as const]
    const [inner, outer] = [ring(1), ring(1.27)]
    const point = ([x, y]: readonly [number, number], z: number): Three => [u + x, Y + y, z]
    clay.face('glowing', inner.map((each) => point(each, front - 0.05)), '#1f0703')
    for (const [dx, tall, tone] of [[-0.5, 0.5, '#a82a06'], [0.42, 0.62, '#a82a06'], [-0.08, 0.86, '#c4400a'], [-0.28, 0.5, '#e8771a'], [0.2, 0.55, '#e8771a'], [0, 0.42, '#f2a63c']] as const) { // tongues of fire over the embers
      const top = BENCH + w * 1.45 * tall
      clay.face('glowing', [point([(dx - 0.26) * w, BENCH + 0.02], front - 0.035 + tall * 0.01), point([(dx + 0.26) * w, BENCH + 0.02], front - 0.035 + tall * 0.01), point([(dx + 0.17) * w, BENCH + (top - BENCH) * 0.5], front - 0.035 + tall * 0.01), point([(dx + 0.04) * w, top], front - 0.035 + tall * 0.01), point([(dx - 0.2) * w, BENCH + (top - BENCH) * 0.45], front - 0.035 + tall * 0.01)], tone)
    }
    for (const dx of [-0.35, 0.3]) clay.bar('stucco', [u + dx * w - 0.1, Y + BENCH + 0.05, front - 0.02], [u + dx * w + 0.16, Y + BENCH + 0.07, front + 0.05], 0.035, '#2a1a12', 6)
    for (let i = 0; i + 1 < inner.length; i++) {
      clay.face('stucco', [point(inner[i], front + 0.16), point(outer[i], front + 0.16), point(outer[i + 1], front + 0.16), point(inner[i + 1], front + 0.16)], rim)
      clay.face('stucco', [point(outer[i], front + 0.16), point(outer[i], front - 0.5), point(outer[i + 1], front - 0.5), point(outer[i + 1], front + 0.16)], rim)
      clay.face('stucco', [point(inner[i + 1], front + 0.16), point(inner[i + 1], front - 0.06), point(inner[i], front - 0.06), point(inner[i], front + 0.16)], '#7a4630')
    }
    clay.turned('stucco', [u, v - r * 0.35], [[0.14, Y + BENCH + r * 0.7], [0.13, Y + 3.95], [0.19, Y + 4], [0.19, Y + 4.12], [0.1, Y + 4.12]], '#5a4a42', 10)
  }

  // in front a long table with the morning's loaves, sacks of flour, a stack of wood, and a paddle
  const loaf = (x: number, y: number, z: number, long: number, tone: string, turn = 0) => {
    const [c, s] = [Math.cos(turn) * long, Math.sin(turn) * long]
    clay.tube('skin', [[x - c, y + 0.04, z - s, 0.05], [x - c * 0.5, y + 0.065, z - s * 0.5, 0.085, 0.065], [x + c * 0.5, y + 0.065, z + s * 0.5, 0.085, 0.065], [x + c, y + 0.04, z + s, 0.05]], tone, 7, 4, [0, 1, 0])
  }
  const [t0, t1, tz, top] = [27.4, 31, 16.05, Y + 0.84]
  k.box('boards', [t0, top - 0.06, tz - 0.38], [t1, top, tz + 0.38], '#a87b4d', '')
  for (const u of [t0 + 0.2, t1 - 0.2]) for (const v of [tz - 0.3, tz + 0.3]) k.box('painted', [u - 0.04, Y, v - 0.04], [u + 0.04, top - 0.06, v + 0.04], '#6d5138')
  const tones = ['#b9743a', '#c98a48', '#a8622f', '#d09a5a']
  for (let i = 0; i < (whole ? 18 : 9); i++) loaf(t0 + 0.3 + (i % 10) * 0.34 * (whole ? 1 : 1.1), top + (i > 15 ? 0.1 : 0), tz + (i < 10 ? 0.17 : -0.15), 0.2, tones[i % 4], 0.5 + random() * 0.5)
  for (const [u, v] of [[26.2, 16.1], [26.65, 15.75]] as const) clay.tube('canvas', [[u, Y + 0.05, v, 0.2], [u, Y + 0.3, v, 0.25, 0.22], [u, Y + 0.62, v, 0.2, 0.17], [u, Y + 0.74, v, 0.07], [u, Y + 0.8, v, 0.1]], '#cfc1a4', 14, 14)
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) clay.bar('stucco', [32.5 + i * 0.2 + row * 0.1, Y + 0.1 + row * 0.17, 12.2], [32.5 + i * 0.2 + row * 0.1, Y + 0.1 + row * 0.17, 13.5], 0.092, ['#7b5a3f', '#8d6a4b', '#6b4e38'][(i + row) % 3], 6)
  clay.raise(to, 'own bakery')
  rise({ to }, [[29.75, Y + 4.1, 12.8, 1], [27.05, Y + 4.1, 13.05, 0.6]])
}

/** Smoke over a chimney: three sheets that cross, wider as they climb. */
function rise({ to }: Pick<Work, 'to'>, spots: readonly (readonly [u: number, y: number, v: number, size: number])[]) {
  const [position, across]: number[][] = [[], []]
  for (const [u, y, v, size] of spots) for (const turn of [0.2, 1.25, 2.3]) {
    const PIECES = 4
    const at = (s: number, t: number): Point => { const w = (0.16 + 1.3 * t) * size; return [u + Math.cos(turn) * s * w + t * t * 2.2 * size, y + t * 7.5 * size, v + Math.sin(turn) * s * w - t * 0.8] }
    for (let i = 0; i < PIECES; i++) for (const [s, t] of [[-1, i], [1, i], [1, i + 1], [-1, i], [1, i + 1], [-1, i + 1]]) {
      position.push(...at(s, t / PIECES))
      across.push(s, t / PIECES)
    }
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'bakery smoke', frame: 'building', finish: 'smoke' })
}
