import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { bird } from './beasts'
import { Clay, stand } from './Clay'
import { berry, blade, sown, type Spot3 } from './leaf'
import { beam, framed } from './make'
import { DUCKS, ISLAND, POND, SHEET } from './measures'

const TAU = Math.PI * 2
/** How far its shore lies from the middle, beside a true oval. */
const shore = (a: number) => 1 + 0.07 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3 + 2) + 0.025 * Math.sin(a * 7)

/** Where somebody may sit and watch the ducks, at the edge of the mown path. */
export const BENCH: readonly [number, number] = [-38.6, -5.9]

/** The bank, from the water outwards: metres from the shore, and how high it stands over the meadow. */
const BANK = [[0.45, POND.water + 0.17], [1, 0.27], [1.9, 0.14], [2.9, 0.045], [3.6, 0.01], [4, -0.05]] as const
/** How high the bank is at a spot of the meadow. */
export function onBank(u: number, v: number) {
  const [x, z] = [(u - POND.at[0]) / POND.wide, (v - POND.at[1]) / POND.deep]
  const a = Math.atan2(z, x)
  const out = Math.hypot(u - POND.at[0], v - POND.at[1]) * (1 - shore(a) / Math.hypot(x, z))
  const i = BANK.findIndex(([far]) => far > out)
  if (i < 1) return i ? 0 : BANK[0][1]
  const [[a0, b0], [a1, b1]] = [BANK[i - 1], BANK[i]]
  return Math.max(0, b0 + (b1 - b0) * (out - a0) / (a1 - a0))
}

