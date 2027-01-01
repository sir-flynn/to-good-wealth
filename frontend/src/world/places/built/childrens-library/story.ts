import { Matrix4 } from 'three'
import type { Work } from '../kind'
import { placed } from './books'
import { finely, TOWARDS, turnTo, WING } from './measures'
import { type Person, people } from './people'
import { type At, Solid } from './Solid'

// The story room at the end of the row, under a book laid open on its face: one round carpet, and everybody on it asking for the bear again.

const MIDDLE = (WING.story + WING.books - 0.5) / 2
const [HALF, DEEP, EAVES, RIDGE] = [5.1, 9, 3.5, 6.7]
const RUG: readonly [number, number] = [-0.3, -4.5]
const [OAK, WALL] = ['#b98a54', '#e6dcc6']

export function story(work: Work) {
  const { to, detail, random } = work
  const whole = finely(detail)
  const s = new Solid(finely(detail) ? 10 : 6)
  s.place = placed(WING.front, MIDDLE)
  s.sheet('oak', [[-HALF, 0.06, 0], [HALF, 0.06, 0], [HALF, 0.06, -DEEP], [-HALF, 0.06, -DEEP]], [[0, 0], [HALF * 2, 0], [HALF * 2, DEEP], [0, DEEP]], OAK)
  s.box('concrete', [-HALF - 0.25, 0, -DEEP], [HALF + 0.25, 0.05, 0.25], '#b9b5aa')
  // the back wall is one bookcase, with a seat in the middle of it
  s.sheet('warm', [[-HALF, 0, -DEEP + 0.1], [HALF, 0, -DEEP + 0.1], [HALF, EAVES, -DEEP + 0.1], [-HALF, EAVES, -DEEP + 0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], WALL)
  for (const [x0, x1] of [[-HALF + 0.2, -1.5], [1.5, HALF - 0.2]]) {
    s.sheet('shelves', [[x0, 0.06, -DEEP + 0.5], [x1, 0.06, -DEEP + 0.5], [x1, 2.58, -DEEP + 0.5], [x0, 2.58, -DEEP + 0.5]], [[x0 + 9, 0], [x1 + 9, 0], [x1 + 9, 2.52], [x0 + 9, 2.52]], '#8a6238')
    s.box('warm', [x0, 2.58, -DEEP + 0.1], [x1, 2.66, -DEEP + 0.5], '#8a6238', 'b')
  }
  // a painted wood on the wall, for the bear to come out of
  const round = whole ? 12 : 7
  const leaf = (x: number, y: number, r: number, colour: string, z: number) => s.face('warm', Array.from({ length: round }, (_, i): At => [x + Math.cos(i / round * 2 * Math.PI) * r, y + Math.sin(i / round * 2 * Math.PI) * r * 1.15, z]), colour)
  for (const [i, [x, y, r, colour]] of ([[-1.1, 1.9, 0.5, '#5f8a4c'], [1.15, 2.05, 0.55, '#5f8a4c'], [-0.5, 2.3, 0.6, '#7fa35c'], [0.55, 2.35, 0.55, '#3f6f48'], [0.05, 2.55, 0.5, '#8fb060']] as const).entries()) {
    s.box('warm', [x - 0.05, 0.1, -DEEP + 0.11], [x + 0.05, y, -DEEP + 0.13 + i * 0.01], '#7a5636', 'tb')
    leaf(x, y, r, colour, -DEEP + 0.15 + i * 0.015)
  }
  // the carpet: ochre, with a ring of blue and a pale one
  const ring = (r: number, y: number, colour: string) => {
    const n = whole ? 40 : 20
    const points = Array.from({ length: n }, (_, i): At => [RUG[0] + Math.sin(i / n * 2 * Math.PI) * r, y, RUG[1] + Math.cos(i / n * 2 * Math.PI) * r])
    s.sheet('wool', points, points.map(([x, , z]) => [x, z] as const), colour)
  }
  for (const [i, [r, colour]] of ([[4, '#b9742c'], [3.72, '#d39a3c'], [2.95, '#2f5f92'], [2.5, '#e8dcc0'], [2.3, '#d39a3c'], [0.9, '#c2552f']] as const).entries()) ring(r, 0.08 + i * 0.012, colour)
  // the gable at the back, as papered as the wall under it
  for (const way of [-1, 1]) for (let i = 0; i < 4; i++) {
    const [a, b] = [HALF * i / 4 * way, HALF * (i + 1) / 4 * way]
    const face: At[] = [[a, EAVES, -DEEP + 0.1], [b, EAVES, -DEEP + 0.1], [b, 3.1 + 3.3 * (1 - Math.abs(b) / 6.2), -DEEP + 0.1], [a, 3.1 + 3.3 * (1 - Math.abs(a) / 6.2), -DEEP + 0.1]]
    s.face('warm', way > 0 ? face : face.reverse(), '#dccfb4')
  }
  // thin steel posts, and the book over them: two covers, and between them all its leaves
  for (const x of [-HALF, HALF]) for (const z of [0, -DEEP / 2, -DEEP]) s.box('painted', [x - 0.07, 0, z - 0.07], [x + 0.07, EAVES + 0.1, z + 0.07], '#ece7da', 'tb')
  s.box('painted', [-HALF, EAVES - 0.16, -0.08], [HALF, EAVES, 0.08], '#ece7da', '')
  const [far, low, front, back] = [HALF + 1.15, EAVES - 0.28, 0.95, -DEEP - 0.5]
  const up = (x: number, lift: number) => low + lift + (RIDGE - low) * (1 - Math.abs(x) / far) ** 0.9
  const n = whole ? 7 : 3
  for (const way of [-1, 1]) for (let i = 0; i < n; i++) {
    const [x0, x1] = [far * i / n * way, far * (i + 1) / n * way]
    const quad = (points: At[], metres: (readonly [number, number])[], finish: string, colour: string) => (way > 0 ? s.sheet(finish, points, metres, colour) : s.sheet(finish, points.reverse(), metres.reverse(), colour))
    const long = front - back
    // the cover, seen from over it, from its edge and from under it, and the leaves within
    quad([[x0, up(x0, 0.2), front], [x1, up(x1, 0.2), front], [x1, up(x1, 0.2), back], [x0, up(x0, 0.2), back]], [[x0, 0], [x1, 0], [x1, long], [x0, long]], 'bound', '#a8402f')
    quad([[x0, up(x0, 0.04), front], [x1, up(x1, 0.04), front], [x1, up(x1, 0.2), front], [x0, up(x0, 0.2), front]], [[x0, 0], [x1, 0], [x1, 0.2], [x0, 0.2]], 'bound', '#8a3326')
    quad([[x1, up(x1, 0.04), back], [x0, up(x0, 0.04), back], [x0, up(x0, 0.2), back], [x1, up(x1, 0.2), back]], [[x0, 0], [x1, 0], [x1, 0.2], [x0, 0.2]], 'bound', '#8a3326')
    const inset = (x: number) => x * 0.955
    const under = (x: number) => up(x, 0.04) - 0.12 - 0.5 * Math.sqrt(Math.max(0, 1 - Math.abs(x) / far))
    const [a, b] = [inset(x0), inset(x1)]
    for (const [z, flip] of [[front - 0.3, false], [back + 0.3, true]] as const) {
      const face: At[] = [[a, under(x0), z], [b, under(x1), z], [b, up(x1, 0.04), z], [a, up(x0, 0.04), z]]
      const marks: [number, number][] = [[0, 0], [0, 1], [0.34, 1], [0.34, 0]] // few enough leaves to be told apart from the water
      if (flip) quad(face.reverse(), marks.reverse(), 'pages', '#f0e8d2')
      else quad(face, marks, 'pages', '#f0e8d2')
    }
    quad([[b, under(x1), front - 0.3], [a, under(x0), front - 0.3], [a, under(x0), back + 0.3], [b, under(x1), back + 0.3]], [[b, 0], [a, 0], [a, long], [b, long]], 'warm', '#cdb68c')
    if (i === n - 1) quad([[x1, up(x1, 0.04), front], [x1, up(x1, 0.04), back], [x1, up(x1, 0.2), back], [x1, up(x1, 0.2), front]], [[0, 0], [long, 0], [long, 0.2], [0, 0.2]], 'bound', '#8a3326')
    if (i === n - 1) quad([[x0, up(x0, 0.04), back], [x1, up(x1, 0.04), back], [x1, up(x1, 0.04), front], [x0, up(x0, 0.04), front]], [[0, 0], [1, 0], [1, long], [0, long]], 'bound', '#7a2c20')
  }
  for (const way of [-1, 1]) { // a frame of gold on either cover
    const on = (x: number, z: number): At => [x * way, up(x, 0.215), z]
    const bar = (x0: number, z0: number, x1: number, z1: number) => {
      const face = [on(x0, z1), on(x1, z1), on(x1, z0), on(x0, z0)]
      s.face('gilt', way > 0 ? face : face.reverse(), '#d9b25c')
    }
    for (const z of [back + 0.6, front - 0.75]) for (let i = 0; i < 4; i++) bar(1 + i * 1.15, z, 2.15 + i * 1.15, z + 0.14)
    for (const x of [1, 5.5]) bar(x, back + 0.6, x + 0.14, front - 0.61)
  }
  // the round back of that book along the ridge
  s.pipe('bound', [[0, up(0, 0.12), front + 0.02], [0, up(0, 0.12), back - 0.02]], 0.36, '#a8402f', whole ? 14 : 8)
  for (const z of [0.5, -1.2, -7.4, -9.2]) s.pipe('gilt', [[0, up(0, 0.12), z + 0.05], [0, up(0, 0.12), z - 0.05]], 0.39, '#d9b25c', whole ? 14 : 8)
  // a ribbon to keep the page
  s.skin('dressed', 1, 6, (a, t) => [0.5 + a * 0.22 + Math.sin(t * 3) * 0.08, up(0.6, -0.55) - t * 1.3, front - 0.24 + Math.sin(t * 5) * 0.05], '#31408a')
  s.skin('dressed', 1, 6, (a, t) => [0.5 + a * 0.22 + Math.sin(t * 3) * 0.08, up(0.6, -0.55) - t * 1.3, front - 0.25 + Math.sin(t * 5) * 0.05], '#2a3778', { flip: true })
  // paper lamps, alight all day
  for (const [x, y, z, r] of [[-2.7, 3.6, -3.2, 0.42], [2.5, 3.9, -4.6, 0.5], [-0.2, 4.6, -6.6, 0.56]]) {
    s.ball('shining', [x, y, z], [r, r * 0.9, r], '#e8b878', whole ? 20 : 8)
    s.pipe('iron', [[x, y + r * 0.8, z], [x, up(x, -0.3), z]], 0.012, '#3a332c', 3)
  }
  // who tells it: a low chair, and the bear held high on one hand
  const [cx, cz] = [0, RUG[1] - 2.75]
  s.box('warm', [cx - 0.3, 0.36, cz - 0.28], [cx + 0.3, 0.44, cz + 0.28], '#c2552f', '')
  s.box('warm', [cx - 0.3, 0.44, cz - 0.3], [cx + 0.3, 0.95, cz - 0.24], '#c2552f', '')
  for (const x of [-0.26, 0.22]) for (const z of [-0.26, 0.22]) s.box('warm', [cx + x, 0.06, cz + z], [cx + x + 0.04, 0.36, cz + z + 0.04], '#8a6238', 'tb')
  puppet(s, [cx + 0.5, 1.72, cz + 0.38])
  s.raise(to, 'own story room')

  const panes = new Solid()
  panes.place = placed(WING.front, MIDDLE)
  const pane = (a: At, b: At, high: number) => panes.sheet('curtain', [a, b, [b[0], high, b[2]], [a[0], high, a[2]]], [[0, 0], [Math.hypot(b[0] - a[0], b[2] - a[2]), 0], [Math.hypot(b[0] - a[0], b[2] - a[2]), 3.6], [0, 3.6]], '#ece7da')
  pane([-HALF, 0.06, 0], [HALF, 0.06, 0], EAVES - 0.1)
  pane([-HALF, 0.06, -DEEP], [-HALF, 0.06, 0], EAVES - 0.1)
  pane([HALF, 0.06, 0], [HALF, 0.06, -DEEP], EAVES - 0.1)
  panes.raise(to, 'own glass of the story room', { casts: false, receives: false })

  // forty of them in rings round the chair, every one leaning forward; twelve where there is no room for more
  const all: Person[] = []
  const there = (x: number, z: number, y: number, more: Omit<Person, 'at' | 'turn'>, looks: readonly [number, number]) => {
    const [u, , v] = [0, 0, 0].map((_, i) => new Matrix4().copy(placed(WING.front, MIDDLE)).multiply(new Matrix4().makeTranslation(x, y, z)).elements[12 + i])
    all.push({ at: [u, y, v], turn: turnTo(TOWARDS) + Math.atan2(looks[0] - x, looks[1] - z), ...more })
  }
  const rows = whole ? [[1.45, 7, 1.15], [2.15, 9, 1.25], [2.9, 11, 1.3], [3.7, 13, 1.05]] : [[1.5, 5, 1.1], [2.5, 6, 1.2], [3.5, 7, 1.05]]
  for (const [r, n, wide] of rows) for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 2 * wide + (random() - 0.5) * 0.1
    const [x, z] = [cx + Math.sin(a) * r * 1.12, cz + Math.cos(a) * r * 1.3 + 0.2]
    there(Math.max(-4.4, Math.min(4.4, x)), Math.min(-0.55, z), 0.13, { pose: 'carpet', tall: 1.12 + random() * 0.16 }, [cx + 0.45 + (random() - 0.5) * 0.5, cz + 0.3])
  }
  there(cx, cz - 0.02, 0.06, { pose: 'reach', tall: 1.62, colour: '#d9a441', near: true }, [cx + 0.3, 2])
  people(work, all, 'own listeners', true)
}

