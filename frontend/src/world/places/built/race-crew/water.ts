import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { afloat, BOATS, type Boat, LAUNCH, MARK } from './measures'
import { person } from './people'
import { type At, Solid } from '../../kit/building/Solid'
import { SHEET } from './swell'
import { Matrix4, Vector3 } from 'three'

const TAU = Math.PI * 2

/** The sheet with the waves in it: rings about the boats, close together near them. */
function sheet({ to, whole }: Work) {
  const [round, step, grows] = whole ? [224, 0.95, 1.03] : [112, 1.9, 1.06]
  const rings = [0]
  for (let d = step; rings[rings.length - 1] + d < SHEET; d = Math.min(whole ? 40 : 80, rings[rings.length - 1] < 34 ? step : d * grows)) rings.push(rings[rings.length - 1] + d)
  rings.push(SHEET)
  const [position, normal, near, index]: number[][] = [[], [], [], []]
  rings.forEach((r, j) => {
    for (let i = 0; i <= round; i++) {
      const a = (i + j % 2 * 0.5) / round * TAU
      position.push(Math.cos(a) * r, 0, Math.sin(a) * r)
      normal.push(0, 1, 0)
      near.push(1)
      if (j && i < round) {
        const [p, q] = [(j - 1) * (round + 1) + i, j * (round + 1) + i]
        index.push(p, p + 1, q, p + 1, q + 1, q)
      }
    }
  })
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), near: values(near, 1) }, index), { name: 'swell', frame: 'building', finish: 'water', receives: true })
}

