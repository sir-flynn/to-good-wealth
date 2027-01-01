import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { LAKE, PLANE } from './measures'
import type { Ring, Solid } from './Solid'

// A classic of the bush, and of no make: high wing on one strut a side, slab sides, round engine, tall rounded fin, on two floats. x is to its left
// wing, z to its nose, and y is counted from the water.

const [WHITE, PLUM, GLASS, METAL, DARK] = ['#ece6e2', '#5a3a70', '#2f3a44', '#a9adb0', '#2b2a2c']

/** A wing or a tail: a section stretched from tip to tip, thick in front and thin behind. Its chord and height may change on the way. */
function wing(s: Solid, half: number, lead: number, trail: number, y: number, thick: number, tone: (out: number) => string, round: number, steps: number) {
  const section = [[1, 0], [0.86, 0.55], [0.6, 0.9], [0.25, 0.8], [0, 0.05], [0.25, -0.18], [0.6, -0.34], [0.88, -0.34]] as const
  const rows = Array.from({ length: steps * 2 + 1 }, (_, i) => {
    const t = i / steps - 1
    const x = Math.sign(t) * (Math.abs(t) < 0.5 ? Math.abs(t) * 1.6 : 0.8 + 0.2 * Math.sin((Math.abs(t) - 0.5) * Math.PI)) * half
    const edge = Math.max(0, (Math.abs(x) - (half - round)) / round)
    const k = Math.sqrt(Math.max(0.0004, 1 - edge * edge))
    const middle = trail + (lead - trail) * 0.55
    return section.map(([a, b]): Point => [x, y + b * thick * k, middle + (trail + (lead - trail) * a - middle) * k])
  })
  s.skin('gloss', rows, (along) => tone(Math.abs(along * 2 - 1)))
}

