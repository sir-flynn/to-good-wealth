import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import type { Random } from '../../kit/random'
import type { Work } from '../kind'
import { cloth } from './cloths'
import { turf } from './links'

// What is put up for the week of the tournament: a small plain stand, a board that says nothing, and flags of one colour each.

/** The stand's middle at its front, behind the last green; the way it looks (nought is south, and more is towards the west), its length, and its rows of seats. */
const STAND = { at: [-16.2, 39.5] as Spot, turn: 1.5, long: 17, rows: 6 }
const [DEEP, RISE, FOOT] = [0.82, 0.42, 1.15]
const [C, S] = [Math.cos(STAND.turn), Math.sin(STAND.turn)]
/** From along its front and back from it. */
const spot = (x: number, back: number): Spot => [STAND.at[0] + C * x + S * back, STAND.at[1] + S * x - C * back]
const floor = (at: Work['at']) => Math.max(...[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, b]) => at(...spot(x * STAND.long / 2, b * STAND.rows * DEEP))))
const taken = (x: number) => Math.abs(x) > 0.7 // a flight of steps goes up the middle

/** Where somebody sits in it, and which way they look. */
export function seats(ground: Work['at'], random: Random, full: number): [u: number, y: number, v: number, turn: number][] {
  const y = floor(ground) + FOOT
  const all: [number, number, number, number][] = []
  for (let row = 0; row < STAND.rows; row++) for (let x = -STAND.long / 2 + 0.5; x < STAND.long / 2 - 0.3; x += 0.58) {
    if (!taken(x) || random() > 0.78 * full) continue
    const [u, v] = spot(x + (random() - 0.5) * 0.12, row * DEEP + 0.5)
    all.push([u, y + row * RISE + 0.44, v, -STAND.turn])
  }
  return all
}

export function stand(work: Work) {
  const { k, detail } = work
  k.group = 'own stand'
  const [H, D] = [STAND.long / 2, STAND.rows * DEEP + 0.5]
  const y0 = floor(work.at)
  const at = (x: number, y: number, back: number): Point => {
    const [u, v] = spot(x, back)
    return [u, y, v]
  }
  /** A box in the stand's own axes. */
  const box = (finish: string, [x0, a, b0]: Point, [x1, b, b1]: Point, colour: string) => {
    const p = (x: number, y: number, z: number) => at(x, y, z)
    k.quad(finish, p(x0, a, b0), p(x1, a, b0), p(x1, b, b0), p(x0, b, b0), colour)
    k.quad(finish, p(x1, a, b1), p(x0, a, b1), p(x0, b, b1), p(x1, b, b1), colour)
    k.quad(finish, p(x1, a, b0), p(x1, a, b1), p(x1, b, b1), p(x1, b, b0), colour)
    k.quad(finish, p(x0, a, b1), p(x0, a, b0), p(x0, b, b0), p(x0, b, b1), colour)
    k.quad(finish, p(x0, b, b0), p(x1, b, b0), p(x1, b, b1), p(x0, b, b1), colour)
    k.quad(finish, p(x0, a, b1), p(x1, a, b1), p(x1, a, b0), p(x0, a, b0), colour)
  }
  const [GREEN, PALE, STEEL] = ['#33503f', '#d9d4c4', '#8f9496']
  const base = y0 + FOOT
  // its sides are closed with green cloth up to the seats, and so is its front
  box('canvas', [-H, y0 - 1.4, 0], [H, base, 0.06], GREEN)
  for (const x of [-H, H - 0.06]) for (let row = 0; row < STAND.rows; row++) box('canvas', [x, y0 - 1.4, row * DEEP], [x + 0.06, base + row * RISE + 0.1, (row + 1) * DEEP + (row === STAND.rows - 1 ? 0.5 : 0)], GREEN)
  for (let row = 0; row < STAND.rows; row++) {
    const y = base + row * RISE
    box('boards', [-H, y - 0.06, row * DEEP], [H, y, (row + 1) * DEEP + 0.02], '#8d8674')
    for (const [a, b] of [[-H + 0.15, -0.7], [0.7, H - 0.15]]) box('painted', [a, y + 0.36, row * DEEP + 0.36], [b, y + 0.42, row * DEEP + 0.7], PALE)
    box('painted', [-0.6, y, row * DEEP + 0.4], [0.6, y + RISE / 2, (row + 1) * DEEP], '#a8a18e')
  }
  const high = base + STAND.rows * RISE
  box('canvas', [-H, y0 - 1.4, D], [H, high + 0.9, D + 0.06], GREEN)
  // rails at its front and its ends, and posts
  const post = (x: number, back: number, a: number, b: number) => box('iron', [x - 0.03, a, back - 0.03], [x + 0.03, b, back + 0.03], STEEL)
  for (let i = 0; i <= 8; i++) post(-H + i * H / 4, 0.03, base, base + 0.95)
  for (const h of [0.5, 0.92]) box('iron', [-H, base + h, 0], [H, base + h + 0.05, 0.05], STEEL)
  for (const x of [-H + 0.03, H - 0.03]) {
    for (let row = 1; row <= STAND.rows; row += detail.mouldings ? 1 : 3) post(x, row * DEEP, base + (row - 1) * RISE, base + row * RISE + 0.75)
    for (const h of [0.45, 0.92]) {
      const [a, b] = [at(x, base + h, 0), at(x, high + h, D)]
      for (const side of [-1, 1]) {
        const o = (p: Point, y: number): Point => [p[0] + C * 0.025 * side, p[1] + y, p[2] + S * 0.025 * side]
        const [p, q] = side > 0 ? [a, b] : [b, a]
        k.quad('iron', o(p, 0), o(q, 0), o(q, 0.05), o(p, 0.05), STEEL)
      }
    }
  }
  board(work)
  flags(work, [[-H, D], [-H / 2, D], [0, D], [H / 2, D], [H, D]].map(([x, back]) => [...spot(x, back), high + 0.8] as const))
}

