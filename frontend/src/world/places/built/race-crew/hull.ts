import { LONG, TEAK } from './measures'
import type { At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

// The hull in a boat's own metres, upright. What is painted on it, from the red below the water to the teak of the rail, is in the finish
// `hull`, which knows how high each dot lies; so its lines stay sharp however few faces there are.

const { min, max, sin, PI, abs } = Math
const edge = (x: number) => 1.12 + 0.34 * smooth(0.35, 1, x / LONG) + 0.04 * (1 - x / LONG)
/** Half the breadth of her deck. */
const breadth = (x: number) => {
  const t = min(1, max(0, x / LONG))
  return 1.85 * (t < 0.46 ? 0.42 + 0.58 * sin(t / 0.46 * PI / 2) : max(0.016, 1 - ((t - 0.46) / 0.54) ** 2.2))
}
/** The lowest line of her body, without the fin: a long overhang before and behind the 13.5 metres that lie in the water. */
const keel = (x: number) => {
  if (x > 16.3) return 1.46 * (x - 16.3) / 3.2
  if (x > 11) return -1.15 * (1 - ((x - 11) / 5.3) ** 2)
  return x > 8 ? -1.15 : x > 2.8 ? -1.15 * (1 - ((8 - x) / 5.2) ** 1.6) : 0.62 * (2.8 - x) / 2.8
}
/** The stern is cut away forwards: her deck ends so far before the edge under it. */
const CUT = 0.85

/** Which of her frames ends at x up on deck, as the last of them lean. */
function frame(x: number) {
  let s = x / LONG
  for (let i = 0; i < 14; i++) s = max(0, (x - CUT * (1 - s) ** 9) / LONG)
  return s * LONG
}
/** The edge of the deck: how high it lies, and how far from her middle. */
export const sheer = (x: number) => edge(frame(x))
export const beam = (x: number) => breadth(frame(x))

/** A spot of her skin: `s` from stern to bow, `q` from the keel line up to the deck. */
function skinAt(s: number, q: number, side: number): At {
  const x = LONG * s
  const [low, high] = [min(keel(x), edge(x) - 0.02), edge(x)]
  const round = 2.2 - 0.9 * smooth(0.6, 1, s) - 0.3 * smooth(0.25, 0, s)
  return [x + CUT * q * (1 - s) ** 9, low + (high - low) * q, side * breadth(x) * max(0, 1 - (1 - q) ** round) ** (1 / round)]
}
export const WELLS = [[1.5, 3.9, 0.85], [5.4, 9, 1.05]] as const
/** The floor of the wells. */
export const FLOOR = 0.52
/** The deck, a little higher in the middle than at its edges. */
export const deckAt = (x: number, z: number) => sheer(x) - 0.05 + 0.07 * (1 - min(1, abs(z) / beam(x)) ** 2)

export function hull(s: Solid, topsides: string, fine: boolean) {
  const [along, up] = fine ? [44, 12] : [20, 6]
  const own = (x: number, y: number) => [x, y] as const
  for (const side of [1, -1]) s.skin('hull', along, up, (a, t) => skinAt(a, 1 - Math.cos(t * PI / 2), side), topsides, {
    flip: side < 0, metres: (a, t) => { const [x, y] = skinAt(a, 1 - Math.cos(t * PI / 2), side); return own(x, y) },
  })
  s.skin('hull', 8, 4, (a, t) => { const [x, y, z] = skinAt(0, t, 1); return [x, y, z * (2 * a - 1)] }, topsides, { flip: true, metres: (_, t) => own(0, skinAt(0, t, 1)[1]) })
  // the rail: a cap of teak with an inner face, so that her edge is not as thin as paper
  const ends = (a: number) => CUT + (LONG - 0.06 - CUT) * a
  for (const side of [1, -1]) {
    s.skin('wood', along, 1, (a, t) => { const x = ends(a); return [x, sheer(x) + 0.02, side * max(0.012, beam(x) + 0.015 - 0.1 * t)] }, TEAK, { flip: side > 0 })
    s.skin('wood', along, 1, (a, t) => { const x = ends(a); return [x, sheer(x) + 0.02 - 0.09 * t, side * max(0.01, beam(x) - 0.085)] }, '#8f6a45', { flip: side > 0 })
    s.skin('wood', along, 1, (a, t) => { const x = ends(a); return [x, sheer(x) - 0.03 + 0.05 * t, side * (beam(x) + 0.016)] }, TEAK, { flip: side < 0 })
  }
  s.box('wood', [CUT, sheer(CUT) - 0.1, -beam(CUT) + 0.01], [CUT + 0.1, sheer(CUT) + 0.018, beam(CUT) - 0.01], TEAK)
  // the deck, open where the wells are
  const cuts = [CUT + 0.05, ...WELLS.flatMap(([a, b]) => [a, b]), LONG - 0.3]
  cuts.slice(1).forEach((to, i) => {
    const from = cuts[i]
    const well = WELLS.find(([a]) => a === from)
    const steps = max(2, Math.round((to - from) * (fine ? 1.4 : 0.6)))
    for (const side of [1, -1]) s.skin('teak', steps, fine ? 3 : 1, (a, t) => {
      const x = from + (to - from) * a
      const inner = well ? well[2] : 0
      const z = inner + (max(inner, beam(x) - 0.08) - inner) * t
      return [x, deckAt(x, z), side * z]
    }, '#c2a078', { flip: side > 0, metres: (a, t) => [from + (to - from) * a, side * t * 1.7] })
  })
  for (const [a, b, half] of WELLS) {
    const [low, high] = [FLOOR, sheer(a) + 0.02]
    s.face('teak', [[a, low, half], [b, low, half], [b, low, -half], [a, low, -half]], '#a88a68')
    for (const side of [1, -1]) s.face('wood', side > 0 ? [[b, low, half], [a, low, half], [a, high, half], [b, high, half]] : [[a, low, -half], [b, low, -half], [b, high, -half], [a, high, -half]], '#d9d4c6')
    s.face('wood', [[a, low, half], [a, low, -half], [a, high, -half], [a, high, half]], '#d9d4c6')
    s.face('wood', [[b, low, -half], [b, low, half], [b, high, half], [b, high, -half]], '#d9d4c6')
    const top = high + 0.12
    for (const side of [1, -1]) s.box('wood', [a - 0.05, high - 0.06, side * half - 0.03], [b + 0.05, top, side * half + 0.03], TEAK, 'b')
    for (const x of [a, b]) s.box('wood', [x - 0.03, high - 0.06, -half], [x + 0.03, top, half], TEAK, 'b')
  }
}
