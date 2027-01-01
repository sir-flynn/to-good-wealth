import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { inside } from '../../plain/level'
import { flat } from '../curves'
import type { Work } from '../kind'
import { CEILING, DECK, finely, FLOOR, HALL } from './measures'
import { type At, Solid } from './Solid'

const TURN = Math.PI
/** A flat ground seen from above, or from below. */
export function level(s: Solid, finish: string, ring: readonly Spot[], y: number, colour: string, up = true) {
  const points = ring.map(([u, v]): At => [u, y, v])
  const metres = ring.map(([u, v]): [number, number] => [u, v])
  if (up) s.sheet(finish, points.reverse(), metres.reverse(), colour)
  else s.sheet(finish, points, metres, colour)
}
/** Upright faces round a ground, seen from outside, or from inside it. */
export function fence(s: Solid, finish: string, ring: readonly Spot[], y0: number, y1: number, colour: string, { inwards = false, closed = true, foot = y0 } = {}) {
  let run = 0
  ring.slice(0, closed ? undefined : -1).forEach(([u, v], i) => {
    const [p, q] = ring[(i + 1) % ring.length]
    const long = Math.hypot(p - u, q - v)
    const corners: At[] = [[p, y0, q], [u, y0, v], [u, y1, v], [p, y1, q]]
    const metres: [number, number][] = [[run + long, y0 - foot], [run, y0 - foot], [run, y1 - foot], [run + long, y1 - foot]]
    if (inwards) s.sheet(finish, corners.reverse(), metres.reverse(), colour)
    else s.sheet(finish, corners, metres, colour)
    run += long
  })
}

/** Two floors of books under the slice: oak, bookcases in rows, red and yellow chairs, round columns, and the bell over the inner stair. */
export function hall({ to, random, detail }: Work) {
  const whole = finely(detail)
  const s = new Solid(finely(detail) ? 10 : 7)
  level(s, 'oak', HALL, DECK + 0.06, '#b0804e')
  fence(s, 'concrete', HALL, DECK, DECK + 0.06, '#8d8b86')
  const upper = offset(HALL, -0.5)
  level(s, 'oak', upper, FLOOR + 0.12, '#b0804e')
  level(s, 'ceiling', upper, FLOOR - 0.34, '#cfc8ba', false)
  fence(s, 'lead', upper, FLOOR - 0.34, FLOOR + 0.12, '#34383a')
  level(s, 'ceiling', HALL, CEILING - 0.1, '#d6d0c3', false)
  // a core of pale walls with the lifts and the quiet rooms, so that nobody sees straight through
  for (const [u, v, a, b, colour] of [[-14, -4, 9, 5, '#d9cdb6'], [20, 14, 6, 10, '#c9a24c'], [8, -30, 8, 4, '#d9cdb6'], [-26, 30, 5, 7, '#a8452f']] as const) s.box('warm', [u - a, DECK, v - b], [u + a, CEILING - 0.1, v + b], colour, 'tb')
  const posts: At[] = []
  offset(HALL, -2.6).forEach(([u, v], i, ring) => {
    const [p, q] = ring[(i + 1) % 7]
    const n = Math.round(Math.hypot(p - u, q - v) / 9)
    for (let m = 0; m < n; m++) posts.push([u + (p - u) * m / n, 0, v + (q - v) * m / n])
  })
  for (const [u, , v] of posts) s.lathe('warm', [u, v], [[0.35, DECK], [0.35, CEILING]], '#b5b0a5', whole ? 12 : 7)
  // the bronze tube that is struck whenever a child is born in the town
  s.pipe('gilt', [[-30, 10.2, 6], [-23, 12, 3.4]], 0.42, '#8a6432', whole ? 14 : 8)
  for (const at of [[-29, 10.9, 5.6], [-24, 12.2, 3.8]] as At[]) s.pipe('iron', [at, [at[0], CEILING, at[2]]], 0.03, '#2b2a28', 4)
  s.raise(to, 'own hall', { casts: false })

  const room = flat(offset(HALL, -4.2))
  const free = (u: number, v: number) => inside(room, u, v) && !(Math.abs(u + 14) < 12 && Math.abs(v + 4) < 7) && !(Math.abs(u - 20) < 9 && Math.abs(v - 14) < 12) && !(Math.abs(u - 8) < 11 && Math.abs(v + 30) < 6) && !(Math.abs(u + 26) < 8 && Math.abs(v - 30) < 9)
  const [cases, chairs]: Stand[][] = [[], []]
  for (const y of [DECK + 0.06, FLOOR + 0.12]) for (let u = -52; u < 54; u += 8.2) for (let v = -46; v < 52; v += 4.6) {
    const [a, b] = [u + random() * 1.4, v + random() * 0.6]
    const edge = !free(a + 6, b) || !free(a - 6, b) || !free(a, b - 5) || !free(a, b + 5)
    if (!free(a + 3, b) || !free(a - 3, b) || (random() < 0.24)) continue
    cases.push({ at: [a, y, b], turn: edge && random() < 0.5 ? TURN / 2 : 0 })
  }
  const glass = offset(HALL, -1.5)
  for (const y of [DECK + 0.06, FLOOR + 0.12]) glass.forEach(([u, v], i) => {
    const [p, q] = glass[(i + 1) % 7]
    const n = Math.round(Math.hypot(p - u, q - v) / (detail.mouldings ? 2.3 : whole ? 4 : 9))
    for (let m = 1; m < n; m++) if (random() < 0.62) chairs.push({ at: [u + (p - u) * m / n + random(), y, v + (q - v) * m / n + random()], turn: random() * 6.3, colour: new Color(['#b3291f', '#d6a01e', '#b3291f', '#d8d2c4', '#2f6f73'][Math.floor(random() * 5)]) })
  })
  const shelf = new Solid()
  const [w, d, h] = [2.9, 0.36, 2.16]
  shelf.sheet('shelves', [[-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d]], [[0, 0], [w * 2, 0], [w * 2, h], [0, h]], '#3b2a1e')
  shelf.sheet('shelves', [[w, 0, -d], [-w, 0, -d], [-w, h, -d], [w, h, -d]], [[7, 0], [7 + w * 2, 0], [7 + w * 2, h], [7, h]], '#3b2a1e')
  for (const side of [1, -1]) shelf.sheet('shelves', [[w * side, 0, d * side], [w * side, 0, -d * side], [w * side, h, -d * side], [w * side, h, d * side]], [[0, -1], [0, -1], [0, -1], [0, -1]], '#4a3526')
  shelf.sheet('shelves', [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]], [[0, -1], [0, -1], [0, -1], [0, -1]], '#4a3526')
  shelf.raiseCrowd(to, 'own bookcases', cases, { receives: true })
  const chair = new Solid()
  chair.box('warm', [-0.36, 0.36, -0.36], [0.36, 0.5, 0.36], '#ffffff')
  chair.box('warm', [-0.36, 0.5, -0.42], [0.36, 0.98, -0.3], '#ffffff', 'b')
  if (detail.mouldings) for (const u of [-0.28, 0.28]) for (const v of [-0.28, 0.28]) chair.box('warm', [u - 0.03, 0, v - 0.03], [u + 0.03, 0.36, v + 0.03], '#555555', 'tb')
  chair.raiseCrowd(to, 'own chairs', chairs)

  const panes = new Solid()
  fence(panes, 'glassroof', HALL, DECK + 0.06, CEILING - 0.1, '#2b3032', { foot: DECK + 0.06 })
  panes.raise(to, 'own glass', { casts: false, receives: false })
}
