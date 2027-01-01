import { BoxGeometry, Color, Float32BufferAttribute } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { bar, pole } from './shapes'

export const DRY = '#938868'
const [HIGH, FOOT, HEAD] = [1.08, 0.3, 0.19]

/** Walls of stone laid dry: wide at the foot and narrow at the head, with a row of stones on edge along the top. `near` gives every one of these a shape of its own. */
export function dryWalls(work: Work, lines: readonly (readonly Spot[])[], near: boolean) {
  const { k, at, to } = work
  const random = chance(1377)
  const tone = near ? DRY : '#7c7560'
  const copes: Stand[] = []
  for (const line of lines) line.slice(1).forEach((b, n) => {
    const a = line[n]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const pieces = Math.max(1, Math.ceil(long / (near ? 4 : 14)))
    const [p, q] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const point = (s: number, aside: number, up: number): Point => {
      const [u, v] = [a[0] + p * s, a[1] + q * s]
      return [u - q * aside, at(u, v) + up, v + p * aside]
    }
    const start = n * 37
    for (let i = 0; i < pieces; i++) {
      const [s0, s1] = [long * i / pieces, long * (i + 1) / pieces]
      const high = near ? HIGH : HIGH + 0.16
      const side = (way: number) => {
        const [s, t] = way > 0 ? [s0, s1] : [s1, s0]
        k.quad('drystone', point(s, way * FOOT, -0.5), point(t, way * FOOT, -0.5), point(t, way * HEAD, high), point(s, way * HEAD, high), tone, [[start + s, -0.5], [start + t, -0.5], [start + t, high], [start + s, high]])
      }
      side(1)
      side(-1)
      k.quad('drystone', point(s0, HEAD, high), point(s1, HEAD, high), point(s1, -HEAD, high), point(s0, -HEAD, high), tone)
    }
    for (const [s, way] of [[0, -1], [long, 1]]) k.quad('drystone', point(s, -FOOT * way, -0.5), point(s, FOOT * way, -0.5), point(s, HEAD * way, HIGH), point(s, -HEAD * way, HIGH), tone)
    if (near) for (let s = 0.06; s < long;) {
      const thick = 0.11 + random() * 0.09
      const [u, , v] = point(s + thick / 2, 0, 0)
      const light = 0.72 + random() * 0.5
      copes.push({ at: [u, at(u, v) + HIGH - 0.03, v], turn: Math.atan2(p, q) + (random() - 0.5) * 0.3, size: [0.4 + random() * 0.1, 0.18 + random() * 0.13, thick], colour: new Color(DRY).multiplyScalar(light) })
      s += thick + 0.012
    }
  })
  to.crowd(to.shape('cope', () => {
    // a rough stone on edge: a box whose top corners are knocked off
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
    const { position } = box.attributes
    for (let i = 0; i < position.count; i++) if (position.getY(i) > 0.5) position.setXYZ(i, position.getX(i) * 0.66, position.getY(i) - (position.getX(i) > 0 ? 0.12 : 0), position.getZ(i) * 0.8)
    box.computeVertexNormals()
    box.setAttribute('color', new Float32BufferAttribute(new Float32Array(position.count * 3).fill(1), 3))
    box.setAttribute('metres', new Float32BufferAttribute(Array.from({ length: position.count }, (_, i) => [position.getX(i) * 0.1 + 0.25, position.getY(i) * 0.05 + 0.06]).flat(), 2))
    return fromGeometry(box, ['position', 'normal', 'color', 'metres'])
  }), copes, { name: 'own wall tops', frame: 'building', finish: 'dressing', casts: false, receives: true })
}

/** A field gate of five bars, from its hinge to its latch. */
export function gate({ k, at }: Work, a: Spot, b: Spot, colour = '#857a68') {
  const y = (s: Spot) => at(...s)
  const bars = [0.18, 0.38, 0.6, 0.84, 1.12]
  const point = (t: number, h: number): Point => [a[0] + (b[0] - a[0]) * t, y(a) + (y(b) - y(a)) * t + h, a[1] + (b[1] - a[1]) * t]
  for (const h of bars) bar(k, 'painted', point(0.03, h), point(0.97, h), 0.035, 0.085, colour)
  for (const t of [0.03, 0.97]) bar(k, 'painted', point(t, 0.1), point(t, t < 0.5 ? 1.34 : 1.2), 0.07, 0.09, colour, [b[0] - a[0], 0, b[1] - a[1]])
  bar(k, 'painted', point(0.05, 0.2), point(0.62, 1.12), 0.03, 0.08, colour)
  for (const t of [-0.02, 1.02]) pole(k, 'painted', point(t, -0.3), point(t, 1.42), 0.11, colour, 7)
}
