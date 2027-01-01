import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import { rail, surround } from '../../kit/building/classical'
import type { Work } from '../kind'
import { LANES, NEAR, road, SHADE, WHITE } from './measures'
import { glass, rim } from './palais'
import { palms } from './trees'

// Over the road: the white grand hotel opposite the steps, and the wall of flats with long balconies that runs on beside it.

/** The corners of a box by its places along the road, clockwise from above, its first side towards the Palais. */
const ringOf = (s0: number, t0: number, s1: number, t1: number): Spot[] => [road(s1, t0), road(s0, t0), road(s0, t1), road(s1, t1)]

/** A floor that reaches out from a wall, with its underside, and a railing or a white front on it. */
function balcony({ k }: Work, W: Wall, s0: number, s1: number, y: number, deep: number, front: string | null) {
  k.block('painted', W, s0, s1, y - 0.18, y, 0, deep, WHITE)
  if (front) {
    k.block('painted', W, s0, s1, y, y + 1, deep - 0.1, deep, front, 'b')
    k.face('painted', wall(W.spot(s1, deep - 0.1), W.spot(s0, deep - 0.1)), 0, s1 - s0, y, y + 1, 0, SHADE)
  } else rail(k, [W.spot(s1, 0), W.spot(s1, deep - 0.05), W.spot(s0, deep - 0.05), W.spot(s0, 0)], y, 1, '#3a4046')
}

/** A striped blind, let down over a window. */
function blind({ k }: Work, W: Wall, s0: number, s1: number, y: number, out: number, colour: string, drop = 0.9) {
  const n = k.fine ? Math.max(2, Math.round((s1 - s0) / 0.34)) : 1
  for (let i = 0; i < n; i++) {
    const [a, b] = [s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n]
    const tone = i % 2 ? '#efeae0' : colour
    k.quad('canvas', W.at(b, y - drop, out + 1.25), W.at(a, y - drop, out + 1.25), W.at(a, y, out), W.at(b, y, out), tone)
    k.quad('canvas', W.at(b, y - drop - 0.22, out + 1.25), W.at(a, y - drop - 0.22, out + 1.25), W.at(a, y - drop, out + 1.25), W.at(b, y - drop, out + 1.25), tone)
  }
}

