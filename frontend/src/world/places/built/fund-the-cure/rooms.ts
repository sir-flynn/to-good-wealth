import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { anybody, type Somebody, setPeople } from './figures'
import { BENDS, DEEP, floorOf, innerAt, LAB, LONG, STOREYS } from './measures'
import { apart, rod, solid, strip, under } from './parts'

// What is seen through the glass of the laboratories: pale floors and ceilings, a warm row of offices down the middle, white benches across
// with glassware over them, and microscopes along the front.

const [PALE, WHITE, GREY, DARK] = ['#8b9090', '#dcdad4', '#8f9496', '#3b4146']
/** How wide the offices are, and how far they keep from both ends. */
const SPINE = { near: 7.4, far: 12.6, from: -LONG + 6, to: LONG - 6.6 }
/** Where the woman stands who waves, in a gap of the counter. */
const WAVES = 15.75
const BENCH = { from: 1.1, to: 6.2, half: 0.38, high: 0.92, apart: 3.2 }

/** A microscope half a metre high, its eyepiece turned into the room. */
function microscope(k: Kit, u: number, y: number, v: number, way: number) {
  const box = (x: number, y0: number, z0: number, y1: number, z1: number, colour: string) => k.box('lab', [u - x, y + y0, v + z0], [u + x, y + y1, v + z1], colour, '')
  box(0.13, 0, -0.17, 0.06, 0.17, WHITE)
  box(0.055, 0.06, 0.07, 0.42, 0.17, WHITE)
  box(0.13, 0.18, -0.13, 0.2, 0.1, DARK)
  box(0.06, 0.38, -0.08, 0.47, 0.17, WHITE)
  rod(k, 'lab', [u, y + 0.22, v - 0.03], [u, y + 0.4, v - 0.03], 0.045, DARK, 6)
  for (const side of [-0.045, 0.045]) rod(k, 'lab', [u + side, y + 0.44, v - 0.02 * way], [u + side, y + 0.58, v - 0.2 * way], 0.028, DARK, 5)
}

/** A bench from one place across an arm to another, its shelf, and the bottles on it. */
function bench(k: Kit, u0: number, u1: number, v: number, y: number, fine: boolean) {
  const [a, b] = [Math.min(u0, u1), Math.max(u0, u1)]
  const { half, high } = BENCH
  k.box('lab', [a + 0.06, y, v - half + 0.06], [b - 0.06, y + high - 0.05, v + half - 0.06], GREY, 'bt')
  k.box('lab', [a, y + high - 0.05, v - half], [b, y + high, v + half], WHITE, 'b')
  for (const up of fine ? [1.38, 1.82] : [1.5]) {
    k.box('lab', [a + 0.2, y + up, v - 0.15], [b - 0.2, y + up + 0.03, v + 0.15], WHITE, fine ? '' : 'b')
    k.quad('glassware', [a + 0.2, y + up + 0.03, v], [b - 0.2, y + up + 0.03, v], [b - 0.2, y + up + 0.36, v], [a + 0.2, y + up + 0.36, v], WHITE, [[a, 0], [b, 0], [b, 0.33], [a, 0.33]])
  }
  if (!fine) return
  for (const u of [a + 0.25, (a + b) / 2, b - 0.25]) k.box('lab', [u - 0.02, y + high, v - 0.02], [u + 0.02, y + 2.15, v + 0.02], GREY)
  k.quad('glassware', [a + 0.4, y + high, v + 0.22], [b - 0.5, y + high, v + 0.22], [b - 0.5, y + high + 0.33, v + 0.22], [a + 0.4, y + high + 0.33, v + 0.22], WHITE, [[a + 31, 0], [b + 31, 0], [b + 31, 0.33], [a + 31, 0.33]])
}

