import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facet } from '../shapes/facet'

export interface Covering {
  finish: Finish
  /** A second shade for every other row. */
  second?: Finish
  /** Tiles are half-round and run down the slope; slates lie in level courses that grow smaller towards the ridge. */
  lay: 'tiles' | 'slates'
  pitch: number
  lift: number
}

type Flat = readonly [u: number, v: number]

/** The stretch of a convex outline met by a line at u. */
function stretch(outline: readonly Flat[], u: number): [number, number] {
  const met: number[] = []
  outline.forEach(([u0, v0], i) => {
    const [u1, v1] = outline[(i + 1) % outline.length]
    if (Math.min(u0, u1) <= u && u <= Math.max(u0, u1) && u0 !== u1) met.push(v0 + ((v1 - v0) * (u - u0)) / (u1 - u0))
  })
  return met.length ? [Math.min(...met), Math.max(...met)] : [0, 0]
}

/** Covers one flat side of a roof, whatever its outline, with real tiles or slates. */
export function slope(s: Sculptor, outline: readonly Vector3[], { finish, second = finish, lay, pitch, lift }: Covering): void {
  const normal = new Vector3().crossVectors(outline[1].clone().sub(outline[0]), outline[2].clone().sub(outline[0])).normalize()
  if (normal.y < 0) normal.negate()
  const down = new Vector3(0, -1, 0).addScaledVector(normal, normal.y).normalize()
  const across = new Vector3().crossVectors(normal, down)
  const origin = outline[0]
  const point = (u: number, v: number, raise: number) => origin.clone().addScaledVector(across, u).addScaledVector(down, v).addScaledVector(normal, raise)
  const flat = outline.map((p): Flat => [p.clone().sub(origin).dot(across), p.clone().sub(origin).dot(down)])
  const range = (axis: 0 | 1) => [Math.min(...flat.map((p) => p[axis])) + 1e-5, Math.max(...flat.map((p) => p[axis])) - 1e-5]

  if (lay === 'tiles') {
    const [from, to] = range(0)
    const strips = Math.max(2, Math.round((to - from) / pitch) * 2)
    for (let i = 0; i < strips; i++) {
      const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / strips)
      const [ha, hb] = i % 2 ? [lift, 0] : [0, lift]
      const [a0, a1] = stretch(flat, a)
      const [b0, b1] = stretch(flat, b)
      facet(s, [point(a, a0, ha), point(a, a1, ha), point(b, b1, hb), point(b, b0, hb)], i % 4 < 2 ? second : finish)
    }
    return
  }
  const turned = flat.map(([u, v]): Flat => [v, u])
  const [ridge, eaves] = range(1)
  const courses = Math.max(2, Math.round((eaves - ridge) / pitch))
  const rowAt = (k: number) => eaves - (eaves - ridge) * (1 - (1 - k / courses) ** 1.35)
  for (let k = 0; k < courses; k++) {
    const [low, high] = [rowAt(k), rowAt(k + 1)]
    const [l0, l1] = stretch(turned, low)
    const [h0, h1] = stretch(turned, high)
    facet(s, [point(l0, low, lift), point(l1, low, lift), point(h1, high, 0), point(h0, high, 0)], k % 2 ? second : finish)
    facet(s, [point(l0, low, -lift), point(l1, low, -lift), point(l1, low, lift), point(l0, low, lift)], finish)
  }
}
