import { Vector3 } from 'three'
import { FALLS, half, MAIN, PLATFORM, RISE, sheer, STAIR, waveEdge, WAVES } from '../../world/places/built/aqualot/lines'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { type Fine, pane } from './yachtSkin'

// From the pool down to the sea: terraces whose edges run like waves, with water that falls from one to the next down the middle and a stair on either side.

const riser = finish('#d9c6cd', 0.5, { glow: 0.16 })
const edgeLight = finish('#ffe3c2', 0.6, { glow: 2 })
/** Water that runs, and water that falls: paler, and lit from behind. */
const still = { ...P.poolWater, glow: 0.75 }
const falling = finish('#b9b4dc', 0.18, { glow: 0.42 })
/** Inside of her own side. */
const inner = (x: number) => half(x, Math.max(1, sheer(x))) - 0.34

/** The terrace's floor begins here for the last of them, under the pool deck. */
const DECK_FROM = 21

export function stern(s: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const across = high ? 30 : fine === 'low' ? 18 : 12
  const places = Array.from({ length: across + 1 }, (_, i) => -1 + 2 * i / across)
  const at = (x: number, place: number, y: number) => [x, y, place * inner(x)] as const
  // the platform at the water, with a soft after end, and a line of light just above the sea
  const back = (place: number) => 0.1 + 2.1 * Math.abs(place) ** 3.2
  places.slice(1).forEach((b, i) => {
    const a = places[i]
    const wide = (place: number, x: number) => place * (half(x, 1.4) + 0.02)
    const spot = (place: number, x: number, y: number) => [x, y, wide(place, x)] as const
    pane(s, [spot(a, back(a), -0.7), spot(b, back(b), -0.7), spot(b, back(b), 0.95), spot(a, back(a), 0.95)], P.hullWhite)
    pane(s, [spot(a, back(a) - 0.02, 0.95), spot(b, back(b) - 0.02, 0.95), spot(b, back(b) - 0.02, fine === 'far' ? 1.25 : 1.1), spot(a, back(a) - 0.02, fine === 'far' ? 1.25 : 1.1)], edgeLight)
    pane(s, [spot(a, back(a), 1.1), spot(b, back(b), 1.1), spot(b, back(b), PLATFORM), spot(a, back(a), PLATFORM)], P.teak)
    pane(s, [spot(a, back(a), PLATFORM), spot(b, back(b), PLATFORM), at(waveEdge(0, b) + 0.5, b, PLATFORM), at(waveEdge(0, a) + 0.5, a, PLATFORM)], P.teak)
  })
  for (let n = 0; n < WAVES; n++) {
    const y = PLATFORM + (n + 1) * RISE
    const edge = (place: number) => waveEdge(n, place)
    const next = (place: number) => (n + 1 < WAVES ? waveEdge(n + 1, place) + 0.4 : DECK_FROM)
    places.slice(1).forEach((b, i) => {
      const a = places[i]
      const LIP = fine === 'far' ? 0.3 : 0.13
      const wet = Math.abs(a + b) / 2 < FALLS
      pane(s, [at(edge(a) + 0.16, a, y - RISE), at(edge(b) + 0.16, b, y - RISE), at(edge(b) + 0.16, b, y - 0.1), at(edge(a) + 0.16, a, y - 0.1)], riser, [0.1, 0.62])
      pane(s, [at(edge(a), a, y), at(edge(b), b, y), at(next(b), b, y), at(next(a), a, y)], P.teak)
      pane(s, [at(edge(a), a, y - LIP), at(edge(b), b, y - LIP), at(edge(b), b, y), at(edge(a), a, y)], fine === 'far' && !wet ? edgeLight : P.teak)
      if (fine !== 'far') pane(s, [at(edge(a) + 0.07, a, y - LIP - 0.13), at(edge(b) + 0.07, b, y - LIP - 0.13), at(edge(b) + 0.07, b, y - LIP), at(edge(a) + 0.07, a, y - LIP)], edgeLight)
    })
    falls(s, fine, n, y, edge, next)
    if (fine !== 'far') stairs(s, high ? 4 : 2, y, edge)
  }
}

