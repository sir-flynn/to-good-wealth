import { BoxGeometry, Color, PlaneGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { arc } from '../../kit/building/Kit'
import { fromGeometry } from '../../kit/shape'
import { chance } from '../../kit/random'
import { oval } from '../curves'
import type { Work } from '../kind'

// What lies to the south, in straight lines from the house: the Monument within its ring of flags, and the round memorial by the water.
// Everything is drawn for an eye at least half a kilometre off.

export const MONUMENT: Spot = [117, 909]
export const MEMORIAL: Spot = [4, 1813]
/** The basin before it, about: its middle, and how far it reaches to the sides and towards the house. */
export const BASIN: [middle: Spot, wide: number, deep: number] = [[-235, 1460], 390, 300]
const MARBLE = '#d9d2c2'

/** The Washington Monument: 169 metres of pale marble, its upper part a shade darker, where the first stone ran out. */
function monument({ k, at }: Work) {
  const [u, v] = MONUMENT
  const y = at(u, v)
  k.group = 'own monument'
  const side = (up: number) => 8.4 - 3.15 * up / 152.4
  const ring = (up: number) => {
    const s = side(up)
    return [[u - s, y + up, v + s], [u + s, y + up, v + s], [u + s, y + up, v - s], [u - s, y + up, v - s]] as const
  }
  for (const [from, to, colour] of [[-3, 46, MARBLE], [46, 152.4, '#cdc3b2']] as const) {
    const [low, high] = [ring(from), ring(to)]
    for (let i = 0; i < 4; i++) k.quad('ashlar', low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], colour)
  }
  const top = ring(152.4)
  for (let i = 0; i < 4; i++) k.tri('ashlar', top[i], top[(i + 1) % 4], [u, y + 169.3, v], MARBLE)
}

/** Fifty flags about its foot. */
function flags({ k, to, at }: Work) {
  const spots = arc(MONUMENT, 39, 0, Math.PI * 2, 50).slice(1)
  k.group = 'own flagpoles'
  for (const [u, v] of spots) {
    const y = at(u, v)
    for (const [a, b, c, d] of [[-1, 0, 1, 0], [0, -1, 0, 1]]) for (const way of [1, -1]) k.quad('painted', [u + a * 0.09 * way, y, v + b * 0.09 * way], [u + c * 0.09 * way, y, v + d * 0.09 * way], [u + c * 0.07 * way, y + 7.6, v + d * 0.07 * way], [u + a * 0.07 * way, y + 7.6, v + b * 0.07 * way], '#e8e6df')
  }
  to.crowd(to.shape('small stars and stripes', () => fromGeometry(new PlaneGeometry(2.4, 1.3, 3, 1).translate(1.3, 0, 0))), spots.map(([u, v]) => ({ at: [u, at(u, v) + 6.9, v], turn: 0.35 })), { name: 'flowers far flags', frame: 'building', finish: 'starsAndStripes', spare: 'detail' })
}

/** The Jefferson Memorial: a ring of columns under a shallow dome, a porch towards the house, and its steps. */
function memorial({ k, at, whole }: Work) {
  const [u, v] = MEMORIAL
  const y = Math.max(at(u, v), -18.4)
  k.group = 'own memorial'
  const sides = whole ? 26 : 16
  k.lathe('ashlar', u, v, [[30, y - 2], [30, y + 1.4], [27, y + 1.4], [27, y + 3.2], [24, y + 3.2], [24, y + 4.6], [0, y + 4.6]], '#cfc8b8', sides)
  k.lathe('ashlar', u, v, [[14.5, y + 4.6], [14.5, y + 17]], '#9d9588', sides)
  k.lathe('ashlar', u, v, [[21, y + 17], [22.4, y + 17.2], [22.4, y + 20.6], [18, y + 21], [16.4, y + 21], [16.4, y + 25], [15.6, y + 25.2]], MARBLE, sides)
  k.lathe('ashlar', u, v, [[15.6, y + 25.2], [14.6, y + 28], [12, y + 31.2], [7.6, y + 33.6], [3, y + 34.6], [0, y + 34.8]], '#e3ddd0', sides)
  const post = (pu: number, pv: number) => k.lathe('ashlar', pu, pv, [[0.85, y + 4.6], [0.7, y + 17]], MARBLE, 5)
  for (const [pu, pv] of arc([u, v], 20, 0, Math.PI * 2, sides).slice(1)) post(pu, pv)
  for (let i = 0; i < 8; i++) post(u - 13 + i * 26 / 7, v - 27)
  k.box('ashlar', [u - 15, y + 17, v - 28.4], [u + 15, y + 20.4, v - 16], MARBLE, '')
  k.box('ashlar', [u - 15, y - 2, v - 40], [u + 15, y + 2.4, v - 24], '#cfc8b8')
  const [foot, peak] = [y + 20.4, y + 25]
  k.tri('ashlar', [u + 15, foot, v - 28.4], [u - 15, foot, v - 28.4], [u, peak, v - 28.4], MARBLE)
  k.quad('ashlar', [u, peak, v - 28.4], [u - 15, foot, v - 28.4], [u - 15, foot, v - 15], [u, peak, v - 15], '#bdb6a6')
  k.quad('ashlar', [u + 15, foot, v - 28.4], [u, peak, v - 28.4], [u, peak, v - 15], [u + 15, foot, v - 15], '#bdb6a6')
}