/** The board beside the stand: rows of plain plates, pale and a few red, and not a word. */
function board({ k, detail, at: ground }: Work) {
  const [u, v] = [-12.6, 54.5]
  k.group = 'own board'
  const y = ground(u, v)
  const [W, H] = [3.5, 4.6]
  const turn = 1.5
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (x: number, h: number, out: number): Point => [u + c * x - s * out, y + h, v + s * x + c * out]
  const slab = (x0: number, h0: number, x1: number, h1: number, a: number, b: number, colour: string, finish = 'painted') => {
    k.quad(finish, at(x0, h0, b), at(x1, h0, b), at(x1, h1, b), at(x0, h1, b), colour)
    k.quad(finish, at(x1, h0, a), at(x0, h0, a), at(x0, h1, a), at(x1, h1, a), colour)
    k.quad(finish, at(x1, h0, b), at(x1, h0, a), at(x1, h1, a), at(x1, h1, b), colour)
    k.quad(finish, at(x0, h0, a), at(x0, h0, b), at(x0, h1, b), at(x0, h1, a), colour)
    k.quad(finish, at(x0, h1, b), at(x1, h1, b), at(x1, h1, a), at(x0, h1, a), colour)
    k.quad(finish, at(x0, h0, a), at(x1, h0, a), at(x1, h0, b), at(x0, h0, b), colour)
  }
  for (const x of [-W + 0.3, W - 0.45]) slab(x, -0.6, x + 0.15, 1.5, -0.25, -0.1, '#5a5f58')
  slab(-W, 1.3, W, 1.3 + H, -0.3, 0, '#2f4a3b')
  slab(-W - 0.12, 1.3 + H, W + 0.12, 1.45 + H, -0.4, 0.14, '#e2ddcf')
  for (let row = 0; row < 8; row++) {
    const h = 1.55 + row * 0.53
    slab(-W + 0.25, h, 0.2, h + 0.4, 0, 0.03, '#e2dccb')
    if (!detail.mouldings) continue
    for (let i = 0; i < 6; i++) slab(0.4 + i * 0.49, h, 0.8 + i * 0.49, h + 0.4, 0, 0.03, (row * 5 + i * 3) % 7 === 0 ? '#a8402f' : '#e2dccb')
  }
}

/** Plain flags on thin poles: over the stand, and a few by the rails. */
function flags({ k, to, whole }: Work, above: readonly (readonly [u: number, v: number, y: number])[]) {
  k.group = 'own flag poles'
  const COLOURS = ['#c9a23e', '#2f4d78', '#e6e1d3', '#a3352c', '#3f6a4e']
  const all = [...above.map(([u, v, y]) => [u, v, y, 3.4] as const), ...([[-99, 77.6], [-142, 77.6], [-186, 77.6], [-17.3, 24.6], [-14.4, 73.4]] as const).slice(0, whole ? 5 : 2).map(([u, v]) => [u, v, turf(Math.min(u, -17), 76.4) - 0.1, 7.2] as const)]
  const cloths: Stand[] = all.map(([u, v, y, high], i) => {
    k.lathe('white', u, v, [[0.05, y - 0.3], [0.035, y + high], [0.07, y + high + 0.04], [0, y + high + 0.14]], '#dedacf', whole ? 6 : 4)
    return { at: [u, y + high - 0.52, v], turn: -0.3 + i * 0.07, colour: new Color(COLOURS[i % COLOURS.length]) }
  })
  to.crowd(to.shape('plain flag', () => cloth(1.5, 0.95)), cloths, { name: 'own flags', frame: 'building', finish: 'plainFlag', casts: true })
}
