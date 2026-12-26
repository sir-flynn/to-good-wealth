import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { surface } from './surface'

/** A hull in metres: x runs from the stern to the bow, y up from the waterline. t is 0 at the stern and 1 at the bow. */
export interface HullShape {
  /** Half width, where h is 0 at the waterline and 1 at the deck edge. */
  side: (t: number, h: number) => number
  sheer: (t: number) => number
  x: (t: number, h: number) => number
}

/** A strip of planking with its own colour, between two heights in metres. */
export interface Strake {
  from: (t: number) => number
  to: (t: number) => number
  rows: number
  finish: Finish
}

export const at = (shape: HullShape, t: number, y: number, side: number): Vector3 => {
  const h = y / shape.sheer(t)
  return new Vector3(shape.x(t, h), y, side * shape.side(t, h))
}

export function hull(s: Sculptor, shape: HullShape, strakes: readonly Strake[], stations: number, deckDrop: number, deck: Finish): void {
  for (const { from, to, rows, finish } of strakes) {
    const y = (t: number, v: number) => from(t) + (to(t) - from(t)) * v
    for (const side of [-1, 1]) surface(s, stations, rows, (t, v) => at(shape, t, y(t, v), side), finish, { flip: side < 0 })
    // the transom
    surface(s, 2, rows, (u, v) => at(shape, 0, y(0, v), 1).multiply(new Vector3(1, 1, 1 - u * 2)), finish, { flip: true })
  }
  surface(s, stations, 2, (t, v) => {
    const y = shape.sheer(t) - deckDrop
    return at(shape, t, y, 1).multiply(new Vector3(1, 1, 1 - v * 2)).add(new Vector3(0, 0.05 * Math.sin(Math.PI * v), 0))
  }, deck)
}

export const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