/** The pond, held by a low bank of earth, with reeds, flags, lilies, ducks, and a hut for them on an island. */
export function pond(work: Work) {
  bench(work)
  const { k, at, to, whole, detail } = work
  const { at: [u, v], wide, deep, water } = POND
  const y = at(u, v)
  const N = whole ? 48 : 30
  const spot = (a: number, out: number): [number, number] => [u + Math.cos(a) * (wide * shore(a) + out), v + Math.sin(a) * (deep * shore(a) + out)]
  const around = (rings: readonly (readonly [out: number, up: number])[], name: string, finish: string) => {
    const [position, normal, index]: number[][] = [[], [], []]
    rings.forEach(([out, up], r) => {
      const [a0, a1] = [rings[Math.max(0, r - 1)], rings[Math.min(rings.length - 1, r + 1)]]
      const slope = out > 3 ? 0 : (a1[1] - a0[1]) / (a1[0] - a0[0] || 1) // its edge is lit as the meadow is
      for (let i = 0; i <= N; i++) {
        const a = i / N * TAU
        const [x, z] = spot(a, out)
        const long = Math.hypot(1, slope)
        position.push(x, (out > 1.2 ? at(x, z) : y) + up, z)
        normal.push(-Math.cos(a) * slope / long, 1 / long, -Math.sin(a) * slope / long)
        if (r && i < N) {
          const [p, q] = [(r - 1) * (N + 1) + i, r * (N + 1) + i]
          index.push(p, p + 1, q, p + 1, q + 1, q)
        }
      }
    })
    to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3) }, index.map((_, i) => index[i - i % 3 + [0, 1, 2][i % 3]])), { name, frame: 'building', finish, receives: true })
  }
  around([[-0.75, water - 0.25], [-0.3, water], [0.05, water + 0.12], ...BANK], 'own pond bank', 'earth')
  const [position, normal, index]: number[][] = [[u, y + water, v], [0, 1, 0], []]
  for (let i = 0; i <= N; i++) {
    const [x, z] = spot(i / N * TAU, -0.18)
    position.push(x, y + water, z)
    normal.push(0, 1, 0)
    if (i < N) index.push(0, i + 2, i + 1)
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3) }, index), { name: 'own pond water', frame: 'building', finish: 'duckpond', receives: true })

  // the island, and a hut of boards with a ramp down to the water
  const clay = new Clay(whole ? 1 : detail.shadows ? 0.6 : 0.42)
  const [iu, iv] = [u + ISLAND[0], v + ISLAND[1]]
  clay.skin('rock', 16, 5, (p, q, out) => out.set(iu - Math.sin(p * TAU) * (1.5 - q * 1.5) * (1 + 0.1 * Math.sin(p * 19)), y + water - 0.15 + 0.42 * Math.sin(q * 1.57), iv - Math.cos(p * TAU) * (1.1 - q * 1.1)), '#5f6a38', [7, 2], true)
  k.group = 'own duck hut'
  const base = y + water + 0.24
  k.box('boards', [iu - 0.5, base, iv - 0.4], [iu + 0.5, base + 0.62, iv + 0.4], '#8a6f50')
  for (const s of [-1, 1]) {
    const q = [[iu - 0.62, base + 0.56, iv + s * 0.52], [iu + 0.62, base + 0.56, iv + s * 0.52], [iu + 0.62, base + 1, iv], [iu - 0.62, base + 1, iv]] as const
    if (s > 0) k.quad('sheet', q[0], q[1], q[2], q[3], SHEET)
    else k.quad('sheet', q[1], q[0], q[3], q[2], SHEET)
  }
  for (const s of [-1, 1]) {
    const tri = [[iu + s * 0.5, base + 0.62, iv + s * 0.4], [iu + s * 0.5, base + 0.62, iv - s * 0.4], [iu + s * 0.5, base + 0.95, iv]] as const
    k.tri('boards', tri[0], tri[1], tri[2], '#8a6f50')
  }
  k.quad('plain', [iu - 0.14, base + 0.06, iv + 0.405], [iu + 0.14, base + 0.06, iv + 0.405], [iu + 0.14, base + 0.4, iv + 0.405], [iu - 0.14, base + 0.4, iv + 0.405], '#1f1915')
  beam(k, 'wood', [iu, base + 0.04, iv + 0.42], [iu + 0.1, y + water - 0.03, iv + 1.5], 0.26, 0.03, '#a58a62')

  const looks = [{ body: '#b9b2a4', tail: '#2c2a2a', head: '#1f4a36' }, { body: '#8a6a4a', tail: '#6a4f38', head: '#7a5c40' }, { body: '#ece6d8' }]
  for (const [du, dv, turn, look] of DUCKS) clay.within(stand([u + du, y + water, v + dv], turn * Math.PI / 180, 1.25), () => bird(clay, { ...looks[look], duck: true }))
  clay.raise(to, 'own pond things', detail.shadows ? {} : { casts: false })

  // reeds thick in the north and the west, and low in front, so that the water is seen over them
  const random = chance(17)
  const [reeds, flags, pads, tufts]: Spot3[][] = [[], [], [], []]
  const n = whole ? 150 : detail.shadows ? 84 : 52
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU
    const [x, z] = spot(a, -0.5 + random() * 0.6)
    const low = Math.abs(Math.sin(a)) < 0.72 // the ends where somebody looks over it
    const put = { at: [x, z] as const, y: y + water - 0.05, size: (low ? 0.5 : 1) * (0.8 + random() * 0.4) }
    if (low ? i % 4 === 0 : i % 5 !== 0) reeds.push(put)
    else if (!low || i % 2) flags.push({ ...put, size: 0.85 + random() * 0.3 })
  }
  for (let i = 0; i < (whole ? 34 : 14); i++) {
    const [a, r] = [random() * TAU, 0.45 + random() * 0.4]
    pads.push({ at: [u + 1.5 + Math.cos(a) * wide * r * 0.5, v + 0.6 + Math.sin(a) * deep * r * 0.75], y: y + water + 0.012, size: 0.8 + random() * 0.5 })
  }
  for (let i = 0; i < (whole ? 170 : detail.shadows ? 70 : 30); i++) {
    const a = random() * TAU
    const [x, z] = spot(a, 0.5 + random() * 1.5)
    tufts.push({ at: [x, z], y: y + 0.06, size: 0.7 + random() * 0.7 })
  }
  for (let i = 0; i < (whole ? 26 : 9); i++) { // and round the hut
    const [a, r] = [i * 2.4, 0.72 + (i % 4) * 0.16]
    tufts.push({ at: [iu + Math.cos(a) * r * 1.1, iv + Math.sin(a) * r * 0.85], y: y + water + 0.04 + (1.2 - r) * 0.2, size: 0.6 + random() * 0.4 })
  }
  sown(work, 'reeds', (c) => {
    for (let i = 0; i < (whole ? 11 : 6); i++) blade(c, { at: [Math.sin(i * 2.4) * 0.16, 0, Math.cos(i * 2.4) * 0.16], turn: i * 2.4, rise: 1.36 - (i % 3) * 0.1, hangs: 0.16, long: 1.35 + (i % 4) * 0.16, wide: whole ? 0.045 : 0.085, dark: '#4d6232', light: '#a5a860', steps: 3, widest: 0.4 })
    for (let i = 0; i < (whole ? 2 : 1); i++) {
      c.bar('plain', [0.1 * i, 0, 0.05], [0.1 + 0.12 * i, 1.62 - i * 0.22, 0.08], 0.007, '#8f8a50', 3)
      c.tube('plain', [[0.095 + 0.11 * i, 1.4 - i * 0.22, 0.078, 0.021], [0.1 + 0.12 * i, 1.6 - i * 0.22, 0.08, 0.021]], '#5a3826', whole ? 5 : 3, 1, [0, 0, 1])
    }
  }, reeds, random, true)
  sown(work, 'flags', (c) => {
    for (let i = 0; i < (whole ? 9 : 5); i++) blade(c, { at: [Math.sin(i * 2.4) * 0.09, 0, Math.cos(i * 2.4) * 0.09], turn: i * 2.4, rise: 1.3, hangs: 0.1, long: 0.72 + (i % 3) * 0.1, wide: whole ? 0.05 : 0.08, dark: '#3f6236', light: '#86a558' })
    for (const [x, h] of [[0.06, 0.86], [-0.08, 0.76]]) for (let i = 0; i < 3; i++) blade(c, { at: [x, h, 0], turn: i * 2.09, rise: 0.4, hangs: 1.1, long: 0.1, wide: 0.07, dark: '#dfa820', light: '#f2cf3c', widest: 0.6 })
  }, detail.shadows ? flags : flags.filter((_, i) => i % 2), random)
  sown(work, 'pads', (c) => {
    c.skin('plain', 9, 1, (p, q, out) => out.set(-Math.sin(0.3 + p * 5.7) * 0.2 * (1 - q), 0, -Math.cos(0.3 + p * 5.7) * 0.2 * (1 - q)), '#5d7c3a')
  }, pads, random)
  sown(work, 'lilies', (c) => {
    for (let i = 0; i < 8; i++) blade(c, { at: [0, 0.02, 0], turn: i * 0.785, rise: 0.75, hangs: 0.1, long: 0.11, wide: 0.05, dark: '#f2d9d4', light: '#fbf4ea' })
    berry(c, [0, 0.05, 0], 0.025, '#eab63a')
  }, pads.filter((_, i) => i % 6 === 0), random)
  sown(work, 'bank grass', (c) => tuft(c, whole), tufts, random)
}

