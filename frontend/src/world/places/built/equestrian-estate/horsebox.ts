import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { IRON, STAND } from './measures'
import { bar, pole } from './shapes'
import { shade } from './tones'

const [PAINT, CREAM, GLASS, CHROME] = ['#4b2f52', '#e2d8c0', '#26323e', '#a9adb0']
type Flat = readonly (readonly [a: number, b: number])[]

/** A coachbuilt lorry for three horses, 7.5 m long and 3.3 high, with a bed over its cab and its ramp let down. */
export function horsebox({ k, at }: Work) {
  const { u, v, turn } = STAND
  const ground = at(u, v)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  /** x across it, z forward. */
  const P = (x: number, y: number, z: number): Point => [u + x * c + z * s, ground + y, v - x * s + z * c]
  const box = (finish: string, [x0, x1]: [number, number], [y0, y1]: [number, number], [z0, z1]: [number, number], colour: string) => {
    k.quad(finish, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), colour)
    k.quad(finish, P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), colour)
    k.quad(finish, P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), colour)
    k.quad(finish, P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), colour)
    k.quad(finish, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), colour)
    k.quad(finish, P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), colour)
  }
  k.group = 'own horsebox'
  // the body: its edges along the roof are rounded, and it stands open at the back
  const W = 1.25
  const round = k.fine ? 5 : 2
  const roof: [number, number][] = [[W, 0.72], [W, 3.02]]
  for (let i = 1; i <= round; i++) { const a = i / round * Math.PI / 2; roof.push([W - 0.26 * (1 - Math.cos(a)), 3.02 + Math.sin(a) * 0.26]) }
  const half = roof.length
  const whole = [...roof, ...roof.map(([x, y]): [number, number] => [-x, y]).reverse()]
  const [back, nose] = [-3.75, 1.55]
  for (let i = 0; i + 1 < whole.length; i++) {
    const [[x0, y0], [x1, y1]] = [whole[i], whole[i + 1]]
    const colour = i >= half - 1 && i <= half - 1 ? CREAM : PAINT
    k.quad('gloss', P(x0, y0, nose), P(x0, y0, back), P(x1, y1, back), P(x1, y1, nose), colour)
  }
  const inside = '#b9ab90'
  const t = 0.09
  for (const side of [-1, 1]) k.quad('boxlight', P(side * (W - t), 0.9, nose - 0.2), P(side * (W - t), 0.9, back), P(side * (W - t), 3.1, back), P(side * (W - t), 3.1, nose - 0.2), inside)
  k.quad('boxlight', P(-W + t, 0.9, back), P(W - t, 0.9, back), P(W - t, 0.9, nose - 0.2), P(-W + t, 0.9, nose - 0.2), '#5b5347')
  k.quad('boxlight', P(-W + t, 0.9, -0.9), P(W - t, 0.9, -0.9), P(W - t, 3.1, -0.9), P(-W + t, 3.1, -0.9), inside)
  k.quad('boxlight', P(-W + t, 3.1, back), P(W - t, 3.1, back), P(W - t, 3.1, nose - 0.2), P(-W + t, 3.1, nose - 0.2), inside)
  for (const side of [-1, 1]) box('gloss', side < 0 ? [-W, -W + t] : [W - t, W], [0.72, 3.1], [back - 0.03, back], shade(PAINT, 1.1))
  box('gloss', [-W + t, W - t], [3.06, 3.24], [back - 0.03, back + 0.05], PAINT)
  box('gloss', [-W, W], [0.72, 0.9], [back, back + 0.1], PAINT)
  for (const x of [-0.42, 0.42]) { // partitions between the horses, padded
    box('canvas', [x - 0.04, x + 0.04], [1.25, 2.1], [back + 0.35, -1.1], '#4a4038')
    bar(k, 'steel', P(x, 2.16, back + 0.3), P(x, 2.16, -1), 0.05, 0.05, CHROME)
  }
  // the front of the body, and the bed over the cab with its raked nose
  const profile = (flat: Flat, w: number, colours: (i: number) => string, finish: (i: number) => string = () => 'gloss', smooth = false) => {
    const points = flat.map(([z, y]) => [z, y] as const)
    for (let i = 0; i < points.length; i++) {
      const [[z0, y0], [z1, y1]] = [points[i], points[(i + 1) % points.length]]
      const way = (n: number): Point => { // the way a curved front faces at one of its points
        const [[za, ya], [zb, yb]] = [points[Math.max(1, n - 1)], points[Math.min(points.length - 2, n + 1)]]
        const l = Math.hypot(yb - ya, zb - za)
        return [(yb - ya) / l * s, (za - zb) / l, (yb - ya) / l * c]
      }
      const round = smooth && i > 0 && i < points.length - 2
      k.quad(finish(i), P(-w, y0, z0), P(w, y0, z0), P(w, y1, z1), P(-w, y1, z1), colours(i), undefined, round ? [way(i), way(i), way(i + 1), way(i + 1)] : undefined)
    }
    for (let i = 1; i + 1 < points.length; i++) {
      const [a, b, d] = [points[0], points[i], points[i + 1]]
      k.tri('gloss', P(w, a[1], a[0]), P(w, d[1], d[0]), P(w, b[1], b[0]), PAINT)
      k.tri('gloss', P(-w, a[1], a[0]), P(-w, b[1], b[0]), P(-w, d[1], d[0]), PAINT)
    }
  }
  const curve: [number, number][] = [[3, 2.26], [3.3, 2.36], [3.45, 2.52], [3.5, 2.72], [3.45, 2.94], [3.32, 3.12], [3.14, 3.24], [2.94, 3.28]]
  profile([[nose, 2.26], ...curve, [nose, 3.28]], W, (i) => (i > 7 ? CREAM : PAINT), undefined, true)
  bar(k, 'gloss', P(-W - 0.004, 2.62, 3.497), P(W + 0.004, 2.62, 3.497), 0.02, 0.06, CREAM)
  // the cab: bonnet, windscreen and roof
  const cab: Flat = [[nose, 0.5], [3.72, 0.5], [3.78, 0.95], [3.7, 1.3], [3.2, 2.2], [3.05, 2.3], [nose, 2.3]]
  profile(cab, W - 0.1, () => PAINT)
  const w = W - 0.2
  const lay = (x0: number, x1: number, z0: number, y0: number, z1: number, y1: number, colour: string) => k.quad('steel', P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1), colour)
  lay(-w, w, 3.685, 1.37, 3.24, 2.17, GLASS)
  for (const side of [-1, 1]) {
    const x = side * (W - 0.094)
    const four = [[3.52, 1.42], [2.3, 1.42], [2.3, 2.12], [3.16, 2.12]].map(([z, y]) => P(x, y, z))
    if (side > 0) k.quad('steel', four[0], four[1], four[2], four[3], GLASS)
    else k.quad('steel', four[1], four[0], four[3], four[2], GLASS)
    bar(k, 'gloss', P(x + side * 0.1, 1.5, 3.62), P(x + side * 0.28, 1.72, 3.62), 0.03, 0.03, IRON)
    box('gloss', side > 0 ? [x + 0.2, x + 0.36] : [x - 0.36, x - 0.2], [1.6, 2], [3.56, 3.64], IRON)
    box('dial', side > 0 ? [0.66, 0.98] : [-0.98, -0.66], [0.86, 1.06], [3.74, 3.8], '#e9e2cc')
    for (const z of [-2.9, -1.75, -0.35]) { // three windows along the body
      const [x0, x1] = side > 0 ? [W, W + 0.012] : [-W - 0.012, -W]
      box('steel', [x0, x1], [2.3, 2.72], [z - 0.36, z + 0.36], GLASS)
    }
    const [x0, x1] = side > 0 ? [W, W + 0.008] : [-W - 0.008, -W]
    box('gloss', [x0, x1], [1.52, 1.66], [back, nose], CREAM)
    box('gloss', [x0, x1], [1.42, 1.46], [back, nose], CREAM)
    box('gloss', [x0, x1], [0.9, 2.05], [0.35, 1.2], shade(PAINT, 1.16)) // the groom's door
    for (const z of [2.72, -2.15]) {
      const out = side * (W - 0.02)
      pole(k, 'canvas', P(side * (W - 0.32), 0.48, z), P(out, 0.48, z), 0.48, '#1b1a1c', k.fine ? 18 : 10)
      pole(k, 'steel', P(out - side * 0.02, 0.48, z), P(out + side * 0.015, 0.48, z), 0.27, CHROME, k.fine ? 14 : 8)
      pole(k, 'gloss', P(out, 0.48, z), P(out + side * 0.03, 0.48, z), 0.09, IRON, 8)
    }
    box('canvas', side > 0 ? [W - 0.1, W - 0.05] : [-W + 0.05, -W + 0.1], [0.45, 0.74], [-1.5, 1.9], '#2a2529')
  }
  box('gloss', [-W + 0.1, W - 0.1], [0.38, 0.62], [3.7, 3.84], '#2b2a2d')
  for (let i = 0; i < 5; i++) box('gloss', [-0.56, 0.56], [0.8 + i * 0.075, 0.835 + i * 0.075], [3.74, 3.79], i % 2 ? '#4a474c' : '#232225')
  for (const side of [-1, 1]) {
    box('gloss', side > 0 ? [1, 1.08] : [-1.08, -1], [0.88, 1.04], [3.72, 3.78], '#b8702c')
    bar(k, 'canvas', P(side * 0.5, 1.4, 3.69), P(side * 0.12, 1.66, 3.545), 0.02, 0.02, IRON)
    bar(k, 'gloss', P(side * (W - 0.1), 0.9, 1.62), P(side * (W - 0.1), 2.1, 1.62), 0.015, 0.02, shade(PAINT, 0.6), [0, 0, 1])
    box('steel', side > 0 ? [W - 0.1, W - 0.06] : [-W + 0.06, -W + 0.1], [1.22, 1.27], [1.9, 2.1], CHROME)
    box('dressing', side > 0 ? [W - 0.28, W - 0.06] : [-W + 0.06, -W + 0.28], [0.4, 0.44], [1.75, 2.15], '#5a5a5e')
  }
  bar(k, 'gloss', P(-W + 0.1, 1.33, 3.71), P(W - 0.1, 1.33, 3.71), 0.02, 0.03, shade(PAINT, 0.6))
  box('canvas', [-0.9, 0.9], [0.5, 0.74], [-3.6, 3.4], '#1d1b1d')
  // the ramp, with its treads and its two little gates
  const ramp = (x: number, t_: number, lift: number): Point => P(x, 0.9 - 0.84 * t_ + lift, back - 2.1 * t_)
  k.quad('boards', ramp(-W + 0.12, 1, 0.03), ramp(W - 0.12, 1, 0.03), ramp(W - 0.12, 0, 0.03), ramp(-W + 0.12, 0, 0.03), '#6b6150')
  k.quad('gloss', ramp(W - 0.12, 1, -0.04), ramp(-W + 0.12, 1, -0.04), ramp(-W + 0.12, 0, -0.04), ramp(W - 0.12, 0, -0.04), PAINT)
  for (const side of [-1, 1]) {
    const x = side * (W - 0.12)
    if (side > 0) k.quad('gloss', ramp(x, 1, -0.04), ramp(x, 0, -0.04), ramp(x, 0, 0.03), ramp(x, 1, 0.03), PAINT)
    else k.quad('gloss', ramp(x, 0, -0.04), ramp(x, 1, -0.04), ramp(x, 1, 0.03), ramp(x, 0, 0.03), PAINT)
    bar(k, 'steel', P(x, 0.95, back), P(x + side * 0.1, 0.35, back - 1.35), 0.04, 0.04, CHROME)
    bar(k, 'steel', P(x, 2.05, back), P(x + side * 0.1, 1.5, back - 1.35), 0.04, 0.04, CHROME)
    bar(k, 'steel', P(x + side * 0.1, 0.35, back - 1.35), P(x + side * 0.1, 1.5, back - 1.35), 0.04, 0.04, CHROME, [1, 0, 0])
  }
  for (let i = 1; i < 8; i++) bar(k, 'boards', ramp(-W + 0.16, i / 8, 0.05), ramp(W - 0.16, i / 8, 0.05), 0.05, 0.04, '#8d8068')
}