/** A bear for one hand: two paws, a pale nose, and a red scarf. */
function puppet(s: Solid, [x, y, z]: At) {
  const fur = '#8a5a37'
  s.ball('dressed', [x, y, z], [0.13, 0.19, 0.12], fur, 8)
  s.ball('dressed', [x, y + 0.27, z + 0.02], [0.15, 0.14, 0.14], fur, 9)
  s.ball('dressed', [x, y + 0.24, z + 0.14], [0.07, 0.055, 0.06], '#d9b98c', 7)
  s.ball('dressed', [x, y + 0.265, z + 0.2], [0.025, 0.02, 0.02], '#17120f', 5)
  s.ball('dressed', [x, y + 0.13, z + 0.01], [0.14, 0.04, 0.13], '#b3291f', 8)
  for (const side of [-1, 1]) {
    s.ball('dressed', [x + side * 0.12, y + 0.39, z], [0.05, 0.05, 0.03], fur, 6)
    s.ball('dressed', [x + side * 0.055, y + 0.3, z + 0.145], [0.016, 0.02, 0.014], '#17120f', 5)
    s.pipe('dressed', [[x + side * 0.1, y + 0.08, z + 0.03], [x + side * 0.24, y + 0.14, z + 0.12]], [0.05, 0.045], fur, 6)
  }
}