const [STOREY, GROUND, FLOORS] = [3.15, 5.2, 7]
/** Nine storeys of white stucco, round at its corner, with arched windows at the top and a forecourt with palms. */
function hotel(work: Work) {
  const { k, at, lamps, whole } = work
  k.group = NEAR
  const [s0, s1, t0, t1, R] = [44, 104, LANES.houses, 112, 7]
  const base = at(...road(70, t0))
  const corner = Array.from({ length: 7 }, (_, i): Spot => {
    const a = i / 6 * Math.PI / 2
    return road(s0 + R - Math.sin(a) * R, t0 + R - Math.cos(a) * R)
  })
  const ring = [road(s1, t0), ...corner, road(s0, t1), road(s1, t1)]
  const top = base + GROUND + FLOORS * STOREY
  const lid = top + 3.9
  k.trim = { finish: 'painted', colour: WHITE, reveal: '#bdb8ad' }
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % ring.length])
    const round = W.length < 4
    const bays = round ? 1 : Math.round(W.length / 3.9)
    const middle = (n: number) => (n + 0.5) * W.length / bays
    const back = i >= ring.length - 2
    const list: Opening[] = []
    for (let n = 0; n < bays; n++) {
      list.push({ s: middle(n), w: round ? 1.1 : 2.3, y0: base + 0.3, y1: base + 4, nx: 2, ny: 3, type: 4, floor: 0, sill: false })
      if (back && !whole) continue
      for (let f = 0; f < FLOORS; f++) list.push({ s: middle(n), w: round ? 1 : 1.5, y0: base + GROUND + f * STOREY + 0.12, y1: base + GROUND + f * STOREY + 2.4, nx: 2, ny: 3, floor: f + 1, sill: false })
      list.push({ s: middle(n), w: round ? 1 : 1.7, y0: top + 0.4, y1: top + 2.5, nx: 2, ny: 2, floor: FLOORS + 1, sill: false })
    }
    k.front('stucco', W, base - 1, lid, list, '#e8e4da')
    if (back) return
    for (let n = 0; n < bays; n++) {
      if (k.fine && !round) surround(k, W, { s: middle(n), w: 1.7, y0: top + 0.4, y1: top + 2.5 }, 'bow', { colour: WHITE })
      if (round) continue
      if (whole || i === 0) for (let f = 1; f < FLOORS; f++) if (!whole || n % 5 !== 2 || f === 1) balcony(work, W, middle(n) - 1.15, middle(n) + 1.15, base + GROUND + f * STOREY + 0.08, 0.95, null)
      if (k.fine) blind(work, W, middle(n) - 1.3, middle(n) + 1.3, base + 4.3, 0.02, '#c9b27a', 0.7)
    }
  })
  const line = ring.slice(0, -1)
  for (const [y, out] of [[base + GROUND - 0.3, 0.5], [top - 0.1, 0.65], [lid - 0.1, 0.9]]) k.sweep('painted', line, [[0, y - 0.3], [out, y], [out, y + 0.25], [0, y + 0.3]], WHITE, false)
  rim(k, 'painted', ring, lid, lid + 1, WHITE, true, 0.1)
  k.cap('concrete', ring, lid + 0.2, '#b5afa3')
  const attic = offset(ring, -5)
  for (let i = 0; i < attic.length; i++) {
    const W = wall(attic[i], attic[(i + 1) % attic.length])
    k.face('stucco', W, 0, W.length, lid, lid + 3.2, 0, '#dcd7cb')
  }
  k.cap('concrete', attic, lid + 3.2, '#a9a398')
  // the forecourt: a low wall, a roof over the door, lamps and palms
  const F = wall(road(s1, t0), road(s0, t0))
  const door = F.length / 2
  k.block('painted', F, door - 6, door + 6, base + 4.3, base + 4.8, 0, 5, WHITE)
  k.block('burning', F, door - 5.6, door + 5.6, base + 4.24, base + 4.3, 0.4, 4.6, '#7a5c38')
  for (const s of [door - 5.5, door + 5.5]) k.lathe('painted', ...F.spot(s, 4.6), [[0.22, base], [0.2, base + 4.3]], WHITE, 8)
  palms(work, [[48, 74.5], [56, 74], [62, 74.5], [84, 74], [92, 74.5], [100, 74]].map(([s, t]) => ({ at: road(s, t), high: 9 + (s % 3) })))
  for (const s of [52, 66, 82, 96]) {
    const [u, v] = road(s, 73)
    k.lathe('iron', u, v, [[0.12, base], [0.05, base + 0.4], [0.05, base + 3.2]], '#2c3136', 6)
    lamps.push({ u, v, y: base + 3.4, round: true })
  }
}

