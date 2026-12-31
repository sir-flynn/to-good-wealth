import type { Spot } from '../kit/building/Faces'
import { Kit } from '../kit/building/Kit'
import type { Collector } from '../kit/parts'
import { addPeople, gather, type Group } from '../kit/people/gather'
import { chance } from '../kit/random'
import { ROTUNDA, TERRACE, TERRACE_RADIUS } from './house/measures'
import type { Plan } from './plan'

const GUESTS: Group[] = [
  { u: -6, v: 72.4, n: 2 }, { u: -1.6, v: 62.8, n: 1, turn: 1.2 }, { u: -20, v: 80.4, n: 2, pose: 'walk', turn: 2.6 }, { u: -15.4, v: 91, n: 2, pose: 'walk', turn: 0.1 },
  { u: -16.6, v: 104, n: 3 }, { u: 31, v: 113.4, n: 2, pose: 'walk', turn: -0.7 }, { u: 36.4, v: 128, n: 3 }, { u: 54, v: 109.4, n: 1, pose: 'walk', turn: 2 },
  { u: -32, v: 101.4, n: 4 }, { u: 6, v: 114, n: 2 }, { u: 94, v: 90.6, n: 2, pose: 'walk', turn: 1.6 }, { u: -44, v: 66.2, n: 2, pose: 'walk', turn: 1.6 },
  { u: -70, v: 70.6, n: 1, pose: 'walk', turn: -1.5 }, { u: 35.4, v: 105.4, n: 3, pose: 'glass' }, { u: 48, v: 105.6, n: 2, pose: 'glass' },
]
const CARS: (readonly [u: number, v: number, along: boolean, colour: string])[] = [
  [-9.6, 57.4, false, '#15171b'], [-9.8, 76.6, false, '#22303a'], [-37, 27.4, true, '#1a1c20'], [-31, 27.4, true, '#b9bcc0'], [-25.4, 27.6, true, '#16181c'], [-54, 38, false, '#7d1f28'],
]

/** People in the gardens and at the door, in groups, walking, or with a glass in hand. */
export function guests(to: Collector, at: Plan) {
  const random = chance(77)
  const floor: Plan = (u, v) => Math.max(at(u, v), Math.hypot(u - ROTUNDA[0], v - ROTUNDA[1]) < TERRACE_RADIUS ? TERRACE : -Infinity)
  addPeople(to, gather(GUESTS, random), floor, random, { frame: 'building', casts: true, spare: 'detail' })
}

/** Cars at the door: plain shapes of no particular make. */
export function cars(at: Plan) {
  const k = new Kit(chance(9))
  k.group = 'cars'
  for (const [u, v, along, colour] of CARS) {
    const y = at(u, v)
    const put = (a: number, b: number): Spot => (along ? [u + a, v + b] : [u + b, v + a])
    const ring = (long: number, wide: number) => [put(-long, -wide), put(long, -wide), put(long, wide), put(-long, wide)]
    const outside = (outline: Spot[]) => (along ? outline : outline.reverse())
    k.sweep('iron', outside(ring(2.25, 0.88)), [[-0.05, y + 0.28], [0.02, y + 0.5], [0, y + 0.82], [-0.12, y + 0.9]], colour)
    k.cap('iron', ring(2.13, 0.76), y + 0.9, colour)
    k.sweep('iron', outside(ring(1.35, 0.78)), [[0, y + 0.88], [-0.34, y + 1.36]], '#0c1014')
    k.cap('iron', ring(1.01, 0.44), y + 1.36, colour)
    for (const a of [-1.4, 1.4]) for (const b of [-0.8, 0.8]) {
      const [p, q] = put(a, b)
      const [du, dv] = along ? [0.32, 0.1] : [0.1, 0.32]
      k.box('lead', [p - du, y, q - dv], [p + du, y + 0.6, q + dv], '#0d0d0f')
    }
  }
  return k.raise()
}
