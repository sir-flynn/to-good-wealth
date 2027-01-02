import { type Color, Vector3 } from 'three'
import { type Clay, mixed, stand, tone } from './Clay'

export type Hair = 'short' | 'bob' | 'tail' | 'round' | 'plaits' | 'scarf' | 'cap'
/** What a face does: looks about, looks down at something in its hands, or laughs. */
export type Mien = 'plain' | 'down' | 'laughs'
export interface Face { skin: string; hair: string; cut: Hair; /** What is worn on it, or ties it. */ cloth: string; mien?: Mien; /** From chin to crown, in metres. */ high: number; grown?: boolean }

const TAU = Math.PI * 2
/** Half its width, and how far it reaches forward and back, at shares of its height from the chin to the crown, all as shares of that height. */
const SKULL = [
  [0, 0, 0.12, -0.12], [0.03, 0.14, 0.31, -0.02], [0.1, 0.235, 0.37, 0.1], [0.2, 0.315, 0.395, 0.22], [0.3, 0.36, 0.405, 0.32], [0.4, 0.38, 0.405, 0.385], [0.5, 0.39, 0.4, 0.42],
  [0.6, 0.395, 0.41, 0.445], [0.7, 0.385, 0.405, 0.45], [0.8, 0.35, 0.355, 0.415], [0.9, 0.26, 0.235, 0.32], [0.96, 0.165, 0.11, 0.22], [1, 0, -0.06, 0.06],
] as const

const hill = (x: number, wide: number) => Math.exp(-((x / wide) ** 2))
const step = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }

/** A spot of a bare head: `a` goes round from the back, `y` up from the chin. `more` is hair or cloth over it. */
function skull(a: number, y: number, grown: boolean, more: number, out: Vector3) {
  const at = Math.min(0.9999, Math.max(0, y))
  const i = Math.max(0, SKULL.findIndex(([h]) => h > at) - 1)
  const [low, top] = [SKULL[i], SKULL[i + 1]]
  const t = (at - low[0]) / (top[0] - low[0])
  const [wide, front, back] = [1, 2, 3].map((n) => low[n] + (top[n] - low[n]) * t)
  const [middle, deep] = [(front - back) / 2, (front + back) / 2]
  const [s, c] = [-Math.sin(a), -Math.cos(a)]
  return out.set(Math.sign(s) * Math.abs(s) ** 0.92 * (wide * (grown && y < 0.45 ? 0.94 : 1) + more), y, middle + Math.sign(c) * Math.abs(c) ** 0.88 * (deep + more))
}

/** Nose, sockets, brow, lips, cheeks and chin: how far each stands out of the face. */
function features(x: number, y: number, grown: boolean) {
  const side = Math.abs(x)
  const nose = grown ? 1.25 : 1
  return nose * (0.085 * hill(x, 0.05) * hill(y - 0.315, 0.05) + 0.035 * hill(x, 0.04) * hill(y - 0.41, 0.07) + 0.025 * hill(side - 0.045, 0.026) * hill(y - 0.3, 0.03))
    - 0.034 * hill(side - 0.165, 0.075) * hill(y - 0.455, 0.052) + 0.016 * hill(y - 0.555, 0.05) * hill(x, 0.26)
    + 0.022 * hill(x, 0.085) * hill(y - 0.185, 0.036) - 0.014 * hill(x, 0.08) * hill(y - 0.12, 0.024) + 0.02 * hill(x, 0.09) * hill(y - 0.06, 0.045) + 0.02 * hill(side - 0.2, 0.09) * hill(y - 0.27, 0.08)
}

const LOOKS: Record<Mien, number> = { plain: 0, down: 4, laughs: 8 }

