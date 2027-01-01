import { chance } from '../../kit/random'
import { flat, rect } from '../curves'
import type { Country } from '../kind'
import { BANK, EDGE } from './measures'

const random = chance(1941)
type House = [x: number, z: number, wide: number, deep: number, high: number]
const between = (a: number, b: number) => a + (b - a) * random()

/** A block of the old town: houses wall to wall along its four streets, with a yard in the middle. */
function block(x0: number, z0: number, x1: number, z1: number): House[] {
  const houses: House[] = []
  const row = (from: number, to: number, put: (at: number, wide: number) => House) => {
    for (let at = from; at < to - 5;) {
      const wide = Math.min(between(9, 16), to - at)
      houses.push(put(at + wide / 2, wide))
      at += wide
    }
  }
  const high = () => between(12.2, 15.9)
  const deep = 10.5
  row(x0, x1, (at, wide) => [at, z0 + deep / 2, wide, deep, high()])
  row(x0, x1, (at, wide) => [at, z1 - deep / 2, wide, deep, high()])
  row(z0 + deep, z1 - deep, (at, wide) => [x0 + deep / 2, at, deep, wide, high()])
  row(z0 + deep, z1 - deep, (at, wide) => [x1 - deep / 2, at, deep, wide, high()])
  return houses
}

const houses: House[] = []
const trees: [number, number, number, number][] = []
for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
  const [x, z] = [-176 - i * 78, -470 + j * 88]
  if (i === 1 && j === 1 || i === 4 && j > 5) { // a square with trees before the cathedral, and the park of the town hall
    for (let n = 0; n < 16; n++) trees.push([x - between(4, 60), z + between(6, 66), between(9, 15), between(3.4, 5)])
    continue
  }
  houses.push(...block(x - 64, z, x, z + 72 - (i % 2) * 8))
  for (let n = 0; n < 3; n++) trees.push([x - between(20, 44), z + between(24, 44), between(7, 12), between(3, 4)])
}
// sheds and stores on the harbour's south side, and low houses up the hill behind them
houses.push([30, 158, 60, 16, 9], [-50, 156, 46, 18, 11], [96, 196, 54, 22, 10], [10, 206, 70, 24, 12], [-90, 200, 40, 40, 18], [190, 212, 50, 20, 9])
// streets of smaller houses along the hill, one over another, in the south and in the west
const terrace = (from: number, to: number, put: (at: number, wide: number) => House) => {
  for (let at = from; at < to;) {
    for (let n = 2 + Math.floor(random() * 4); n > 0 && at < to; n--) {
      const wide = between(10, 15)
      houses.push(put(at + wide / 2, wide))
      at += wide
    }
    at += between(9, 30)
  }
}
for (let j = 0; j < 9; j++) terrace(-600 + between(0, 30), j > 2 ? 640 : 330, (at, wide) => [at, 284 + j * 62 + (j % 2) * 9, wide, 10, between(7.5, 11.5)])
for (let i = 0; i < 5; i++) terrace(-430, 260, (at, wide) => [-690 - i * 60, at, 10, wide, between(8, 12)])
for (let n = 0; n < 150; n++) trees.push([between(-640, 400), between(236, 720), between(8, 15), between(3.5, 5)])
for (let n = 0; n < 24; n++) trees.push([-121 + between(-1, 1), -330 + n * 22, between(6, 9), between(2.4, 3.2)])

for (let n = 0; n < 420; n++) { // the woods along the ridge
  const [a, r] = [between(Math.PI * 0.62, Math.PI * 1.9), between(820, 1500)]
  trees.push([Math.sin(a) * r, -Math.cos(a) * r, between(12, 20), between(7, 11)])
}

const LAND = [-50_000, 50_000]
/** A harbour town on flat ground that rises behind: its sea is in the north and the east. */
export const country: Country = {
  height(x, z) {
    if (x > EDGE.west && z < EDGE.north || x > 110 && z < 130) return x > 900 && z < -500 && z > -1900 ? 0.4 : -9 // the new quarter across the water
    if (x > BANK.east && z < 420) return -9
    return Math.min(90, Math.max(0, (-x - 560) * 0.07) + Math.max(0, (z - 240) * 0.085)) + (Math.hypot(x, z) > 700 ? 8 * (1 + Math.sin(x / 310) * Math.cos(z / 270)) : 0)
  },
  sea: { y: -2.5, edge: [EDGE.west, LAND[0], EDGE.west, EDGE.north, EDGE.east, EDGE.north, EDGE.east, EDGE.south, EDGE.east, BANK.north, BANK.east, BANK.north, BANK.east, 420, LAND[1], 420] },
  houses, trees,
  streets: [[17, -108, -900, -108, 700], [9, -700, 135, -108, 135], ...[0, 1, 2, 3, 4].map((i) => [8, -247 - i * 78, -480, -247 - i * 78, 320]), ...Array.from({ length: 8 }, (_, j) => [8, -640, -390 + j * 88, -116, -390 + j * 88]), [9, -108, 244, 230, 244]],
  areas: { paved: [flat(rect(-650, -480, -150, 330))], wood: [flat(rect(-900, 760, 1400, 2600)), flat(rect(-2400, -400, -980, 900))], park: [flat(rect(-560, 262, 230, 330))] },
  colour: '#46523a',
}
