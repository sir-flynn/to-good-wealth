import type { Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { CHIMNEY, DECK, LOW_DECK, WHITE } from './measures'

/** Where each stands, and its width, depth and number of pots where they are not the usual. */
type Stack = readonly [u: number, v: number, w?: number, d?: number, pots?: number]
interface Kind { along: 'u' | 'v'; w: number; d: number; pots: number; deck: number; top: number; stacks: Stack[] }

/** Their places come from the survey and their sizes from the photographs. */
const KINDS: Kind[] = [
  { along: 'u', w: 1.25, d: 2.9, pots: 5, deck: DECK, top: 21.6, stacks: [
    [17.4, 83.3], [26.9, 83], [39.2, 82.4, 1.15, 2.4, 3], [44.7, 82.4, 1.15, 2.4, 3], [57.0, 82.8], [71.7, 82.9], [38.6, 74.4], [44.4, 75], [56.2, 74.7],
  ] },
  { along: 'v', w: 1.3, d: 2.9, pots: 5, deck: DECK, top: 21.6, stacks: [
    [13.6, 58.2], [21.4, 59.5], [13.4, 48.6], [21.5, 49], [21.5, 67.2], [12.9, 76.2, 1.2, 1.6, 2], [3.2, 11.6], [-0.6, 19.5], [3.4, 23.6], [-1.4, 30.5, 1.3, 3.6, 7], [-1.2, 36.6],
    [66.4, 42.3], [73.1, 45.2], [66.8, 61.4], [73.2, 57.2, 1.3, 3.3, 7], [66.9, 67.6], [73.4, 69.6, 1.3, 3.3, 7],
  ] },
  { along: 'u', w: 1.25, d: 1.7, pots: 2, deck: DECK, top: 21.7, stacks: [[2.4, 41.2], [7.2, 41]] },
  { along: 'u', w: 1.2, d: 1.9, pots: 3, deck: LOW_DECK, top: 18.1, stacks: [[-39.5, 11.6], [-31.4, 11.6], [-24.8, 11.6], [-17.9, 11.6], [-9.6, 11.6]] },
  { along: 'u', w: 1.2, d: 2.6, pots: 5, deck: LOW_DECK, top: 18.1, stacks: [[-28, 4.8], [-14, 4.8]] },
  { along: 'u', w: 1.25, d: 2.2, pots: 4, deck: LOW_DECK, top: 18.2, stacks: [[86.2, 38.4], [94.8, 38.4]] },
  { along: 'v', w: 1.25, d: 2.4, pots: 4, deck: LOW_DECK, top: 18.2, stacks: [[101.9, 4], [101.9, 13], [101.9, 22], [101.9, 31]] },
  { along: 'u', w: 1.5, d: 1.5, pots: 2, deck: 21, top: 24.2, stacks: [[16.3, 29.6], [63.2, 29.4], [70, 21.9]] },
]

export function chimneys(k: Kit) {
  k.group = 'chimneys'
  for (const { stacks, ...kind } of KINDS) for (const [u, v, w = kind.w, d = kind.d, pots = kind.pots] of stacks) chimney(k, u, v, { ...kind, w, d, pots })
  // the rail on the roof above the south-west corner, and two aerials
  for (let i = 0; i < 7; i++) k.box('white', [12.8, DECK, 73.8 + i * 1.9], [12.86, 20.05, 73.86 + i * 1.9], WHITE)
  for (const y of [19.25, 19.65, 20.03]) k.box('white', [12.8, y, 73.8], [12.85, y + 0.05, 85.3], WHITE, '')
  for (const [u, v] of [[21, 45], [70, 80]]) k.lathe('white', u, v, [[0.05, DECK], [0.03, 26.4], [0, 26.5]], WHITE, 5)
}

function chimney(k: Kit, u: number, v: number, { along, w, d, pots, deck, top }: Omit<Kind, 'stacks'>) {
  const [a, b] = along === 'u' ? [w / 2, d / 2] : [d / 2, w / 2]
  const outline: Spot[] = [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]]
  const long = Math.max(a, b) * 2
  k.sweep('harl', outline, [[0, deck - 2.4], [0, top - 0.62]], CHIMNEY)
  k.cap('stone', outline, top + 0.02, '#6f675a')
  k.sweep('stone', outline, [[0.02, top - 0.62], [0.16, top - 0.5], [0.16, top - 0.36], [0.06, top - 0.3], [0.06, top - 0.18], [0.2, top - 0.08], [0.2, top], [-0.2, top + 0.04]], '#7d7262')
  if (!k.fine) return
  for (let i = 0; i < pots; i++) {
    const s = -long / 2 + 0.35 + (long - 0.7) * i / (pots - 1)
    k.lathe('stone', a > b ? u + s : u, a > b ? v : v + s, [[0.16, top], [0.13, top + 0.42], [0.17, top + 0.46], [0.13, top + 0.52]], i % 3 ? '#b08a5c' : '#8a6a4e', 6)
  }
}
