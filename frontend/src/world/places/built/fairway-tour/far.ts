import type { Point, Spot } from '../../kit/building/Faces'
import { arc, offset } from '../../kit/building/Kit'
import { type Opening, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { Mass } from '../../plain/Mass'
import { pitched, sides } from './masonry'
import { BANDSTAND, MUSEUM, OBELISK } from './measures'

// What stands round the course for everybody who knows the town, drawn for the distance it is seen from.

/** The obelisk on its steps above the sea. */
function obelisk({ k, at }: Work) {
  const [u, v] = OBELISK
  const y = at(u, v)
  k.group = 'own obelisk'
  for (const [i, half] of [2.6, 2.1, 1.65].entries()) k.box('ashlar', [u - half, y - 2, v - half], [u + half, y + 0.35 * (i + 1), v + half], '#9a8d76')
  k.box('ashlar', [u - 1.2, y + 1, v - 1.2], [u + 1.2, y + 2.9, v + 1.2], '#a89a80')
  k.box('ashlar', [u - 1.36, y + 2.7, v - 1.36], [u + 1.36, y + 3, v + 1.36], '#a89a80', '')
  const ring = (half: number, h: number) => rect(u - half, v - half, u + half, v + half).map(([a, b]): Point => [a, y + h, b])
  const [low, high] = [ring(0.82, 3), ring(0.5, 9.5)]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    k.quad('ashlar', low[j], low[i], high[i], high[j], '#9f927b')
    k.tri('ashlar', high[j], high[i], [u, y + 10.3, v], '#9f927b')
  }
}

/** A low bandstand: thin posts under a roof with eight sides. */
function bandstand({ k, at, whole }: Work) {
  const [u, v] = BANDSTAND
  const y = at(u, v)
  k.group = 'own bandstand'
  k.lathe('ashlar', u, v, [[4.6, y - 2], [4.6, y + 0.8], [0, y + 0.8]], '#a99c86', 8)
  for (const [a, b] of arc([u, v], 4.1, 0, Math.PI * 2, 8).slice(1)) k.lathe('iron', a, b, [[0.09, y + 0.8], [0.07, y + 3.7]], '#2f4a40', whole ? 6 : 4)
  k.lathe('seamed', u, v, [[4.3, y + 3.62], [4.9, y + 3.66], [4.9, y + 3.86], [2.2, y + 5], [0.3, y + 5.7], [0, y + 6.5]], '#57706a', 8)
}

/** The museum by the sea: a low, long house of pale stone and glass. */
function museum({ k, at }: Work) {
  const [u0, v0, u1, v1] = MUSEUM
  const y = Math.max(at((u0 + u1) / 2, v1), at(u0, v1)) + 0.1
  k.group = 'own museum'
  const ring = rect(u0, v0, u1, v1)
  for (const [i, W] of sides(ring).entries()) {
    const n = Math.round(W.length / 5.2)
    k.front('ashlar', W, y - 5, y + 4.6, Array.from({ length: n }, (_, j): Opening => ({ s: (j + 0.5) * W.length / n, w: W.length / n - 1.1, y0: y + 0.5, y1: y + 3.3, nx: 3, ny: 1, type: 4, floor: 0, sill: false, recess: 0.4 })).filter((_, j) => i === 3 || i === 2 || j % 2 === 0), '#b9ab90')
  }
  k.sweep('painted', ring, [[0, y + 4.5], [0.9, y + 4.56], [0.9, y + 4.9], [-0.3, y + 5]], '#d8d3c6')
  k.cap('lead', offset(ring, 0.2), y + 4.94, '#85898b')
  k.box('curtain', [u0 + 16, y + 4.9, v0 + 11], [u1 - 16, y + 6.3, v1 - 11], '#4c5a62')
  k.box('lead', [u0 + 15.4, y + 6.3, v0 + 10.4], [u1 - 15.4, y + 6.6, v1 - 10.4], '#8d9092', '')
}

/** The long hotel at the far end of the course, its bays a little before one another. */
function hotel({ k, at, to, whole }: Work) {
  const walls = new Mass(true)
  const roofs = new Mass()
  const [u, v] = [-690, -24]
  const y = at(u, v)
  const block = ([u0, v0, u1, v1]: readonly number[], storeys: number, colour: string) => {
    const ring = rect(u + u0, v + v0, u + u1, v + v1)
    const top = y + storeys * 3.4
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 4]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      walls.wall(a, b, y - 5, y, top + 0.6, colour, [long / Math.round(long / 4.2), 3.4, storeys, i * 3 + u0])
    })
    roofs.cap(ring, top + 0.3, '#8b8882')
    k.sweep('painted', ring, [[0, top + 0.2], [0.5, top + 0.3], [0.5, top + 0.7], [-0.2, top + 0.72]], '#d6cfbd')
  }
  k.group = 'own hotel'
  block([-12, -62, 12, 62], 4, '#cbbd9f')
  for (const at of [-50, -18, 14, 46]) block([8, at - 9, 16, at + 9], 5, '#d2c6ab')
  block([-26, 40, 20, 78], 3, '#c6b797')
  to.add(walls.shape()!, { name: 'own hotel walls', frame: 'building', finish: 'facade', receives: true })
  to.add(roofs.shape()!, { name: 'own hotel roofs', frame: 'building', finish: 'lead' })
  if (whole) pitched(k, 'v', [u - 10, v - 60, u + 6, v + 60], y + 14.3, y + 18, [6, 6], { colour: '#6a6d72' })
}