/** Elms in straight rows along the Mall, and the cars and people that are about in the evening, each a few dots. */
function life({ to, at, plant }: Work) {
  const random = chance(1901)
  const rows: { at: Spot; high: number }[] = []
  for (const v of [822, 838, 958, 974]) for (let u = 400; u < 1500; u += 24) rows.push({ at: [u + random() * 4, v + random() * 3], high: 14 + random() * 4 })
  for (const v of [1010, 1022]) for (let u = -520; u > -1250; u -= 24) rows.push({ at: [u, v + random() * 3], high: 13 + random() * 4 })
  for (let i = 0; i < 64; i++) { // cherry trees and elms round the water
    const a = i / 64 * Math.PI * 2
    rows.push({ at: [BASIN[0][0] + Math.sin(a) * (BASIN[1] + random() * 30), BASIN[0][1] + Math.cos(a) * (BASIN[2] + random() * 30)], high: 6 + random() * 4 })
  }
  plant('broad', rows.filter(({ at: [u, v] }) => at(u, v) > -18.2), 0)
  const cars: Parameters<typeof to.crowd>[1] = []
  const paints = ['#22252c', '#8d9096', '#dcdcd8', '#5b1f26', '#23405a', '#c9cbce']
  for (const [v, side] of [[596, 1], [602, -1], [252, 1], [258, -1]] as const) for (let u = -640; u < 640; u += 15 + random() * 46) cars.push({ at: [u, at(u, v) + 0.1, v], turn: Math.PI / 2 * side, colour: new Color(paints[Math.floor(random() * paints.length)]) })
  to.crowd(to.shape('car far off', () => fromGeometry(new BoxGeometry(1.8, 1.3, 4.4).translate(0, 0.75, 0), ['position', 'normal'])), cars, { name: 'cars far off', frame: 'building', finish: 'speck', spare: 'detail' })
  const people: typeof cars = []
  const coats = ['#26324a', '#7a2430', '#ded6c6', '#3e5a49', '#1c1c20', '#b06a4a']
  for (let i = 0; i < 190; i++) {
    const [a, r] = [random() * 6.3, 42 + random() ** 2 * 120]
    const [u, v] = i < 110 ? [MONUMENT[0] + Math.sin(a) * r, MONUMENT[1] + Math.cos(a) * r] : [(random() - 0.5) * 260, 262 + random() * 300]
    people.push({ at: [u, at(u, v), v], turn: a, size: [0.95 + random() * 0.2, 0.9 + random() * 0.2, 1], colour: new Color(coats[i % coats.length]) })
  }
  to.crowd(to.shape('somebody far off', () => fromGeometry(new BoxGeometry(0.5, 1.7, 0.3).translate(0, 0.85, 0), ['position', 'normal'])), people, { name: 'people far off', frame: 'building', finish: 'speck', spare: 'detail' })
}

/** A wood seen from the side and from far off: dark, with an uneven top that stands soft against what is behind it. Nobody ever comes round to its back. */
function treeLine(k: Work['k'], line: readonly Spot[], at: Work['at'], high: number, step: number, tones: readonly string[], random: () => number) {
  let run = 0
  let [before, tall] = [line[0], high * 0.4]
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let along = step; along <= long + 0.01; along += step * (0.7 + random() * 0.6)) {
      const to: Spot = [a[0] + (b[0] - a[0]) * along / long, a[1] + (b[1] - a[1]) * along / long]
      const next = high * (0.62 + random() * 0.5) * (random() < 0.06 ? 0.35 : 1)
      if (at(...to) > -18 && at(...before) > -18) {
        // crowns bulge a little between two dips, and lean back into the wood
        const mid: Spot = [(before[0] + to[0]) / 2, (before[1] + to[1]) / 2]
        const top = Math.max(tall, next) * 1.08
        const up = ([u, v]: Spot, y: number, back = 0): Point => [u, at(u, v) + y, v + back]
        const tone = tones[Math.floor(random() * tones.length)]
        const [s0, s1, s2] = [run, run + step / 2, run + step]
        k.quad('hedge', up(before, -2), up(to, -2), up(to, next * 0.8, 4), up(before, tall * 0.8, 4), tone, [[s0, 1], [s2, 1], [s2, 3], [s0, 3]])
        k.quad('hedge', up(before, tall * 0.8, 4), up(mid, next * 0.6, 3), up(to, next * 0.8, 4), up(mid, top, 5), tone, [[s0, 3], [s1, 2], [s2, 3], [s1, 4]])
      }
      run += step
      ;[before, tall] = [to, next]
    }
  }
}

/** The far bank and the woods behind it: dark by the water, and paler the farther off they stand, for the haze. */
function woods({ k, at, whole }: Work) {
  k.group = 'own woods'
  const random = chance(1932)
  const step = whole ? 26 : 70
  const rows: [v: number, high: number, tones: string[]][] = [[2450, 13, ['#39442f', '#434c33', '#333e2e']], [2850, 17, ['#434e3a', '#4b5440']], [3500, 22, ['#525c4b', '#4b5748']], [4600, 30, ['#606a5f', '#5a655c']]]
  for (const [v, high, tones] of whole ? rows : [rows[0], rows[2]]) treeLine(k, Array.from({ length: 19 }, (_, i): Spot => [3600 - i * 400, v + Math.sin(i * 1.7) * 60]), at, high, step * (1 + v / 9000), tones, random)
  // and round the far side of the basin, behind the round memorial
  const [[u, v], wide, deep] = BASIN
  treeLine(k, oval([u, v], wide + 34, deep + 30, 58, -58, 16), at, 9, step * 0.8, ['#3c4630', '#485034', '#424a31'], random)
}

export function south(work: Work) {
  woods(work)
  monument(work)
  memorial(work)
  if (!work.whole) return
  flags(work)
  life(work)
}