/** A shallow pool on each terrace, and the sheet of water that leaves it over the edge. */
function falls(s: Sculptor, fine: Fine, n: number, y: number, edge: (place: number) => number, next: (place: number) => number): void {
  const count = fine === 'high' ? 10 : 6
  const places = Array.from({ length: count + 1 }, (_, i) => (-1 + 2 * i / count) * FALLS)
  const at = (x: number, place: number, up: number) => [x, up, place * inner(x)] as const
  const deep = y + 0.05
  places.slice(1).forEach((b, i) => {
    const a = places[i]
    const head = (place: number) => (n + 1 < WAVES ? next(place) - 0.25 : 19.2)
    const vs = [at(edge(a) - 0.1, a, deep), at(edge(b) - 0.1, b, deep), at(head(b), b, deep), at(head(a), a, deep)].map(([x, up, z]) => s.vertex(new Vector3(x, up, z), new Vector3(0, 1, 0), still))
    s.quad(vs[0], vs[1], vs[2], vs[3])
    pane(s, [at(edge(a) - 0.34, a, y - RISE + 0.04), at(edge(b) - 0.34, b, y - RISE + 0.04), at(edge(b) - 0.1, b, deep), at(edge(a) - 0.1, a, deep)], falling, [0.75, 0.3])
  })
  if (fine !== 'high') return
  // the rim of white stone on either side of it
  for (const side of [-1, 1]) {
    const z = side * (FALLS * inner(edge(FALLS)) + 0.14)
    box(s, [edge(FALLS) - 0.06, next(FALLS) - 0.3], [y, y + 0.14], [z - 0.14, z + 0.14], P.paleStone)
  }
}

/** Treads from one terrace to the next, drawn back into the hollow of its edge. */
function stairs(s: Sculptor, treads: number, y: number, edge: (place: number) => number): void {
  const [from, to] = STAIR
  const front = edge((from + to) / 2)
  const wide = inner(front)
  for (const side of [-1, 1]) for (let i = 1; i < treads; i++) {
    const reach = front - (treads - i) * 0.34
    box(s, [reach, front + 0.5], [y - RISE, y - RISE + RISE * i / treads], [Math.min(side * from, side * to) * wide, Math.max(side * from, side * to) * wide], P.teak)
  }
}

/** The pool that feeds it all: thirteen metres of it, with round ends, in a rim of pale stone and a little above the deck. */
export function pool(s: Sculptor, fine: Fine): void {
  const count = fine === 'high' ? 14 : 8
  const ring = (grow: number) => Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const x = 19 + 14 * t
    const w = (2.05 + 0.35 * Math.sin(Math.PI * t) + 0.25 * Math.sin(Math.PI * 3 * t)) * Math.min(1, ((33 - x) / 1.9) ** 0.5 || 0)
    return [x + (i === count ? grow : 0), w + grow] as const
  })
  const [water, rim] = [ring(0), ring(0.42)]
  const y = MAIN + 0.26
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const four = (a: readonly (readonly [number, number])[], ya: number, b: typeof a, yb: number) => {
      const own = [[a[i][0], ya, side * a[i][1]], [a[i + 1][0], ya, side * a[i + 1][1]], [b[i + 1][0], yb, side * b[i + 1][1]], [b[i][0], yb, side * b[i][1]]] as const
      return side > 0 ? own : [own[1], own[0], own[3], own[2]]
    }
    pane(s, four(rim, MAIN, rim, y), P.paleStone)
    pane(s, four(rim, y, water, y), P.paleStone)
  }
  water.slice(1).forEach(([x1, w1], i) => {
    const [x0, w0] = water[i]
    pane(s, [[x0, y - 0.06, w0], [x1, y - 0.06, w1], [x1, y - 0.06, -w1], [x0, y - 0.06, -w0]], { ...still, glow: 1 })
  })
}