/** A head whose chin is at nought and which looks along +z. Its face is drawn by the finish of that name, from where each point lies on it. */
export function head(clay: Clay, { skin, hair, cut, cloth, mien = 'plain', high, grown = false }: Face) {
  clay.within(stand([0, 0, 0], 0, high), () => {
    /** More points to the front than to the back. */
    const round = (p: number) => TAU * (p + 0.075 * Math.sin(TAU * p))
    clay.skin('face', 30, 22, (p, q, out) => {
      const y = q + 0.02 * Math.sin(TAU * q) // closer together over nose and mouth
      skull(round(p), y, grown, 0, out)
      if (out.z > 0.15) out.z += features(out.x, y, grown)
      return out
    }, skin, (p, _, at) => [at.z > 0.1 ? at.x + LOOKS[mien] : p < 0.5 ? -20 : 20, at.y], true)
    if (cut !== 'scarf') for (const s of [-1, 1]) {
      clay.tube('skin', [[0.37 * s, 0.34, 0, 0.022, 0.04], [0.405 * s, 0.4, -0.02, 0.022, 0.05], [0.425 * s, 0.49, -0.035, 0.024, 0.06], [0.395 * s, 0.54, -0.01, 0.018, 0.04]], skin, 7, 6, [0, 0, 1])
    }
    hairOf(clay, hair, cut, cloth, round)
  })
}

/** What lies over a skull: as thick as `thick` says at a spot, and under the skin where that is less than nothing. */
function shell(clay: Clay, finish: string, colour: string | ((along: number, round: number, at: Vector3) => Color), round: (p: number) => number, from: number, thick: (a: number, y: number, x: number, z: number) => number, { across = 26, along = 16, held = 0 } = {}) {
  clay.skin(finish, across, along, (p, q, out) => {
    const y = from + (1 - from) * (q < 1 ? 1 - (1 - q) ** 1.35 : 1)
    const a = round(p)
    skull(a, Math.max(held, y), false, 0, out)
    const more = thick(a, y, out.x, out.z)
    const wide = Math.hypot(out.x, out.z) || 1
    const up = step(0.72, 1, y)
    return out.set(out.x * (1 + more * (1 - up * 0.6) / Math.max(0.2, wide)), y + more * up, out.z * (1 + more * (1 - up * 0.6) / Math.max(0.2, wide)))
  }, colour, (p, q) => (finish === 'wool' ? [p * 2.2, q * 1.2] : [p * 0.55, q * 0.3]), true)
}