const BLINDS = ['#3f6f8f', '#c98a4b', '#5d7f62', '#8d97a3', '#d0a44c']
interface Flats { s0: number; s1: number; floors: number; wall: string; front: string; blind: number; bay: number; lower?: number }
/** Flats over shops, every storey with a balcony along the whole of its front. */
function flats(work: Work, { s0, s1, floors, wall: colour, front, blind: tone, bay }: Flats, own: number) {
  const { k, at, whole } = work
  k.group = NEAR
  const [t0, t1, high, shop] = [LANES.houses - 1, 100, 2.95, 4.2]
  const base = at(...road((s0 + s1) / 2, t0))
  const ring = ringOf(s0, t0, s1, t1)
  const top = base + shop + floors * high
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    const sea = i === 0
    const bays = Math.max(1, Math.round(W.length / (sea ? bay : 4.2)))
    const list: Opening[] = []
    for (let n = 0; n < bays; n++) for (let f = 0; f < floors; f++) {
      const s = (n + 0.5) * W.length / bays
      if (sea) list.push({ s, w: bay * 0.68, y0: base + shop + f * high + 0.05, y1: base + shop + f * high + 2.35, nx: 2, ny: 1, type: 4, floor: f + 1, recess: 0.25, sill: false })
      else if (whole || (n + f) % 2) list.push({ s, w: 1.2, y0: base + shop + f * high + 0.8, y1: base + shop + f * high + 2.2, nx: 2, ny: 2, floor: f + 1 })
    }
    k.front('stucco', W, base + shop, top, list, colour)
    if (!sea) return void k.face('stucco', W, 0, W.length, base - 1, base + shop, 0, colour)
    glass(k, W, 0, W.length, base + 0.3, base + 3.3, { floor: base, colour: '#5d6f78', frames: 3 })
    k.block('painted', W, 0, W.length, base + 3.3, base + shop, 0, 0.5, SHADE)
    k.face('stucco', W, 0, W.length, base - 1, base + 0.3, 0.05, '#8e877b')
    for (let n = 0; n < bays; n++) if ((n + own) % 3) blind(work, W, n * W.length / bays + 0.2, (n + 1) * W.length / bays - 0.2, base + 3.4, 0.5, BLINDS[(own + n) % BLINDS.length], 0.8)
    for (let f = 0; f < floors; f++) {
      const y = base + shop + f * high
      balcony(work, W, 0.1, W.length - 0.1, y, 1.9, f % 2 && own % 2 ? null : front)
      if (!k.fine) continue
      for (let n = 0; n <= bays; n += 2) k.block('painted', W, Math.min(W.length - 0.25, n * W.length / bays + 0.1), Math.min(W.length - 0.1, n * W.length / bays + 0.25), y, y + high - 0.18, 0, 1.8, front)
      for (let n = 0; n < bays; n++) if ((n * 7 + f * 5 + own) % 11 < 4) blind(work, W, n * W.length / bays + 0.3, (n + 1) * W.length / bays - 0.3, y + high - 0.25, 0.7, BLINDS[(tone + (n % 4 ? 0 : 1)) % BLINDS.length])
    }
  })
  rim(k, 'painted', ring, top, top + 1, front, true, sea(own))
  k.cap('concrete', ring, top + 0.1, '#b5afa3')
  const attic = [...ringOf(s0 + 3, t0 + 5, s1 - 3, t1 - 3)]
  attic.forEach((a, i) => {
    const W = wall(a, attic[(i + 1) % 4])
    if (i === 0) glass(k, W, 0, W.length, top, top + 2.7, { floor: top, colour: '#5d6f78' })
    else k.face('stucco', W, 0, W.length, top, top + 2.7, 0, colour)
  })
  k.sweep('painted', attic, [[0, top + 2.7], [0.6, top + 2.7], [0.6, top + 2.95], [0, top + 2.95]], front)
  k.cap('concrete', attic, top + 2.95, '#aaa498')
}
const sea = (own: number) => (own % 2 ? 0.4 : 1.9)

export function neighbours(work: Work) {
  hotel(work)
  const rows: Flats[] = [
    { s0: -94, s1: -62, floors: 7, wall: '#e3d8c4', front: '#ebe6da', blind: 2, bay: 4 }, { s0: -61, s1: -37, floors: 6, wall: '#ddd3c2', front: '#e6e2d8', blind: 0, bay: 4.8 },
    { s0: -36, s1: -4, floors: 7, wall: '#e6ddca', front: '#ebe7dc', blind: 1, bay: 4 }, { s0: -3, s1: 27, floors: 6, wall: '#e8e0d0', front: '#e9e4d9', blind: 3, bay: 4.3 },
  ]
  rows.forEach((row, i) => flats(work, row, i))
}
