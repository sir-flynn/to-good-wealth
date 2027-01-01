import { shapeOf, values } from '../../kit/shape'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BUOY, off, WHITE } from './measures'
import { Solid, type At } from '../../kit/building/Solid'
import { SHEET } from './swell'

const TAU = Math.PI * 2

/** The sheet with the swell in it: rings about the ship, close together near her. */
function sheet({ to, whole }: Work) {
  const [round, step, grows] = whole ? [144, 2.2, 1.055] : [72, 4, 1.09]
  const rings = [0]
  for (let d = step; rings[rings.length - 1] + d < SHEET; d = Math.min(whole ? 34 : 70, d * grows)) rings.push(rings[rings.length - 1] + d)
  rings.push(SHEET)
  const [position, normal, near, index]: number[][] = [[], [], [], []]
  rings.forEach((r, j) => {
    for (let i = 0; i <= round; i++) {
      const a = (i + j % 2 * 0.5) / round * TAU
      position.push(Math.cos(a) * r, 0, Math.sin(a) * r)
      normal.push(0, 1, 0)
      near.push(1)
      if (j && i < round) {
        const [p, q] = [(j - 1) * (round + 1) + i, j * (round + 1) + i]
        index.push(p, p + 1, q, p + 1, q + 1, q)
      }
    }
  })
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), near: values(near, 1) }, index), { name: 'swell', frame: 'building', finish: 'water', receives: true })
}

/** An orange float that listens under the water, with a lamp on its staff. */
function buoy(s: Solid, { lamps }: Work, fine: boolean) {
  const sides = fine ? 20 : 10
  s.lathe('afloat', BUOY, [[0.5, -0.5], [0.7, -0.05], [0.7, 0.3], [0.62, 0.42], [0.3, 0.55], [0.12, 0.62], [0.12, 0.7], [0, 0.7]], '#d8641e', sides)
  s.lathe('afloat', BUOY, [[0.715, 0.1], [0.715, 0.2]], WHITE, sides)
  for (let i = 0; i < 3; i++) s.pipe('afloat', [[BUOY[0] + Math.cos(i * TAU / 3) * 0.42, 0.5, BUOY[1] + Math.sin(i * TAU / 3) * 0.42], [BUOY[0] + Math.cos(i * TAU / 3) * 0.08, 1.7, BUOY[1] + Math.sin(i * TAU / 3) * 0.08]], 0.03, '#d8641e', 5)
  s.pipe('afloat', [[BUOY[0], 0.6, BUOY[1]], [BUOY[0], 2.2, BUOY[1]]], 0.035, '#55595a', 6)
  s.box('afloat', [BUOY[0] - 0.02, 1.35, BUOY[1] - 0.24], [BUOY[0] + 0.02, 1.75, BUOY[1] + 0.24], '#e0b23c')
  s.lathe('glow', BUOY, [[0.07, 2.2], [0.09, 2.3], [0.05, 2.42], [0, 2.43]], '#ffe6bd', 8)
  lamps.push({ u: BUOY[0], v: BUOY[1], y: 2.32, round: false })
}

/** Shearwaters: brown above and white below, on long stiff wings bent a little at the wrist. */
function birds(s: Solid, count: number) {
  const random = chance(77)
  for (let i = 0; i < count; i++) {
    const [turn, r, y] = [i * 2.4 + random(), [62, 90, 118, 80, 150][i % 5] + random() * 9, 1.3 + random() * 3]
    const [c, d] = [Math.cos(turn), Math.sin(turn)]
    const lean = (random() - 0.35) * 0.7
    /** Ahead is the way the ring turns. */
    const at = (ahead: number, up: number, aside: number): At => {
      const [h, a] = [up * Math.cos(lean) + aside * Math.sin(lean), aside * Math.cos(lean) - up * Math.sin(lean)]
      return [c * (r + a) - d * -ahead, y + h, d * (r + a) + c * -ahead]
    }
    const own = { metres: (_: number, w: number) => [i * 1.7, w] as const }
    s.skin('birds', 8, 8, (k, t) => {
      const fat = 0.085 * Math.sin(Math.PI * t ** 0.75) ** 0.8 + 0.006
      const a = k * TAU
      return at(0.25 - t * 0.5, Math.cos(a) * fat, Math.sin(a) * fat * 0.95)
    }, (k) => (k > 1 && k < 7 ? '#e6e3da' : '#4b3f35'), { ...own, flip: true })
    for (const way of [1, -1]) for (const face of [1, -1]) s.skin('birds', 7, 2, (k, w) => {
      const sweep = 0.1 + 0.09 * Math.sin(k * 2.9) - 0.24 * k ** 2.2
      const chord = 0.15 * (1 - k ** 2.4) + 0.012
      return at(sweep - chord * w, 0.03 + 0.07 * Math.sin(k * 2.4) - 0.07 * k ** 2 + face * 0.008 * Math.sin(Math.PI * w), way * (0.04 + k * 0.54))
    }, face > 0 ? '#4b3f35' : '#e6e3da', { ...own, flip: way * face < 0 })
  }
}

/** Three dolphins far off, one just clear of the water, one half in, one only a fin. */
function dolphins(s: Solid) {
  const [u, v] = off(20, 82)
  const turn = 0.5
  const at = (i: number, x: number, y: number, z: number): At => {
    const arch = (i - 0.5) * 0.35 - x * 0.22 * (i - 1)
    return [u + i * 3.1 + Math.cos(turn) * x - Math.sin(turn) * z, [0.75, 0.25, -0.18][i] + y - x * x * 0.16 + arch * 0.2, v + i * 1.3 + Math.sin(turn) * x + Math.cos(turn) * z]
  }
  for (let i = 0; i < 3; i++) {
    s.skin('afloat', 22, 14, (t, a) => {
      const x = -1.15 + 2.3 * t
      const r = t > 0.9 ? 0.05 * (1 - (t - 0.9) * 5) : 0.03 + 0.2 * Math.sin(Math.PI * Math.min(1, t / 0.92) ** 0.85) ** 0.8
      return at(i, x, Math.cos(a * TAU) * r, Math.sin(a * TAU) * r * 0.85)
    }, (_, j) => (j > 3 && j < 11 ? '#a9adaf' : '#4c555c'), { flip: true })
    for (const face of [1, -1]) {
      s.skin('afloat', 5, 3, (k, w) => at(i, 0.12 - 0.34 * k ** 1.3 - 0.34 * (1 - k) * w, 0.18 + 0.27 * k, face * 0.02 * (1 - k) * Math.sin(Math.PI * w)), '#48515a', { flip: face > 0 })
      for (const way of [1, -1]) s.skin('afloat', 5, 3, (k, w) => at(i, -1.05 - 0.22 * k - 0.24 * (1 - k * 0.7) * w, face * 0.015, way * k * 0.3), '#48515a', { flip: way * face > 0 })
    }
  }
}

export function water(work: Work) {
  sheet(work)
  const { to, detail, whole } = work
  const s = new Solid(8)
  buoy(s, work, detail.mouldings)
  birds(s, whole ? 9 : 5)
  if (detail.mirror) dolphins(s)
  s.raise(to, 'afloat', { casts: false })
}