/** One arm, on all of its floors. */
function arm(k: Kit, side: number, fine: boolean) {
  for (let floor = 0; floor < STOREYS; floor++) {
    const y = floorOf(floor)
    k.cap('lab', strip(side, 0.05, DEEP - 0.05, -LONG + 0.05, LONG - 0.05), y + 0.02, PALE)
    // each straight piece has a ceiling of its own, as none may be bent
    BENDS.slice(1).forEach((to, i) => under(k, 'ceiling', strip(side, 0.05, DEEP - 0.05, Math.max(BENDS[i], -LONG + 0.05), Math.min(to, LONG - 0.05)), y + LAB - 0.03, WHITE))
    solid(k, 'offices', strip(side, SPINE.near, SPINE.far, SPINE.from, SPINE.to), y, y + LAB, '#cdb9a0', '')
    const [end, a0, a1] = [SPINE.to + 0.04, side * (innerAt(SPINE.to) + SPINE.near), side * (innerAt(SPINE.to) + SPINE.far)]
    k.quad('micrograph', [Math.min(a0, a1), y, end], [Math.max(a0, a1), y, end], [Math.max(a0, a1), y + LAB - 0.03, end], [Math.min(a0, a1), y + LAB - 0.03, end], WHITE)
    for (let v = -LONG + 4.1; v < LONG - 4.5; v += BENCH.apart) for (const near of [BENCH.from, DEEP - BENCH.to]) {
      const at = innerAt(v) + near
      bench(k, side * at, side * (at + BENCH.to - BENCH.from), v, y, fine)
    }
    // across the front and the back, a counter with its stools, and the microscopes on it
    for (const way of fine ? [1, -1] : [1]) {
      const v = way * (LONG - 1.15)
      const [a, b] = [side * (innerAt(v) + 1.2), side * (innerAt(v) + DEEP - 1.2)].sort((p, q) => p - q)
      const gap = way > 0 && side > 0 && floor === 1 ? [WAVES - 1.1, WAVES + 0.8] : null
      for (const [from, to] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) {
        k.box('lab', [from, y + 0.86, v - 0.36], [to, y + 0.92, v + 0.36], WHITE, '')
        for (let u = from + 0.3; u < to; u += 2.9) k.box('lab', [u - 0.25, y, v - 0.3], [u + 0.25, y + 0.86, v + 0.3], GREY, 'bt')
        if (way < 0) continue
        for (let u = from + 1.5; u < to - 0.2; u += 2.9) microscope(k, u, y + 0.92, v, 1)
        if (gap && to < WAVES) microscope(k, to - 0.35, y + 0.92, v, 1)
        for (let u = from + 2.3; u < to - 1.2; u += 2.9) k.quad('glassware', [u, y + 0.92, v + 0.2], [u + 1.2, y + 0.92, v + 0.2], [u + 1.2, y + 1.25, v + 0.2], [u, y + 1.25, v + 0.2], WHITE, [[u, 0], [u + 1.2, 0], [u + 1.2, 0.33], [u, 0.33]])
      }
    }
  }
}

/** Who works along the front: on which arm and floor, and how far in from the street. */
const FRONT = [[-1, 0, 4], [1, 0, 13], [-1, 1, 12], [1, 1, 11.6], [-1, 2, 7], [1, 2, 4.6], [-1, 0, 15.5], [1, 0, 3], [-1, 1, 4.4], [1, 1, 16.6], [-1, 2, 16], [1, 2, 12.2], [1, 2, 13.3], [-1, 1, 13.2]] as const

/** Who is there this evening. The woman who waves stands on the first floor of the right arm. */
function scientists(few: boolean): Somebody[] {
  const random = chance(1953)
  const v = LONG - 2.05
  const people: Somebody[] = [{ u: WAVES, v: LONG - 1, y: floorOf(1), turn: -0.1, pose: 'wave', tall: 1, ...anybody(3, true), hair: '#3b2418', mane: true }]
  const places = few ? FRONT.slice(0, 6) : FRONT
  for (const [i, [side, floor, in_]] of places.entries()) people.push({ u: side * (innerAt(v) + in_), v, y: floorOf(floor), turn: 0, pose: i % 2 ? 'look' : 'work', ...anybody(i * 2 + 1, true) })
  if (few) return people
  for (const side of [-1, 1]) for (let floor = 0; floor < STOREYS; floor++) for (let i = 0; i < 5; i++) {
    const along = -24 + i * 9.6 + Math.floor(random() * 2) * BENCH.apart
    const near = random() < 0.5 ? 2 + random() * 3.4 : DEEP - 2 - random() * 3.4
    people.push({ u: side * (innerAt(along) + near), v: along + 0.35, y: floorOf(floor), turn: random() < 0.5 ? 0 : Math.PI, pose: random() < 0.6 ? 'work' : 'stand', ...anybody(Math.floor(random() * 30), random() < 0.8) })
  }
  return people
}

export function rooms(work: Work) {
  apart(work, { casts: false, receives: false }, 'own rooms', (k) => {
    for (const side of [-1, 1]) arm(k, side, work.detail.mouldings)
  })
  setPeople(work, scientists(!work.whole), 'scientists', 'lab')
}