function hairOf(clay: Clay, hair: string, cut: Hair, cloth: string, round: (p: number) => number) {
  /** How far towards the front, -1 to 1. */
  const front = (a: number) => -Math.cos(a)
  /** Where hair begins: high over the brow, down before the ear, and low in the neck. */
  const line = (a: number, neck: number) => { const f = front(a); return f > 0.2 ? 0.55 + 0.23 * step(0.2, 0.75, f) : f > -0.1 ? 0.55 : neck + (0.55 - neck) * step(-0.75, -0.1, f) }
  if (cut === 'scarf') {
    shell(clay, 'cloth', hair, round, -0.16, (a, y) => {
      const f = front(a)
      const open = step(0.42, 0.62, f) * step(-0.03, 0.05, y) * (1 - step(0.74, 0.8, y)) // the face
      return 0.06 + 0.012 * Math.sin(y * 34 + a * 3) - open * 0.16
    }, { held: 0.36 })
    clay.tube('cloth', [[0, 0.06, 0.02, 0.4, 0.37], [0, -0.16, 0, 0.5, 0.42], [0, -0.3, 0.02, 0.62, 0.5]], hair, 16, 7, [0, 0, 1], (t, p) => 1 + 0.035 * Math.sin(p * 50 + t * 9) * t)
    return
  }
  const shade = mixed(hair, '#000000', 0.35)
  /** Darker where it is parted, and at its roots. */
  const parted = (_: number, __: number, at: Vector3) => shade.clone().lerp(tone(hair), Math.min(1, 1 - 0.75 * hill(at.x - 0.1, 0.03) * step(0.9, 1, at.y) * step(-0.2, 0, at.z)))
  const waves = (a: number, y: number) => 0.01 * Math.sin(a * 17 + y * 5) + 0.007 * Math.sin(a * 41 - y * 9)
  if (cut === 'round') {
    shell(clay, 'wool', hair, round, 0.1, (a, y) => {
      const on = step(0, 0.06, y - line(a, 0.16))
      return -0.06 + on * (0.2 + 0.025 * Math.sin(a * 9 + y * 13) * Math.sin(a * 5 - y * 21))
    })
    return
  }
  if (cut === 'cap') { // a woollen hat with a turned-up edge, and hair under it
    shell(clay, 'hair', hair, round, 0.1, (a, y) => -0.05 + step(0, 0.05, y - line(a, 0.14) + 0.03) * 0.085 + waves(a, y))
    shell(clay, 'knit', cloth, round, 0.5, (a, y) => (y < 0.56 - 0.1 * front(a) + 0.1 ? -0.06 : y < 0.77 ? 0.105 : 0.085) + 0.006 * Math.sin(a * 24), { along: 12 })
    clay.ball('wool', [0, 1.14, -0.05], [0.13, 0.12, 0.13], mixed(cloth, '#efe6d6', 0.6).getStyle(), 9)
    return
  }
  const long = cut === 'bob'
  shell(clay, 'hair', parted, round, long ? -0.06 : 0.08, (a, y, x, z) => {
    const f = front(a)
    const on = long ? (f > 0.38 ? step(0, 0.05, y - 0.55 - 0.2 * step(0.38, 0.7, f) + 0.1 * hill(x - 0.25, 0.1)) : 1) : step(0, 0.045, y - line(a, cut === 'short' ? 0.2 : 0.14) + 0.05 * hill(x + 0.12, 0.13) * (f > 0 ? 1 : 0))
    const thick = (long ? 0.085 - 0.05 * step(0.1, -0.06, y) : cut === 'short' ? 0.062 : 0.045) + 0.035 * step(0.75, 0.95, y)
    return -0.05 + on * (thick + 0.05) + waves(a, y) * on - 0.03 * hill(x - 0.1, 0.035) * step(0.85, 0.95, y) * step(-0.1, 0.05, z)
  }, { held: long ? 0.4 : 0 })
  if (cut === 'short') for (const [x, y, z, lean] of [[-0.12, 0.94, 0.27, -0.1], [-0.22, 0.9, 0.2, -0.16], [-0.02, 0.96, 0.26, -0.04]]) clay.tube('hair', [[x + 0.05, y + 0.04, z - 0.12, 0.06, 0.04], [x, y, z, 0.075, 0.035], [x + lean, y - 0.12, z + 0.1, 0.01, 0.008]], hair, 6, 4)
  if (cut === 'tail') {
    clay.tube('cloth', [[0, 0.72, -0.44, 0.06], [0, 0.72, -0.5, 0.06]], cloth, 8, 1)
    clay.tube('hair', [[0, 0.72, -0.44, 0.05], [0, 0.74, -0.58, 0.1], [0.02, 0.5, -0.68, 0.12, 0.1], [0.03, 0.2, -0.62, 0.09, 0.07], [0.02, 0, -0.52, 0.015]], hair, 9, 12, [0, 1, 0], (t, p) => 1 + 0.07 * Math.sin(p * 38 + t * 4))
  }
  if (cut === 'plaits') for (const s of [-1, 1]) {
    clay.tube('hair', [[0.34 * s, 0.34, -0.14, 0.06], [0.42 * s, 0.16, -0.08, 0.07], [0.42 * s, -0.1, 0.04, 0.062], [0.38 * s, -0.36, 0.14, 0.045]], hair, 7, 15, [0, 0, 1], (t) => 0.82 + 0.28 * Math.abs(Math.sin(t * 16)))
    clay.ball('cloth', [0.378 * s, -0.38, 0.145], [0.055, 0.03, 0.055], cloth, 6)
    clay.tube('hair', [[0.378 * s, -0.39, 0.145, 0.03], [0.37 * s, -0.46, 0.16, 0.045], [0.37 * s, -0.54, 0.17, 0.008]], hair, 6, 4, [0, 0, 1])
  }
}
