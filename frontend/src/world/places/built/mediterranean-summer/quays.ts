import type { Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { onRow, QUAY, ROW, SEABED, SOUTH_ROW, SOUTH_SHORE, SQUARE, towards } from './measures'

const [STONE, COPING, FLOOR] = ['#b5a88f', '#c9bea6', '#a79c8a']
const add = ([u, v]: Spot, [a, b]: Spot, by: number): Spot => [u + a * by, v + b * by]

/** Where the south quay leaves the straight and follows the shore, and where it ends, by their bearings from the middle of its hill. */
const BEND = [-11, 38] as const
const southward = (bearing: number, out: number): Spot => add(SOUTH_SHORE.at, towards(bearing), SOUTH_SHORE.r + out)
const alongSouth = (s: number, out: number): Spot => add(add(SOUTH_ROW.from, towards(SOUTH_ROW.way), s), towards(SOUTH_ROW.way - 90), out)

/** The edge of the quay with the water on its left, from its eastern end round the square to the open quay in the south, and how far in its floor goes there. */
export function edges(steps: number): { edge: Spot; back: Spot }[] {
  const some = <T>(n: number, make: (t: number) => T) => Array.from({ length: n + 1 }, (_, i) => make(i / n))
  return [
    ...some(steps * 2, (t) => { const b = ROW.from - 1.6 + (ROW.to - ROW.from - 2) * t; return { edge: onRow(b, ROW.deep), back: onRow(b, -1) } }),
    { edge: [SQUARE.east, SQUARE.north + 7.5], back: [SQUARE.east - 6, SQUARE.north - 3] },
    { edge: [SQUARE.east, SQUARE.south - 8], back: [SQUARE.east - 6, SQUARE.south + 2] },
    ...some(steps, (t) => ({ edge: alongSouth(4 + 70 * t, SOUTH_ROW.deep), back: alongSouth(4 + 70 * t, -1) })),
    ...some(steps, (t) => { const b = BEND[0] + 1 + (BEND[1] - BEND[0] - 1) * t; return { edge: southward(b, 0), back: southward(b, -7) } }),
  ]
}

/** Quays of pale stone, and the floor of the square that rises to the west. */
export function quays({ k, detail }: Work) {
  const fine = detail.mouldings
  const line = edges(fine ? 18 : 8)
  k.group = 'own quays'
  let run = 0
  line.slice(1).forEach(({ edge: b, back: c }, i) => {
    const { edge: a, back: d } = line[i]
    const W = wall(a, b)
    const metres = [[run + W.length, SEABED], [run, SEABED], [run, QUAY - 0.22], [run + W.length, QUAY - 0.22]] as Spot[]
    k.quad('quayside', W.at(W.length, SEABED), W.at(0, SEABED), W.at(0, QUAY - 0.22), W.at(W.length, QUAY - 0.22), STONE, metres)
    k.block('plain', W, -0.02, W.length + 0.02, QUAY - 0.22, QUAY + 0.02, -0.55, 0.07, COPING)
    const at = ([u, v]: Spot): [number, number, number] => [u, QUAY, v]
    k.quad('paving', at(b), at(a), at(d), at(c), FLOOR)
    run += W.length
  })
  // the wall that holds the wood back from the open quay
  const from = BEND[0] - 1
  const n = fine ? 16 : 7
  for (let i = 0; i < n; i++) {
    const [b0, b1] = [from + (BEND[1] - from) * i / n, from + (BEND[1] - from) * (i + 1) / n]
    const W = wall(southward(b1, -6.9), southward(b0, -6.9))
    const top = QUAY + 2.5
    k.face('rubble', W, 0, W.length, QUAY - 0.5, top, 0, '#a99c84')
    k.block('plain', W, -0.03, W.length + 0.03, top, top + 0.16, -0.5, 0.08, COPING)
    const [c, d] = [southward(b0, -22), southward(b1, -22)]
    const [p, q] = [southward(b0, -7.3), southward(b1, -7.3)]
    k.quad('plain', [q[0], top, q[1]], [p[0], top, p[1]], [c[0], top + 0.1, c[1]], [d[0], top + 0.1, d[1]], '#4a5230')
  }
  for (const end of [0, line.length - 1]) { // where it stops
    const { edge, back } = line[end]
    const W = end ? wall(edge, back) : wall(back, edge)
    k.face('quayside', W, 0, W.length, SEABED, QUAY, 0, STONE)
  }
  // the square
  const { east, west, north, south } = SQUARE
  const [n0, n1] = [fine ? 8 : 3, 1]
  const floor = (u: number) => QUAY + 0.01 + 1.45 * Math.max(0, (east - 7 - u) / (east - 7 - west))
  for (let i = 0; i < n0; i++) for (let j = 0; j < n1; j++) {
    const [u0, u1] = [east - 0.5 - (east - 0.5 - west + 1.5) * i / n0, east - 0.5 - (east - 0.5 - west + 1.5) * (i + 1) / n0]
    k.quad('pebbles', [u1, floor(u1), south + 2], [u0, floor(u0), south + 2], [u0, floor(u0), north - 3], [u1, floor(u1), north - 3], '#8d8a82')
  }
}
