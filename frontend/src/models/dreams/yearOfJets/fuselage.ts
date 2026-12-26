import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { hullWhite } from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { cabinGlass, cockpitGlass, darkMetal, pinstripe } from './finishes'

/** Overall length in metres. The jet is sculpted in metres: nose towards +z, port side towards +x, wheels on y = 0. */
export const LENGTH = 30.4
const TAIL = 28.4

/** Metres behind the nose, half width, belly and crown heights. */
const STATIONS: [aft: number, half: number, belly: number, crown: number][] = [
  [0, 0.02, 2.1, 2.14], [0.25, 0.3, 1.84, 2.4], [0.8, 0.58, 1.62, 2.74], [1.9, 0.9, 1.42, 3.06], [2.9, 1.1, 1.32, 3.7], [4.2, 1.25, 1.26, 3.9],
  [5.6, 1.33, 1.25, 3.95], [7, 1.35, 1.25, 3.95], [19, 1.35, 1.25, 3.95], [21.5, 1.25, 1.42, 3.94], [24, 0.98, 1.9, 3.88], [26.2, 0.62, 2.52, 3.78],
  [27.6, 0.32, 2.98, 3.66], [TAIL, 0.08, 3.28, 3.5],
]

function shape(aft: number): readonly [half: number, belly: number, crown: number] {
  const i = Math.max(1, STATIONS.findIndex(([d]) => d >= aft))
  const [a, b] = [STATIONS[i - 1], STATIONS[i]]
  const [before, after] = [STATIONS[Math.max(0, i - 2)], STATIONS[Math.min(STATIONS.length - 1, i + 1)]]
  const span = b[0] - a[0]
  const t = (aft - a[0]) / span
  const between = (k: 1 | 2 | 3) => {
    const flat = (b[k] - a[k]) / span
    const into = i === 1 ? flat : (flat + (a[k] - before[k]) / (a[0] - before[0])) / 2
    const out = b === after ? flat : (flat + (after[k] - b[k]) / (after[0] - b[0])) / 2
    const [t2, t3] = [t * t, t * t * t]
    // straight runs stay straight: a flat neighbour flattens the join
    const m0 = flat === 0 ? 0 : into * span
    const m1 = flat === 0 ? 0 : out * span
    return a[k] * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + b[k] * (3 * t2 - 2 * t3) + m1 * (t3 - t2)
  }
  return [between(1), between(2), between(3)]
}

/** A point on the skin. `around` runs from the crown (0) over the port side (pi / 2) to the belly (pi). */
export function skin(aft: number, around: number, proud = 0): Vector3 {
  const [half, belly, crown] = shape(aft)
  const [middle, tall] = [(belly + crown) / 2, (crown - belly) / 2]
  return new Vector3(Math.sin(around) * (half + proud), middle + Math.cos(around) * (tall + proud), LENGTH / 2 - aft)
}

/** A piece of skin a little proud of the rest: a windscreen pane, a stripe. */
function patch(s: Sculptor, aft: readonly [number, number], around: readonly [number, number], proud: number, finish: Finish, pieces = 2): void {
  const mix = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t
  sheet(s, 2, pieces, (u, v) => skin(mix(aft, v), mix(around, u), proud), finish)
}

/** One of the large ovals that mark this family of jets, lit from the cabin. */
function ovalWindow(s: Sculptor, aft: number, side: number, points: number): void {
  for (const [size, proud, finish] of [[1.3, 0.025, darkMetal], [1, 0.06, cabinGlass]] as const) {
    const at = (angle: number, r: number) => skin(aft + Math.cos(angle) * 0.4 * size * r, side * (1.3 - Math.sin(angle) * 0.235 * size * r), proud)
    const facing = new Vector3(side, 0.26, 0).normalize()
    const centre = s.vertex(at(0, 0), facing, finish)
    const rim = Array.from({ length: points }, (_, i) => s.vertex(at((i / points) * Math.PI * 2, 1), facing, finish))
    rim.forEach((here, i) => {
      const next = rim[(i + 1) % points]
      if (side > 0) s.triangle(centre, next, here)
      else s.triangle(centre, here, next)
    })
  }
}

export function fuselage(s: Sculptor, high: boolean): void {
  const lengths = high ? 44 : 22
  // stations crowd towards the nose, where the curve is tightest
  sheet(s, high ? 24 : 12, lengths, (u, v) => skin(TAIL * v ** 1.5, u * Math.PI * 2), hullWhite)

  // the windscreen wraps round in three panes a side, stepping back as it goes
  const panes: [from: number, to: number, reach: [number, number]][] = [[0.04, 0.62, [1.95, 2.85]], [0.7, 1.02, [2.1, 3.15]], [1.1, 1.36, [2.55, 3.6]]]
  for (const [from, to, reach] of panes) {
    patch(s, reach, [from, to], 0.04, cockpitGlass)
    patch(s, reach, [-to, -from], 0.04, cockpitGlass)
  }
  for (const side of [-1, 1]) {
    const [low, up] = [1.86, 1.94]
    patch(s, [1.2, 27], side > 0 ? [low, up] : [-up, -low], 0.03, pinstripe, high ? 26 : 13)
    for (let i = 0; i < 8; i++) ovalWindow(s, 6.9 + i * 1.5, side, high ? 14 : 8)
  }
}