/** The ruins on the cliff: a broken castle, a tower that stands alone, and the two ends of a church without a roof. */
function ruins({ k, at }: Work) {
  k.group = 'own ruins'
  const grey = '#8f8570'
  const spot = (away: number, way: number): Spot => [Math.sin(way * Math.PI / 180) * away, -Math.cos(way * Math.PI / 180) * away]
  const [cu, cv] = spot(800, 105)
  const c = at(cu, cv)
  k.box('rubble', [cu - 16, c - 8, cv - 3], [cu + 2, c + 9, cv + 3], grey)
  k.box('rubble', [cu + 2, c - 8, cv - 5], [cu + 9, c + 15, cv + 5], grey)
  k.box('rubble', [cu + 9, c - 8, cv - 2], [cu + 30, c + 5, cv + 2], grey)
  const [tu, tv] = spot(1010, 114)
  const t = at(tu, tv)
  k.box('ashlar', [tu - 3.4, t - 5, tv - 3.4], [tu + 3.4, t + 33, tv + 3.4], grey)
  k.box('ashlar', [tu - 3.8, t + 31.6, tv - 3.8], [tu + 3.8, t + 32.6, tv + 3.8], '#a39880', '')
  for (const [du, dv, high] of [[24, -14, 30], [62, 2, 31]]) {
    const [u, v] = [tu + du, tv + dv]
    for (const side of [-1, 1]) {
      k.box('ashlar', [u + side * 5 - 1.5, t - 4, v - 1.5], [u + side * 5 + 1.5, t + high * 0.72, v + 1.5], grey)
      k.lathe('ashlar', u + side * 5, v, [[1.9, t + high * 0.72], [0, t + high]], grey, 4)
    }
    k.box('ashlar', [u - 4, t - 4, v - 0.8], [u + 4, t + high * 0.28, v + 0.8], grey)
    k.tri('ashlar', [u - 4, t + high * 0.6, v + 0.8], [u + 4, t + high * 0.6, v + 0.8], [u, t + high * 0.8, v + 0.8], grey)
    k.tri('ashlar', [u + 4, t + high * 0.6, v - 0.8], [u - 4, t + high * 0.6, v - 0.8], [u, t + high * 0.8, v - 0.8], grey)
  }
}

export const SPIRES: readonly (readonly [u: number, v: number, high: number])[] = [[-44, 236, 43], [-196, 205, 40]]
/** Two church spires over the roofs of the town. */
function spires({ k, at }: Work) {
  k.group = 'own spires'
  for (const [u, v, high] of SPIRES) {
    const y = at(u, v)
    const [half, top] = [3.1, y + high * 0.5]
    const ring = rect(u - half, v - half, u + half, v + half)
    for (const W of sides(ring)) {
      k.front('stone', W, y - 3, top, [{ s: half, w: 1.5, y0: top - 6.2, y1: top - 1.9, nx: 1, ny: 3, type: 5, dark: true, sill: false }, { s: half, w: 1, y0: y + 6, y1: y + 8.6, nx: 1, ny: 2, dark: true, sill: false }], '#988b75')
    }
    k.sweep('ashlar', ring, [[0, top - 0.4], [0.4, top - 0.1], [0.4, top + 0.2], [-0.4, top + 0.24]], '#b3a487')
    for (const [a, b] of ring) k.lathe('ashlar', a, b, [[0.5, top - 1.4], [0.5, top + 1.2], [0, top + 3.6]], '#a39477', 4)
    k.lathe('stone', u, v, [[half * 0.98, top + 0.1], [half * 0.62, top + high * 0.18], [0.1, y + high - 0.6], [0, y + high]], '#8d816d', 8)
    k.box('stone', [u - 6.5, y - 3, v + half], [u + 6.5, y + 9, v + 30], '#988b75')
    pitched(k, 'v', [u - 6.9, v + half, u + 6.9, v + 30.3], y + 9, y + 16.5)
    const gable = wall([u + 6.5, v + 30], [u - 6.5, v + 30])
    k.tri('stone', gable.at(13, y + 9), gable.at(0, y + 9), gable.at(6.5, y + 16.4), '#988b75')
  }
}

/** The hills over the bay, a faint line above the sea. */
function hills({ k }: Work) {
  k.group = 'own hills'
  const spot = (i: number): Spot => arc([0, 0], 15_000, Math.PI * (1.34 - i * 0.0125), 0, 1)[0]
  const high = (i: number) => 60 + 75 * (1 + Math.sin(i * 0.47) * Math.sin(i * 0.19 + 1)) * Math.min(1, i / 8, (40 - i) / 8)
  for (let i = 0; i < 40; i++) {
    const [[a, b], [c, d]] = [spot(i), spot(i + 1)]
    k.quad('lead', [a, -60, b], [c, -60, d], [c, high(i + 1), d], [a, high(i), b], '#70808f')
  }
}

export function far(work: Work) {
  hills(work)
  obelisk(work)
  bandstand(work)
  museum(work)
  hotel(work)
  ruins(work)
  spires(work)
}