interface Puff { at: At; way: At; long: number; size: number }
/** Drops and mist, as little squares that turn to whoever looks. */
function spray({ to }: Work, puffs: Puff[]) {
  const random = chance(12)
  const [position, puff, way, index]: number[][] = [[], [], [], []]
  for (const { at, way: go, long, size } of puffs) {
    const [first, own] = [position.length / 3, random()]
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(...at)
      puff.push(a, b, size, own)
      way.push(...go, long)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  to.add(shapeOf({ position: values(position, 3), puff: values(puff, 4), way: values(way, 4) }, index), { name: 'spray', frame: 'building', finish: 'spray' })
}

/** What she throws up at her bow, and what comes over the weather side of it. */
function thrown(boat: Boat, whole: boolean): Puff[] {
  const random = chance(40 + boat.seed)
  const [u, v] = boat.at
  const between = (a: number, b: number) => a + (b - a) * random()
  const puffs: Puff[] = []
  for (let i = 0; i < (whole ? 210 : 60); i++) {
    const side = i % 5 < 3 ? 1 : -1
    const along = between(3.2, 7.9)
    const girth = 1.76 * Math.max(0, 1 - ((along + 1) / 8.9) ** 2) ** 0.66
    puffs.push({ at: [u + along, 0.15, v - 0.27 + side * (girth + 0.1)], way: [between(-3.2, 0.4), between(1.6, side > 0 ? 5.2 : 3.2), side * between(0.9, 3.8)], long: between(0.7, 1.25), size: between(0.25, 0.75) })
  }
  // now and then a sheet of it flies high and blows back over the foredeck
  for (let i = 0; i < (whole ? 60 : 20); i++) puffs.push({ at: [u + between(6, 8.6), 0.3, v + between(0.5, 1.2)], way: [between(-4.6, -1.6), between(3.6, 6.6), between(-0.6, 1.6)], long: between(0.9, 1.5), size: between(0.3, 0.85) })
  for (let i = 0; i < (whole ? 40 : 12); i++) puffs.push({ at: [u + between(-10.4, -8.4), 0, v - 0.3 + between(-0.8, 0.8)], way: [between(-1.6, -0.2), between(0.4, 1.3), between(-0.4, 0.4)], long: between(0.6, 1), size: between(0.15, 0.35) })
  return puffs
}

/** The wave she pushes up, leaning on her side from the bow to the middle. */
function bowWave(s: Solid, boat: Boat, fine: boolean) {
  const [u, v] = boat.at
  s.ride = [u, v, 0.25, 0.3]
  for (const side of [1, -1]) for (const layer of fine ? [0, 1] : [0]) s.skin('froth', fine ? 36 : 18, 5, (a, t) => {
    const x = 7.5 - a * (11 + layer * 3)
    const girth = 1.76 * Math.max(0, 1 - ((x + 1) / 8.6) ** 2) ** 0.66
    const high = (1.02 - layer * 0.5) * Math.sin(Math.PI * Math.min(1, a * 1.25 + 0.16) ** 0.7) ** 1.2
    const out = girth + 0.04 + layer * 0.4 + (0.65 + a * 1.5) * t ** 1.2
    return [u + x - t * 0.7, -0.12 + high * Math.sin(Math.PI * (0.18 + 0.78 * t)), v - 0.27 + side * out]
  }, '#e6ebec', { metres: (a, t) => [a, t], flip: side < 0 })
}

/** The mark they turn at: a fat orange cylinder that leans with the wind, and a lamp on it. */
function mark(s: Solid, fine: boolean) {
  const [u, v] = MARK
  s.ride = [u, v, 0.9, 0.8]
  s.place = new Matrix4().makeTranslation(u, -0.35, v).multiply(new Matrix4().makeRotationZ(5.5 * Math.PI / 180)).multiply(new Matrix4().makeRotationX(-4.5 * Math.PI / 180))
  const sides = fine ? 28 : 14
  const [ORANGE, DARK] = ['#e8772e', '#bd5a20']
  s.lathe('crew', [0, 0], [[0.9, -0.3], [0.95, 0.1], [0.965, 0.8], [0.93, 0.86], [0.965, 0.92], [0.965, 1.62], [0.93, 1.68], [0.965, 1.74], [0.95, 2.3], [0.88, 2.44], [0.7, 2.5], [0, 2.52]], ORANGE, sides)
  for (const y of [0.86, 1.68]) s.pipe('crew', Array.from({ length: sides + 1 }, (_, i) => [Math.cos(i / sides * TAU) * 0.945, y, Math.sin(i / sides * TAU) * 0.945] as const), 0.035, DARK, 5)
  s.pipe('metal', [[0, 2.5, 0], [0, 2.95, 0]], 0.035, '#c8ccce', 6)
  s.pipe('glow', [[0, 2.95, 0], [0, 3.16, 0]], [0.09, 0.07], '#fff0d4', 8)
  s.place = new Matrix4()
}

/** The umpires' boat: two grey tubes, a wheel, and two people who watch. */
function launch(s: Solid, fine: boolean) {
  const [u, v] = LAUNCH
  s.ride = [u, v, 1, 1]
  const at = new Matrix4().makeTranslation(u, 0.1, v).multiply(new Matrix4().makeRotationZ(0.07))
  s.place = at
  const tube = (side: number): At[] => Array.from({ length: 12 }, (_, i) => {
    const t = i / 11
    return [-4.3 + 8.8 * t, 0.42 + 0.35 * t ** 3, side * 1.25 * (1 - Math.max(0, (t - 0.55) / 0.45) ** 2.4)]
  })
  for (const side of [1, -1]) s.pipe('crew', tube(side), [0.3, 0.27], '#8d959b', fine ? 12 : 7)
  s.skin('wood', 8, 4, (a, t) => { const x = -4.2 + 8.3 * a; const w = 1.2 * (1 - Math.max(0, (a - 0.55) / 0.45) ** 2.4); return [x, -0.35 + 0.75 * a ** 4 + 0.55 * Math.abs(2 * t - 1), w * (2 * t - 1)] }, '#dcd9d0', { flip: true })
  s.face('wood', [[-4.1, 0.35, 1.1], [2.4, 0.35, 1], [2.4, 0.35, -1], [-4.1, 0.35, -1.1]], '#a9a79f')
  s.box('wood', [-0.6, 0.35, -0.5], [0.2, 1.35, 0.5], '#e6e3da')
  s.box('metal', [0.1, 1.35, -0.48], [0.16, 1.8, 0.48], '#6a7c86')
  for (const side of [1, -1]) {
    s.box('metal', [-4.75, 0.1, side * 0.45 - 0.2], [-4.25, 1.25, side * 0.45 + 0.2], '#3c4146')
    s.pipe('metal', [[-3.6, 0.4, side * 0.95], [-3.3, 2.5, side * 0.8], [-3.3, 2.5, 0]], 0.04, '#c8ccce', 6)
  }
  s.pipe('glow', [[-3.3, 2.5, 0], [-3.3, 2.68, 0]], 0.08, '#fff0d4', 6)
  const n = fine ? 9 : 5
  const pose = { hip: [0, 0.84, 0], lean: 8, feet: [[-0.05, 0.05, -0.2], [0.12, 0.05, 0.2]], hands: [[0.52, 1.1, -0.18], [0.52, 1.14, 0.18]] } as const
  person(s, at, { at: [-1.1, 0.35, 0.24], facing: 0, pose, top: '#e4e0d4', legs: '#26324d', skin: '#c08a68', cap: '#e9e5da' }, n)
  person(s, at, { at: [-1.5, 0.35, -0.5], facing: 24, pose: { ...pose, hands: [[0.24, 1.62, -0.08], [0.24, 1.62, 0.08]], elbows: [[0, -0.4, -1], [0, -0.4, 1]] }, top: '#7d3038', legs: '#e9e5da', skin: '#a87353', cap: '#26324d' }, n)
  s.place = new Matrix4()
}

/** The small white lamps at the mastheads, for shore.ts to light with its own. */
export const lamps = (): At[] => BOATS.map((boat) => new Vector3(10.85, 24.72, 0).applyMatrix4(afloat(boat)).toArray() as unknown as At)

export function water(work: Work) {
  sheet(work)
  const { to, detail, whole } = work
  const fine = detail.mouldings
  const s = new Solid(fine ? 8 : 5)
  const foam = new Solid()
  for (const boat of BOATS) bowWave(foam, boat, fine)
  foam.raise(to, 'foam', { casts: false })
  spray(work, BOATS.flatMap((boat) => thrown(boat, whole)))
  mark(s, fine)
  if (whole) launch(s, fine)
  s.raise(to, 'about')
}
