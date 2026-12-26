import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import { leaf } from '../../sculpt/organic'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { smooth } from '../../kit/shapes/hull'
import { blend, surface } from '../../kit/shapes/surface'

const hide = finish('#5a4f66', 0.32)
const mist = finish('#cfc4dc', 0.9, { glow: 0.06 })
const scarred = finish('#8d7f98', 0.4)

export const WHALE = 16.5 // metres, a grown male

// half height and half width of the body
const height = (t: number) => (t > 0.94 ? 1.42 * Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.06) ** 2)) : 0.28 + 1.14 * smooth(0.02, 0.55, t) + 0.08 * Math.sin(Math.PI * smooth(0.3, 0.9, t)))
const width = (t: number) => (t > 0.94 ? 1.05 : 0.2 + 0.98 * smooth(0.04, 0.5, t) - 0.13 * smooth(0.65, 0.94, t)) * (t > 0.94 ? Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.06) ** 2)) : 1)
/** The low hump two thirds of the way back, with a row of knuckles behind it, in place of a fin. */
const ridge = (t: number) => 0.42 * Math.max(0, 1 - Math.abs(t - 0.36) / 0.05) + (t < 0.32 && t > 0.12 ? 0.09 * Math.max(0, Math.sin(t * 150)) : 0)

/** One lobe pair of a tail, lying flat with its root at the origin and its tips swept back along -x. */
function flukes(s: Sculptor, steps: number, place: Matrix4): void {
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      surface(s, steps, 4, (u, v) => {
        const front = 0.6 - 1.15 * u ** 1.5
        const back = -0.6 - 0.42 * Math.sin(Math.PI * u ** 0.75) + 0.34 * (1 - u) ** 5
        const thick = 0.17 * (1 - u) * Math.sin(Math.PI * v ** 0.7)
        return new Vector3(front + (back - front) * v, face * thick + 0.16 * Math.sin(u * 2.4) - 0.2 * u * u, side * u * 2.4).applyMatrix4(place)
      }, hide, { flip: side * face > 0 })
    }
  }
}

/** A sperm whale in metres: x runs from the tail to the square head, y = 0 along its middle. */
export function whale(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  surface(s, high ? 44 : 20, high ? 18 : 10, (u, v) => {
    const round = v * Math.PI * 2
    const [c, w] = [Math.cos(round), Math.sin(round)]
    // the head is closer to a box than a tube
    const square = 1 - 0.32 * smooth(0.6, 0.8, u)
    const shape = (n: number) => Math.sign(n) * Math.abs(n) ** square
    const crest = c > 0.85 ? ridge(u) * ((c - 0.85) / 0.15) : 0
    return new Vector3(u * WHALE, shape(c) * height(u) + crest, shape(w) * width(u))
  }, (u, v) => blend(hide, scarred, 0.55 * Math.max(0, Math.sin(u * 47 + Math.sin(v * 31) * 2)) * smooth(0.55, 0.9, u) + (v > 0.3 && v < 0.7 ? 0.3 : 0)))
  // the blowhole sits at the front of the head, to the left
  surface(s, 6, 3, (u, v) => new Vector3(WHALE - 0.95 + 0.55 * u, 1.3 + 0.14 * Math.sin(Math.PI * v), -0.55 + 0.3 * v), hide, { flip: true })
  flukes(s, high ? 8 : 4, new Matrix4().makeTranslation(-0.3, 0, 0))
}

/** The tail of a whale going down: the stock stands out of the water and the flukes spread above it. */
export function soundingTail(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  surface(s, high ? 10 : 5, high ? 12 : 8, (u, v) => {
    const round = v * Math.PI * 2
    const r = 1.05 - 0.72 * smooth(0, 1, u)
    return new Vector3(-0.9 * (1 - u) ** 2 + r * 1.1 * Math.cos(round), -0.6 + 4 * u, r * 0.62 * Math.sin(round))
  }, hide)
  flukes(s, high ? 10 : 5, new Matrix4().makeTranslation(0, 3.9, 0).multiply(new Matrix4().makeRotationZ(-1.95)))
}

/** The bushy blow, thrown forward and to the left at about 45 degrees: fine jets that open out and break into drops. */
export function blow(s: Sculptor, from: Vector3, jets: number, random: Random): void {
  const drop = new IcosahedronGeometry(1, 0)
  const start = from.clone().sub(new Vector3(0.1, 0.2, -0.05))
  for (let i = 0; i < jets; i++) {
    const reach = 0.55 + 0.45 * random()
    const spread = 1.9 * reach
    const tip = from.clone().add(new Vector3(
      2 * reach + (random() - 0.5) * spread, 3.7 * reach + (random() - 0.5) * 0.7, -1.3 * reach + (random() - 0.5) * spread,
    ))
    leaf(s, start, tip, 0.14 + 0.14 * random(), mist)
    const size = 0.05 + 0.1 * random()
    s.add(drop, mist, new Matrix4().makeScale(size, size, size).setPosition(tip.lerp(start, 0.3 * random() - 0.2)))
  }
}
