import { Vector3 } from 'three'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facet } from '../shapes/facet'
import { slope } from './slope'
import type { Covering } from './slope'

export interface Capping {
  finish: Finish
  radius: number
}

const cap = (s: Sculptor, from: Vector3, to: Vector3, { finish, radius }: Capping) => limb(s, from, to, radius, radius, 5, finish)

interface GableOptions {
  overhang: number
  /** The wall filling each triangular end; leave out where the roof runs into another. */
  ends?: Finish
}

/** A pitched roof on a rectangle, its ridge running along x or z. */
export function gableRoof(s: Sculptor, ridge: 'x' | 'z', x: Span, z: Span, eaves: number, rise: number, covering: Covering, capping: Capping, { overhang, ends }: GableOptions): void {
  const [along, over] = ridge === 'x' ? [x, z] : [z, x]
  const middle = (over[0] + over[1]) / 2
  const half = (over[1] - over[0]) / 2
  const drop = (rise / half) * overhang
  const p = (a: number, y: number, o: number) => (ridge === 'x' ? new Vector3(a, y, o) : new Vector3(o, y, a))
  const from = along[0] - overhang * 0.6
  const to = along[1] + overhang * 0.6
  for (const side of [-1, 1]) {
    const edge = middle + side * (half + overhang)
    slope(s, [p(from, eaves - drop, edge), p(to, eaves - drop, edge), p(to, eaves + rise, middle), p(from, eaves + rise, middle)], covering)
  }
  cap(s, p(from, eaves + rise, middle), p(to, eaves + rise, middle), capping)
  if (!ends) return
  for (const a of along) facet(s, [p(a, eaves, over[0]), p(a, eaves, over[1]), p(a, eaves + rise, middle)], ends)
}

/** A roof that slopes on all four sides, coming to a point when the plan is square. */
export function hipRoof(s: Sculptor, x: Span, z: Span, eaves: number, rise: number, covering: Covering, capping: Capping): void {
  const inset = Math.min(x[1] - x[0], z[1] - z[0]) / 2
  const top = eaves + rise
  const [a, b, c, d] = [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]].map(([px, pz]) => new Vector3(px, eaves, pz))
  const long = x[1] - x[0] > z[1] - z[0]
  const first = new Vector3(x[0] + inset, top, z[0] + inset)
  const second = new Vector3(x[1] - inset, top, z[1] - inset)
  const wide = (near: Vector3, far: Vector3, p: Vector3, q: Vector3) => slope(s, p.distanceTo(q) < 1e-4 ? [near, far, p] : [near, far, p, q], covering)
  wide(a, b, long ? second : first, first)
  wide(d, c, second, long ? first : second)
  wide(a, d, long ? first : second, first)
  wide(b, c, second, long ? second : first)
  if (first.distanceTo(second) > 1e-4) cap(s, first, second, capping)
  cap(s, a, first, capping)
  cap(s, c, second, capping)
  cap(s, b, long ? second : first, capping)
  cap(s, d, long ? first : second, capping)
}
