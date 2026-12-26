import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { bulb, hullWhite } from '../../sculpt/palette'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { darkMetal, pinstripe } from './finishes'
import { LENGTH } from './fuselage'

type Rib = readonly [out: number, up: number, aft: number, chord: number, thickness: number]

const WING: Rib[] = [
  [0, 1.62, 9.8, 8.6, 0.12], [1.3, 1.66, 10.8, 7.5, 0.12], [5.2, 1.98, 13.7, 4.9, 0.11], [13.5, 2.62, 19.75, 1.95, 0.1],
  [14.35, 2.84, 20.45, 1.6, 0.1], [14.8, 3.35, 21.1, 1.25, 0.09], [15.15, 4.35, 22.2, 0.7, 0.08], [15.17, 4.4, 22.25, 0.65, 0],
]
const FIN: Rib[] = [[0, 3.5, 20.6, 6.9, 0.11], [0, 4.3, 22, 5.6, 0.1], [0, 7.55, 25.5, 3.5, 0.1]]
const TAILPLANE: Rib[] = [[0, 7.62, 25.4, 3.6, 0.09], [5.5, 7.52, 28.9, 1.45, 0.08], [5.6, 7.52, 29, 1.35, 0]]

/** Half thickness of an aerofoil, as a share of its chord, a share p behind its leading edge. */
const camber = (p: number, thickness: number) =>
  (thickness / 0.2) * (0.2969 * Math.sqrt(p) - 0.126 * p - 0.3516 * p ** 2 + 0.2843 * p ** 3 - 0.1036 * p ** 4)

/** A swept surface drawn through a few aerofoil ribs, for one side of the aircraft. */
function foil(s: Sculptor, ribs: readonly Rib[], side: number, around: number, finish: Finish): void {
  const last = ribs.length - 1
  const at = (u: number, v: number) => {
    const i = Math.min(last - 1, Math.floor(u * last))
    const [a, b] = [ribs[i], ribs[i + 1]]
    const [out, up, aft, chord, thickness] = a.map((value, k) => value + (b[k] - value) * (u * last - i))
    const lean = Math.hypot(b[0] - a[0], b[1] - a[1])
    const p = (1 + Math.cos(v * Math.PI * 2)) / 2
    const lift = camber(p, thickness) * chord * Math.sign(Math.sin(v * Math.PI * 2))
    const [nx, ny] = [-(b[1] - a[1]) / lean, (b[0] - a[0]) / lean]
    return new Vector3(side * (out + nx * lift), up + ny * lift, LENGTH / 2 - aft - p * chord)
  }
  sheet(s, last, around, at, finish, side < 0)
}

/** An engine pod on its stub pylon, high on the rear fuselage. */
function engine(s: Sculptor, side: number, sides: number): void {
  const place = new Matrix4().makeRotationX(Math.PI / 2).setPosition(side * 2.5, 3.35, LENGTH / 2 - 25.9)
  const pod: [number, number][] = [[0.5, 0], [0.56, 0.05], [0.78, 1.3], [0.94, 2.8], [0.98, 4.3], [0.9, 5.6], [0.84, 5.9], [0.78, 5.8], [0.74, 5]]
  revolve(s, pod, sides, hullWhite, place)
  revolve(s, [[0.001, -0.5], [0.3, 0.2], [0.5, 0.25]], sides, darkMetal, place)
  revolve(s, [[0.76, 5.1], [0.2, 5.15], [0.001, 5.5]], sides, darkMetal, place)
  const lip: [number, number][] = [[0.91, 5.5], [0.85, 5.93], [0.77, 5.82]]
  revolve(s, lip, sides, darkMetal, place)
  const reach = [1, 1.75].map((x) => x * side).sort((a, b) => a - b)
  box(s, [reach[0], reach[1]], [3.22, 3.48], [LENGTH / 2 - 24.6, LENGTH / 2 - 20.9], hullWhite)
}

export function wingsAndTail(s: Sculptor, high: boolean): void {
  const around = high ? 14 : 8
  for (const side of [-1, 1]) {
    foil(s, WING, side, around, hullWhite)
    foil(s, TAILPLANE, side, around, hullWhite)
    engine(s, side, high ? 18 : 10)
    const tip = [side * 14.4 - 0.12, side * 14.4 + 0.12] as const
    box(s, tip, [2.76, 2.94], [LENGTH / 2 - 20.85, LENGTH / 2 - 20.4], bulb)
  }
  foil(s, FIN, 1, around, pinstripe)
  // the bullet fairing where fin and tailplane meet
  const bullet = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 7.6, LENGTH / 2 - 29.9)
  revolve(s, [[0.001, 0], [0.12, 0.7], [0.2, 2.2], [0.19, 3.9], [0.1, 4.8], [0.001, 5.1]], high ? 10 : 6, hullWhite, bullet)
  // and the fairing under the wing root
  sheet(s, high ? 12 : 6, high ? 10 : 5, (u, v) => {
    const [angle, swell] = [Math.PI * (0.5 + u), Math.sin(Math.PI * v) ** 0.6]
    return new Vector3(-Math.cos(angle + Math.PI / 2) * 1.55 * swell, 1.75 + Math.sin(angle + Math.PI / 2) * 0.68 * swell, LENGTH / 2 - 8.6 - v * 11.4)
  }, hullWhite, true)
}
