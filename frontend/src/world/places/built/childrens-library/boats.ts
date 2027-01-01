import { Matrix4 } from 'three'
import type { Work } from '../kind'
import { EDGE, finely, SEA } from './measures'
import { type At, Solid } from './Solid'

// What is tied up along the quay: an old tug, a white boat for passengers, and a wooden ship with two bare masts. Bows towards the south as made.

/** A hull from stern to bow: how wide and how high its side is at each point of its length. */
function hull(s: Solid, long: number, wide: number, side: number, colours: { top: string; low: string; deck: string; rim: string }, { sheer = 0.5, stern = 0.72, n = 12, deck = 0.35 } = {}) {
  const half = (t: number) => wide / 2 * (stern + (1 - stern) * Math.sin(Math.min(1, t / 0.35) * Math.PI / 2)) * (t < 0.6 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2.3)))
  const head = (t: number) => side + sheer * (2.4 * Math.max(0, t - 0.5) ** 1.6 + 0.9 * Math.max(0, 0.25 - t))
  const z = (t: number) => (t - 0.5) * long
  for (const way of [-1, 1]) {
    for (const [a, b, colour] of [[-0.5, 0.35, colours.low], [0.35, 1, colours.top]] as const) s.skin('lacquer', n, 2, (t, up) => {
      const low = a < 0 ? a + (b - a) * up : a + (head(t) - a) * up
      return [way * half(t) * (0.86 + 0.14 * Math.min(1, Math.max(0, low / side))), low, z(t) + Math.max(0, t - 0.8) * low * 0.9]
    }, colour, { flip: way > 0 })
    s.skin('lacquer', n, 1, (t, up) => [way * (half(t) + 0.06 - up * 0.2), head(t) + 0.03, z(t) + Math.max(0, t - 0.8) * head(t) * 0.9], colours.rim, { flip: way < 0 })
    s.skin('lacquer', n, 1, (t, up) => [way * Math.max(0, half(t) - 0.14), head(t) - deck * (1 - up), z(t) + Math.max(0, t - 0.8) * head(t) * 0.9], colours.rim, { flip: way < 0 })
  }
  s.skin('boards', 1, n, (x, t) => [(x * 2 - 1) * Math.max(0, half(t) - 0.1), head(t) - deck, z(t) + Math.max(0, t - 0.8) * head(t) * 0.9], colours.deck, { flip: true, metres: (x, t) => [t * long, x * wide] })
  const back = half(0)
  s.face('lacquer', [[back * 0.86, -0.5, z(0)], [-back * 0.86, -0.5, z(0)], [-back, head(0), z(0)], [back, head(0), z(0)]], colours.top)
  return { head, half, z }
}
const place = (u: number, v: number, turn: number) => new Matrix4().makeTranslation(u, SEA, v).multiply(new Matrix4().makeRotationY(turn))

function windows(s: Solid, [x0, y0, z0]: At, [x1, y1, z1]: At, n: number, m: number) {
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + (z1 - z0) * (i + 0.16) / n, z0 + (z1 - z0) * (i + 0.84) / n]
    const x = side > 0 ? x1 + 0.02 : x0 - 0.02
    const face: At[] = [[x, y0, b], [x, y0, a], [x, y1, a], [x, y1, b]]
    s.face('steel', side > 0 ? face : face.reverse(), '#22333b')
  }
  for (const end of [-1, 1]) for (let i = 0; i < m; i++) {
    const [a, b] = [x0 + (x1 - x0) * (i + 0.14) / m, x0 + (x1 - x0) * (i + 0.86) / m]
    const z = end > 0 ? z1 + 0.02 : z0 - 0.02
    const face: At[] = [[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]]
    s.face('steel', end > 0 ? face : face.reverse(), '#22333b')
  }
}

function tug(s: Solid) {
  hull(s, 15, 4.6, 1.9, { top: '#1b1c1f', low: '#7d2a22', deck: '#8a6a48', rim: '#b3291f' }, { sheer: 1.3, stern: 0.66 })
  s.box('lacquer', [-1.35, 1.5, -2.6], [1.35, 3.7, 2.6], '#a52c20', '')
  s.box('lacquer', [-1.15, 3.7, 0.4], [1.15, 5.6, 2.5], '#e9e3d4', '')
  s.box('lacquer', [-1.35, 5.6, 0.1], [1.35, 5.75, 2.8], '#a52c20', '')
  windows(s, [-1.15, 4.5, 0.55], [1.15, 5.3, 2.5], 2, 3)
  for (const z of [-1.8, -0.6]) for (const side of [-1, 1]) s.pipe('gilt', [[side * 1.33, 2.8, z], [side * 1.39, 2.8, z]], 0.2, '#b88a3a', 10)
  s.lathe('lacquer', [0, -1.4], [[0.62, 3.7], [0.56, 6.4]], '#1b1c1f', 12)
  s.lathe('lacquer', [0, -1.4], [[0.6, 5.3], [0.59, 5.9]], '#e9e3d4', 12)
  s.lathe('lacquer', [0, -1.4], [[0.64, 6.3], [0.64, 6.5], [0.4, 6.5], [0.4, 5.9]], '#1b1c1f', 12)
  s.pipe('painted', [[0, 5.7, 1.6], [0, 9.2, 1.3]], [0.08, 0.04], '#c9a15c', 6)
  s.pipe('dressed', [[0, 9, 1.3], [0, 3.2, 7.6]], 0.015, '#3b3a38', 3)
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) s.ball('lacquer', [side * 2.28, 1.35, -5 + i * 1.5], [0.15, 0.36, 0.36], '#141416', 8)
  s.lathe('iron', [0, -5], [[0.5, 1.5], [0.25, 1.6], [0.25, 2.1], [0.5, 2.2], [0, 2.25]], '#3a3c3e', 10)
}

