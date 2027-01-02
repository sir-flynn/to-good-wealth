import { Color } from 'three'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { put } from './house'
import { BACK, COURT, FIRST, SECOND } from './measures'

// The side nobody sees from the pool: the back of the house, its door, and the court where one arrives by car.

export function courtLight(baker: Baker) {
  const [u0, u1] = COURT.u
  baker.lamp({ from: [u0 + 0.6, 2.2, -9], colour: '#ffc288', power: 3, soft: 0.4, low: [u0 - 1, -0.2, COURT.v[0]], high: [u1, 4, COURT.v[1]] })
  baker.lamp({ from: [u1 - 0.8, 2, -8.5], colour: '#ffc288', power: 2.4, soft: 0.4, low: [u0, -0.2, COURT.v[0]], high: [u1 + 1, 4, COURT.v[1]] })
}

export function court(work: Work, { k }: Baker) {
  const { at } = work
  const [[l, r], [back, front]] = [COURT.u, COURT.v]
  k.group = 'own court'
  put(k, 'setts', [l, r], [-0.3, 0], [back, front], '#5d5a57', 'b')
  for (const [u, v] of [[[l, r], [front, front + 0.3]], [[l - 0.3, l], [back, front]]] as const) put(k, 'slabs', u, [-0.3, 0.1], v, '#cfc4b0', 'b')
  // the wall on the outer side with the gate in it, and the drive that goes on uphill beyond
  const W = wall([r, back], [r, front])
  for (const [a, b] of [[0, 3.6], [8.6, W.length]] as const) {
    k.block('stone', W, a, b, -1.5, 2.1, -0.45, 0, '#bb9c78', 'b')
    k.block('slabs', W, a - 0.04, b + 0.04, 2.1, 2.2, -0.5, 0.05, '#cfc4b0')
  }
  for (let i = 0; i < 24; i++) k.block('bronze', W, 3.66 + i * 0.204, 3.72 + i * 0.204, 0.08, 1.95, -0.25, -0.2, '#7a5c3c')
  for (const y of [0.1, 1, 1.85]) k.block('bronze', W, 3.6, 8.6, y, y + 0.08, -0.26, -0.19, '#7a5c3c')
  put(k, 'lamp', [r - 0.62, r - 0.5], [1.75, 2.05], [back + 3.1, back + 3.3], '#ffd9a8')
  const N = 14
  for (let i = 0; i < N; i++) { // the drive, which lies on the hill
    const spot = (t: number, side: number) => {
      const a = t / N * 1.1
      const way = [46 * Math.cos(a), -30 * Math.sin(a)]
      const long = Math.hypot(way[0], way[1])
      const [p, q] = [r + Math.sin(a) * 46 - way[1] / long * side, back + 6.1 - (1 - Math.cos(a)) * 30 + way[0] / long * side]
      return [p, at(p, q) + 0.22, q] as const
    }
    const [a, b, c, d] = [spot(i, 2.1), spot(i + 1, 2.1), spot(i + 1, -2.1), spot(i, -2.1)]
    k.quad('gravel', a, b, c, d, '#77716a')
  }

  // the back wall: rough stone below, plaster above, a tower of cedar with the stair and the door, and tall slits of windows in groups
  const B = wall([-12.3, BACK - 0.35], [12.3, BACK - 0.35])
  k.face('stone', B, 0, B.length, 0, FIRST - 0.44, 0.06, '#bb9c78')
  k.face('plaster', B, 0, B.length, FIRST - 0.44, 10.62, 0, '#dcd6c9')
  for (const u of [0, B.length]) k.block('plaster', B, Math.max(0, u - 0.3), Math.min(B.length, u + 0.3), 0, 10.62, -0.35, 0.02, '#dcd6c9', 'bt')
  const [d0, d1] = [B.along(6.6), B.along(11.6)]
  k.block('battens', B, d0, d1, 0, 10.5, 0, 0.34, '#b2835a')
  /** A window let into the wall: a dark frame that stands out, and the lit room behind. */
  const slit = (s: number, wide: number, y0: number, y1: number, out = 0) => {
    for (const [a, c, low, high] of [[s, s + 0.07, y0, y1], [s + wide - 0.07, s + wide, y0, y1], [s, s + wide, y0, y0 + 0.07], [s, s + wide, y1 - 0.07, y1]] as const) k.block('bronze', B, a, c, low, high, out, out + 0.12, '#2b2724')
    k.quad('glassy', B.at(s + wide, y0, out + 0.02), B.at(s, y0, out + 0.02), B.at(s, y1, out + 0.02), B.at(s + wide, y1, out + 0.02), '#ffffff', [[s + wide, 0], [s, 0], [s, 1], [s + wide, 1]])
  }
  slit(d0 + 3.5, 0.9, 1, 10, 0.34) // by the stair, through all three floors
  k.block('boards', B, d0 + 1, d0 + 2.5, 0.02, 2.7, 0.3, 0.4, '#4a3526')
  k.block('bronze', B, d0 + 1.2, d0 + 1.26, 0.6, 2, 0.4, 0.47, '#b08a58')
  k.block('plaster', B, d0 + 0.5, d1 - 0.2, 2.95, 3.12, 0.3, 2.2, '#dcd6c9')
  k.block('lamp', B, d0 + 0.8, d0 + 2.7, 2.92, 2.95, 1.1, 1.2, '#ffd9a8')
  k.block('slabs', B, d0 + 0.5, d1 - 0.2, 0, 0.12, 0.3, 2.2, '#cfc4b0', 'b')
  for (const [y0, y1, list] of [[FIRST + 0.5, FIRST + 2.6, [-11, -10, -5.6, -4.6, -3.6, 1.2, 2.2]], [SECOND + 0.5, SECOND + 2.9, [-11, -7.4, -6.4, -5.4, 0.2, 1.2, 2.2]]] as const) for (const u of list) slit(B.along(u), 0.62, y0, y1)
  for (const u of [-9, -3, 3]) slit(B.along(u), 2.2, 2.1, 2.75, 0.06)

  // one low car, dark green, of no make
  work.cars([{ at: [l + 5.6, -6.2], turn: 1.35, colour: '#1f3a2c' }])
  work.plant('bush', [[r - 1.2, front - 0.9], [r - 2.6, front - 0.7], [l + 1, front - 0.9], [r - 1, back + 1]].map(([u, v]) => ({ at: [u, v] as const, y: -0.05, high: 1.1, wide: 0.8 })), 1)
  work.plant('olive', [{ at: [r - 3.4, back + 1.6], y: -0.05, high: 4.6, tint: new Color(0.95, 1, 0.95) }], 2)
}