/** An old bench of oak, grey with rain, that looks to the pond. */
function bench({ k, at }: Work) {
  k.group = 'own bench'
  const f = framed(BENCH, 8)
  const y = at(...BENCH)
  const p = (x: number, up: number, z: number): Point => [f(x, z)[0], y + up, f(x, z)[1]]
  const [OAK, DARK] = ['#8f8674', '#7a7060']
  for (let i = 0; i < 4; i++) beam(k, 'wood', p(-0.85, 0.45, -0.2 + i * 0.13), p(0.85, 0.45, -0.2 + i * 0.13), 0.1, 0.035, OAK)
  for (let i = 0; i < 3; i++) beam(k, 'wood', p(-0.85, 0.58 + i * 0.14, 0.27 + i * 0.03), p(0.85, 0.58 + i * 0.14, 0.27 + i * 0.03), 0.03, 0.1, OAK)
  for (const x of [-0.78, 0.78]) {
    beam(k, 'wood', p(x, -0.1, 0.24), p(x, 0.95, 0.36), 0.07, 0.07, DARK)
    beam(k, 'wood', p(x, -0.1, -0.22), p(x, 0.66, -0.22), 0.07, 0.07, DARK)
    beam(k, 'wood', p(x, 0.68, -0.27), p(x, 0.68, 0.33), 0.08, 0.04, OAK)
    beam(k, 'wood', p(x, 0.4, -0.2), p(x, 0.4, 0.28), 0.05, 0.06, DARK)
  }
}

/** A tuft of meadow grass, knee high. */
export function tuft(c: Clay, full: boolean) {
  const n = full ? 13 : 6
  for (let i = 0; i < n; i++) blade(c, { at: [Math.sin(i * 2.4) * 0.07, 0, Math.cos(i * 2.4) * 0.07], turn: i * 2.4, rise: 1.15 - (i % 3) * 0.2, hangs: 0.45, long: 0.24 + (i % 4) * 0.06, wide: full ? 0.022 : 0.05, dark: '#52692d', light: '#93a050', steps: full ? 2 : 1 })
}