function ferry(s: Solid) {
  hull(s, 24, 5.4, 1.7, { top: '#ece9e0', low: '#24405a', deck: '#a88558', rim: '#31506c' }, { sheer: 0.7, stern: 0.9 })
  s.box('lacquer', [-2.1, 1.35, -9], [2.1, 3.7, 5.4], '#f0ede5', '')
  windows(s, [-2.1, 2.2, -8.7], [2.1, 3.2, 5.4], 11, 3)
  s.box('lacquer', [-2.3, 3.7, -9.4], [2.3, 3.82, 5.9], '#dcd8cd', '')
  s.box('lacquer', [-1.3, 3.82, 1.6], [1.3, 5.7, 4.8], '#f0ede5', '')
  windows(s, [-1.3, 4.6, 1.8], [1.3, 5.4, 4.8], 3, 3)
  s.box('lacquer', [-1.5, 5.7, 1.3], [1.5, 5.82, 5.1], '#31506c', '')
  for (let i = 0; i < 6; i++) s.box('boards', [-1.6, 3.82, -8.6 + i * 1.5], [1.6, 4.25, -8.2 + i * 1.5], '#a88558')
  for (const side of [-1, 1]) for (const y of [4.3, 4.8]) s.pipe('steel', [[side * 2.2, y, -9.2], [side * 2.2, y, 1.4]], 0.025, '#d8dcdc', 4)
  s.pipe('steel', [[0, 5.8, 2.6], [0, 8.4, 2.3]], 0.06, '#e6e6e2', 5)
}

function ship(s: Solid, whole: boolean) {
  hull(s, 27, 6.2, 2.3, { top: '#2c3f36', low: '#6c2a22', deck: '#a07c50', rim: '#c79a4a' }, { sheer: 2, stern: 0.62 })
  s.box('boards', [-1.5, 1.9, -9.5], [1.5, 3.4, -5], '#8c6238', '')
  s.box('boards', [-1.1, 1.9, -1.4], [1.1, 2.8, 2], '#8c6238', '')
  windows(s, [-1.5, 2.6, -9.2], [1.5, 3.1, -5], 4, 2)
  const spars = '#c08b4e'
  for (const [z, top] of [[-3.6, 20], [4.8, 21.5]]) {
    s.pipe('boards', [[0, 1.8, z], [0, top, z - 0.9]], [0.2, 0.08], spars, 7)
    s.pipe('boards', [[0, 3.6, z], [0, 4.1, z - 6.6]], [0.12, 0.07], spars, 6)
    s.pipe('boards', [[0, 11.5, z - 0.4], [0, 14.5, z - 5]], [0.1, 0.05], spars, 6)
    s.pipe('canvas', [[0, 3.95, z - 0.4], [0, 4.4, z - 6.2]], 0.24, '#d9cfb8', 7)
    for (const side of [-1, 1]) for (const back of whole ? [-1.2, -0.3, 0.6] : [-0.3]) s.pipe('dressed', [[side * 2.9, 2.3, z + back], [0, top * 0.78, z - 0.7]], 0.02, '#2b2a28', 3)
  }
  s.pipe('boards', [[0, 3.4, 12.4], [0, 5.4, 19]], [0.18, 0.08], spars, 6)
  for (const to of [[0, 20.6, 3.9], [0, 15, 4.2]] as At[]) s.pipe('dressed', [[0, 5.3, 18.7], to], 0.02, '#2b2a28', 3)
  s.pipe('dressed', [[0, 21, 3.9], [0, 19.5, -4.5], [0, 3.2, -13]], 0.02, '#2b2a28', 3)
}

/** A rowing boat or two, for small crews. */
function dinghy(s: Solid, colour: string) {
  hull(s, 4.2, 1.5, 0.5, { top: colour, low: '#e8e0cc', deck: '#a07c50', rim: '#8c6238' }, { sheer: 0.35, stern: 0.7, n: 8, deck: 0.3 })
  for (const z of [-1, 0.2, 1.1]) s.box('boards', [-0.6, 0.36, z], [0.6, 0.41, z + 0.25], '#b48a58', '')
}

export function boats({ to, detail }: Work) {
  const whole = finely(detail)
  const s = new Solid(finely(detail) ? 9 : 5)
  s.place = place(EDGE.east + 3.1, -4, 0)
  tug(s)
  s.place = place(EDGE.east + 3.5, 34, Math.PI)
  ferry(s)
  s.place = place(-17.5, EDGE.north - 3.9, -Math.PI / 2)
  ship(s, whole)
  s.place = place(74, -70.5, 2.3)
  dinghy(s, '#b3291f')
  s.place = place(79, -66, 2.5)
  dinghy(s, '#2f6fa8')
  s.raise(to, 'own boats', { receives: true })
}