export function plane(s: Solid, { whole }: Work, plain = false) {
  const fine = whole && !plain
  const sides = fine ? 16 : 9
  s.at([PLANE.u, LAKE - 0.1, PLANE.v], PLANE.turn, () => {
    // the body, and the cabin on top of it
    const body: Ring[] = [[0, 2.14, -5.7, 0.03, 0.1], [0, 2.13, -5.1, 0.11, 0.24], [0, 2.05, -3.6, 0.27, 0.4], [0, 1.96, -2.2, 0.45, 0.56], [0, 1.92, -0.9, 0.62, 0.7], [0, 1.9, 0.4, 0.66, 0.74], [0, 1.88, 1.4, 0.65, 0.72], [0, 1.9, 2.1, 0.62, 0.66]]
    s.loft('gloss', body, WHITE, { sides, square: 4 })
    s.loft('gloss', [[0, 2.46, -1.7, 0.3, 0.1], [0, 2.56, -1.2, 0.48, 0.2], [0, 2.64, -0.4, 0.58, 0.27], [0, 2.64, 0.9, 0.58, 0.27], [0, 2.58, 1.25, 0.56, 0.2], [0, 2.5, 1.66, 0.52, 0.05]], WHITE, { sides, square: 4 })
    // engine: a cowl open in front, its cylinders within, and the boss
    const cowl: Ring[] = [[0, 1.96, 2.0, 0.66, 0.68], [0, 1.97, 2.25, 0.72, 0.72], [0, 1.98, 2.75, 0.69, 0.69], [0, 1.98, 2.98, 0.58, 0.58]]
    s.loft('gloss', cowl, (along) => (along > 0.9 ? '#cfc8c4' : WHITE), { sides: fine ? 20 : 10, ends: false })
    s.loft('gloss', [[0, 1.98, 2.55, 0.5, 0.5], [0, 1.98, 2.9, 0.58, 0.58]], DARK, { sides: fine ? 20 : 10 })
    if (fine) for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2
      s.bar('steel', [[Math.sin(a) * 0.18, 1.98 + Math.cos(a) * 0.18, 2.9], [Math.sin(a) * 0.5, 1.98 + Math.cos(a) * 0.5, 2.9]], [0.07, 0.085], '#77746f', { sides: 6 })
    }
    s.bar('gloss', [[0, 1.98, 2.9], [0, 1.98, 3.12]], 0.15, '#6a6865', { sides: 10 })
    s.bar('gloss', [[0, 1.98, 3.1], [0, 1.98, 3.2], [0, 1.98, 3.34], [0, 1.98, 3.42]], [0.16, 0.15, 0.09, 0.02], PLUM, { sides: 10 })
    for (let i = 0; i < 3; i++) s.at([0, 1.98, 3.18], 0, () => {
      s.skin('gloss', [0.1, 0.35, 0.8, 1.15, 1.29].map((r, k) => {
        const [w, twist] = [[0.05, 0.085, 0.1, 0.085, 0.02][k], 0.9 - k * 0.16]
        return [[w, 0.012], [0, 0.03], [-w, -0.012], [0, -0.03]].map(([x, z]): Point => [-(x * Math.cos(twist) - z * Math.sin(twist)), r, x * Math.sin(twist) + z * Math.cos(twist)])
      }), (along) => (along > 0.88 ? '#d9b04a' : '#3a393b'))
    }, 0, 24 + i * 120)
    // windscreen in three panes, doors with their windows, a round one behind
    const pane = (points: Point[]) => s.flat('gloss', points, GLASS)
    for (const side of [-1, 1]) {
      const turn = (points: Point[]) => pane(side > 0 ? points : points.map(([x, y, z]): Point => [-x, y, z]).reverse())
      turn([[0.02, 2.53, 1.685], [0.47, 2.52, 1.655], [0.47, 2.8, 1.3], [0.02, 2.82, 1.315]])
      turn([[0.52, 2.5, 1.6], [0.628, 2.46, 1.15], [0.6, 2.8, 0.98], [0.52, 2.8, 1.28]])
      for (const [a, b] of [[0.24, 0.92], [-0.52, 0.14], [-1.12, -0.64]]) {
        turn([[0.665, 2.2, b], [0.665, 2.2, a], [0.615, 2.72, a + 0.03], [0.615, 2.72, b - 0.03]])
        if (fine) for (const z of [a - 0.02, b + 0.02]) s.bar('gloss', [[side * 0.672, 2.18, z], [side * 0.615, 2.75, z]], 0.018, '#cfc9c4', { sides: 4 })
      }
      // the line along its flank, which narrows to the tail
      const stripe = (z: number): [number, number] => {
        const i = Math.max(1, body.findIndex((ring) => ring[2] >= z))
        const [p, q] = [body[i - 1], body[i]]
        const t = (z - p[2]) / (q[2] - p[2])
        return [p[3] + (q[3] - p[3]) * t, p[1] + (q[1] - p[1]) * t]
      }
      for (let z = -4.8; z < 1.95; z += 0.45) {
        const [[w0, y0], [w1, y1]] = [stripe(z), stripe(z + 0.45)]
        const high = (at: number) => 0.05 + 0.07 * Math.min(1, (at + 5) / 4)
        const [h0, h1] = [high(z), high(z + 0.45)]
        const points: Point[] = [[side * (w1 + 0.012), y1 - 0.06 - h1, z + 0.45], [side * (w0 + 0.012), y0 - 0.06 - h0, z], [side * (w0 + 0.012), y0 - 0.06 + h0, z], [side * (w1 + 0.012), y1 - 0.06 + h1, z + 0.45]]
        s.flat('gloss', side > 0 ? points : points.reverse(), PLUM)
      }
      // one strut a side, flat in the wind, and the exhaust
      s.bar('gloss', [[side * 0.6, 1.36, 0.5], [side * 3.5, 2.84, 0.42]], 0.055, WHITE, { sides: 6 })
      s.bar('steel', [[side * 0.5, 1.35, 2.5], [side * 0.56, 1.2, 1.9], [side * 0.58, 1.14, 1.5]], 0.07, '#6b5d52', { sides: 7, ends: DARK })
    }
    wing(s, 7.3, 1.3, -0.42, 2.92, 0.16, (out) => (out > 0.78 && out < 0.9 ? PLUM : WHITE), 0.7, fine ? 14 : 8)
    wing(s, 2.4, -4.55, -5.6, 2.33, 0.06, () => WHITE, 0.45, fine ? 8 : 4)
    for (const [x, light] of [[-7.24, '#3f9a63'], [7.24, '#c8342e']] as const) s.ball('gloss', [x, 2.95, 0.6], [0.06, 0.045, 0.1], light, 7)
    // the fin, broad and rounded, with a long fillet along the spine
    const fin: [z: number, y: number][] = [[-3.1, 2.4], [-4.1, 2.62], [-4.5, 3.05], [-4.75, 3.55], [-5.05, 3.86], [-5.45, 3.94], [-5.85, 3.72], [-6.08, 3.2], [-6.06, 2.6], [-5.82, 2.1], [-5.4, 1.98], [-4.6, 2.2]]
    for (const side of [-1, 1]) {
      const face = fin.map(([z, y]): Point => [side * (z < -3.2 && y < 3.8 && z > -6 ? 0.055 : 0.025), y, z])
      const middle: Point = [side * 0.058, 2.9, -5.1]
      face.forEach((a, i) => {
        const b = face[(i + 1) % face.length]
        s.flat('gloss', side > 0 ? [middle, b, a].reverse() : [middle, a, b].reverse(), PLUM)
        if (side > 0) s.flat('gloss', [a, b, [-b[0], b[1], b[2]], [-a[0], a[1], a[2]]].reverse() as Point[], PLUM)
      })
    }
    // floats: a keel in front of the step and behind it, a deck, struts, and a rudder in the water
    for (const side of [-1, 1]) {
      const x = side * 1.32
      s.loft('steel', [[x, 0.42, -4.15, 0.07, 0.1], [x, 0.3, -2.4, 0.27, 0.24], [x, 0.2, -0.42, 0.38, 0.36]], METAL, { sides, square: 3 })
      s.loft('steel', [[x, 0.14, -0.4, 0.4, 0.42], [x, 0.14, 0.8, 0.41, 0.42], [x, 0.18, 2.0, 0.37, 0.38], [x, 0.3, 2.9, 0.24, 0.26], [x, 0.44, 3.4, 0.07, 0.09]], METAL, { sides, square: 3 })
      s.box('gloss', [x, 0.16, -4.26], [0.03, 0.5, 0.26], '#8d9093')
      s.ball('gloss', [x, 0.44, 3.42], [0.08, 0.09, 0.09], '#3a393b', 8)
      for (const z of [1.5, -1.25]) {
        s.bar('steel', [[x, 0.5, z], [side * 0.5, 1.28, z + (z > 0 ? -0.1 : 0.5)]], 0.045, METAL, { sides: 6 })
        if (side > 0) s.bar('steel', [[x, 0.46, z], [-x, 0.46, z]], 0.04, METAL, { sides: 6 })
      }
      s.bar('steel', [[x, 0.5, -1.2], [side * 0.5, 1.26, 1.3]], 0.03, METAL, { sides: 5 })
      if (fine) {
        for (let i = 0; i < 4; i++) s.bar('steel', [[side * 1.0, 0.62 + i * 0.27, 0.62 - i * 0.03], [side * 0.72, 0.62 + i * 0.27, 0.62 - i * 0.03]], 0.014, METAL, { sides: 4 })
        for (const back of [side * 1.0, side * 0.72]) s.bar('steel', [[back, 0.5, 0.63], [back, 1.5, 0.52]], 0.016, METAL, { sides: 4 })
        for (let z = -3; z < 3; z += 0.75) s.box('gloss', [x, z < -0.4 ? 0.57 - (-0.4 - z) * 0.01 : 0.565, z], [0.09, 0.03, 0.02], '#7d8083')
      }
    }
    if (fine) s.bar('painted', [[0.3, 2.94, -0.2], [0.02, 3.9, -5.4]], 0.006, '#4a4a4c', { sides: 3, ends: '' })
  })
}
