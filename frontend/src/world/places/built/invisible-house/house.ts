import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { BACK, BASE, CEILING, COLUMNS, DECK, DOOR, FLOOR, FRONT, HEAD, LEFT, OPEN, PANE, POTS, RIGHT, SLAB, SLIT, STEPS, TOP } from './measures'

export const [BRONZE, CONCRETE] = ['#15110f', '#c9c0b2']
const [WALL, WARM, WOOD, GREY] = ['#d6a674', '#c99763', '#7d5636', '#8f877c']

/** Where the long pool begins, behind the sofa: from there to the far wall the floor is water. */
const POOL = -0.3
/** How sharp a mirror a level can pay for. */
export const glassFor = ({ detail: { mirror, garden } }: Pick<Work, 'detail'>) => (mirror ? 'Full' : garden === 'whole' ? 'Half' : 'Small')

/** A run of glass on a long side, in panes of three metres counted from the left. */
function pane(k: Kit, finish: string, [a, b]: Spot, v: number) {
  const [from, to] = v > 0 ? [a, b] : [b, a]
  const at = (u: number, y: number): Point => [u, y, v]
  const on = (u: number, up: number): Spot => [(u - LEFT) / PANE, up]
  k.quad(finish, at(from, FLOOR), at(to, FLOOR), at(to, HEAD), at(from, HEAD), '#ffffff', [on(from, 0), on(to, 0), on(to, 1), on(from, 1)])
}

/** Two round-backed rows of books and boxes on tall narrow shelves. */
function shelves({ k, random }: Work, u: number, v: number) {
  const [wide, deep, high] = [1.1, 0.36, 3.1]
  k.box('inside', [u, FLOOR, v], [u + wide, FLOOR + high, v + 0.04], '#4a3524')
  for (const s of [u, u + wide - 0.04]) k.box('inside', [s, FLOOR, v], [s + 0.04, FLOOR + high, v + deep], WOOD, '')
  for (let i = 0; i <= 7; i++) {
    const y = FLOOR + i * (high - 0.04) / 7
    k.box('inside', [u, y, v], [u + wide, y + 0.04, v + deep], WOOD, '')
    if (i === 7) break
    for (let s = u + 0.08; s < u + wide - 0.16;) {
      const thick = 0.035 + random() * 0.05
      if (random() < 0.86) k.box('inside', [s, y + 0.04, v + 0.06], [s + thick, y + 0.2 + random() * 0.14, v + deep - 0.05], ['#8c3f2e', '#2e4a57', '#d8c7a4', '#5d6b45', '#b5793a', '#3a2f3c', '#a89a86'][Math.floor(random() * 7)])
      s += thick + 0.006
    }
  }
}

/** A hearth that hangs from the ceiling: an iron bowl and hood with a fire between them, open on all sides. */
function hearth({ k }: Work) {
  const [u, v, y] = [0.35, 0.25, FLOOR]
  k.lathe('inside', u, v, [[0.1, y + 0.3], [0.42, y + 0.42], [0.52, y + 0.62], [0.48, y + 0.62], [0.3, y + 0.52], [0, y + 0.5]], '#2a2421', 24)
  k.lathe('inside', u, v, [[0.5, y + 1.14], [0.52, y + 1.18], [0.4, y + 1.42], [0.13, y + 1.75], [0.1, y + 1.8], [0.1, CEILING]], '#2a2421', 24)
  for (let i = 0; i < 3; i++) k.lathe('inside', u + 0.49 * Math.sin(i * 2.09 + 2.6), v + 0.49 * Math.cos(i * 2.09 + 2.6), [[0.014, y + 0.6], [0.014, y + 1.18]], '#2a2421', 5)
  // flames in two rings, the outer ones red and low
  for (let i = 0; i < 9; i++) {
    const [turn, out] = [i * 2.4, i < 3 ? 0.05 : 0.17]
    const [p, q, high] = [u + Math.sin(turn) * out, v + Math.cos(turn) * out, (i < 3 ? 0.42 : 0.22) * (0.8 + (i * 0.37) % 0.4)]
    k.lathe('lit', p, q, [[0.03, y + 0.52], [0.055, y + 0.52 + high * 0.22], [0.03, y + 0.52 + high * 0.6], [0, y + 0.52 + high]], i < 3 ? '#f09a34' : '#c8481a', 6)
  }
}

/** The long room behind the opening: a low dark sofa, a tall bookcase, somebody's chair, a lamp, and a narrow pool in the shade at the back. */
function room(work: Work) {
  const { k } = work
  k.group = 'own room'
  const [a, b, front, back] = [-14, 3.2, FRONT - 0.14, BACK + 0.14]
  const face = (p: Point, q: Point, r: Point, s: Point, colour: string) => k.quad('inside', p, q, r, s, colour)
  const upright = (u0: number, v0: number, u1: number, v1: number, colour: string, y0 = FLOOR, y1 = CEILING) => face([u0, y0, v0], [u1, y0, v1], [u1, y1, v1], [u0, y1, v0], colour)
  face([a, FLOOR + 0.01, front], [b, FLOOR + 0.01, front], [b, FLOOR + 0.01, POOL], [a, FLOOR + 0.01, POOL], GREY)
  face([a, CEILING, back], [b, CEILING, back], [b, CEILING, front], [a, CEILING, front], '#dcc6a4')
  upright(a, back, SLIT[0], back, WALL)
  upright(SLIT[1], back, b, back, WALL)
  upright(a, front, a, back, WARM)
  upright(b, back, b, front, WARM)
  for (const [from, to] of [[a, OPEN[0]], [OPEN[1], b]]) upright(to, front, from, front, WALL)
  upright(OPEN[1], front, OPEN[0], front, WALL, 4.6, CEILING)
  // the pool: its near rim, its far rim, and the water, a finger over the slab
  k.box('inside', [a, FLOOR - 0.3, POOL - 0.12], [b, FLOOR + 0.03, POOL], '#b9ab95')
  k.quad('inside', [a, FLOOR + 0.004, POOL - 0.12], [b, FLOOR + 0.004, POOL - 0.12], [b, FLOOR + 0.004, back], [a, FLOOR + 0.004, back], '#3aa39f')
  // the frame of the slit, through which rock and sky are seen
  for (const u of SLIT) k.box('iron', [u - 0.05, FLOOR, BACK - 0.02], [u + 0.05, HEAD, BACK + 0.2], BRONZE)
  k.box('iron', [SLIT[0], CEILING - 0.1, BACK - 0.02], [SLIT[1], HEAD, BACK + 0.2], BRONZE, '')
  k.box('iron', [SLIT[0], FLOOR - 0.1, BACK - 0.02], [SLIT[1], FLOOR + 0.06, BACK + 0.2], BRONZE)
  // the sofa: a plinth, three seats, a low back, an arm at either end, cushions
  const [s0, s1] = [-8.1, -5]
  k.box('inside', [s0, FLOOR + 0.06, 0.1], [s1, FLOOR + 0.26, 1.1], '#3a302c')
  for (let i = 0; i < 3; i++) k.box('inside', [s0 + 0.16 + i * 0.93, FLOOR + 0.26, 0.32], [s0 + 1.08 + i * 0.93, FLOOR + 0.46, 1.12], '#4b3f3a')
  k.box('inside', [s0, FLOOR + 0.26, 0.06], [s1, FLOOR + 0.8, 0.32], '#443833')
  for (const s of [s0, s1 - 0.16]) k.box('inside', [s, FLOOR + 0.26, 0.1], [s + 0.16, FLOOR + 0.6, 1.1], '#443833')
  for (const [u, colour] of [[-7.7, '#b9623c'], [-7.3, '#d9c39a'], [-5.7, '#5c7377']] as const) k.box('inside', [u, FLOOR + 0.46, 0.34], [u + 0.42, FLOOR + 0.86, 0.5], colour)
  // a rug, a low table with a bowl and books
  k.box('inside', [-8.4, FLOOR, 0.6], [-4.4, FLOOR + 0.025, 2.75], '#a8553a')
  k.box('inside', [-8.15, FLOOR + 0.025, 0.85], [-4.65, FLOOR + 0.03, 2.5], '#c98d5d')
  k.box('inside', [-7.3, FLOOR + 0.3, 1.6], [-5.6, FLOOR + 0.36, 2.3], WOOD, '')
  for (const [u, v] of [[-7.2, 1.7], [-5.75, 1.7], [-7.2, 2.15], [-5.75, 2.15]]) k.box('inside', [u, FLOOR, v], [u + 0.05, FLOOR + 0.3, v + 0.05], '#2d2724')
  k.box('inside', [-6.2, FLOOR + 0.36, 1.75], [-5.9, FLOOR + 0.42, 1.98], '#2e4a57')
  k.lathe('inside', -6.8, 1.95, [[0.06, FLOOR + 0.36], [0.17, FLOOR + 0.5], [0.15, FLOOR + 0.5], [0, FLOOR + 0.4]], '#d9c9a8', 10)
  k.box('inside', [-7.15, FLOOR + 0.36, 2.02], [-6.84, FLOOR + 0.39, 2.24], '#8c3f2e')
  k.box('inside', [-7.12, FLOOR + 0.39, 2.04], [-6.88, FLOOR + 0.43, 2.22], '#d8c7a4')
  k.box('inside', [-7.1, FLOOR + 0.43, 2.05], [-6.86, FLOOR + 0.455, 2.24], '#2e4a57')
  for (const [u, rise] of [[-6.44, 0.03], [-6.22, -0.03]]) k.quad('inside', [u, FLOOR + 0.39 + Math.max(0, -rise), 2.24], [u + 0.22, FLOOR + 0.39 + Math.max(0, rise), 2.24], [u + 0.22, FLOOR + 0.39 + Math.max(0, rise), 1.94], [u, FLOOR + 0.39 + Math.max(0, -rise), 1.94], '#efe6d2')
  // a round rug under the chair, and a small table with a cup on it
  for (const [r, up, colour] of [[1.35, 0.018, '#5f3a33'], [1.2, 0.022, '#c9a06c'], [0.95, 0.026, '#7d4a3a']] as const) k.lathe('inside', -1.7, 1.25, [[r, FLOOR + up], [0, FLOOR + up + 0.002]], colour, 28)
  k.lathe('inside', -2.85, 1.2, [[0.03, FLOOR], [0.03, FLOOR + 0.5], [0.25, FLOOR + 0.5], [0.25, FLOOR + 0.53], [0, FLOOR + 0.53]], WOOD, 14)
  k.lathe('inside', -2.85, 1.2, [[0.035, FLOOR + 0.53], [0.045, FLOOR + 0.62], [0.035, FLOOR + 0.62], [0, FLOOR + 0.55]], '#e9ddc6', 10)
  hearth(work)
  // upright laths along the far wall, and between them the shade that makes them seen
  if (work.detail.mouldings) for (let u = SLIT[1] + 1.35; u < b - 0.1; u += 0.17) k.box('inside', [u, FLOOR + 0.03, back], [u + 0.085, CEILING, back + 0.05], '#a5713f')
  // the far rim of the pool is lit from under its lip, so that the water is seen from out of doors
  k.quad('lit', [a, FLOOR - 0.05, back + 0.03], [b, FLOOR - 0.05, back + 0.03], [b, FLOOR + 0.07, back + 0.03], [a, FLOOR + 0.07, back + 0.03], '#9adfd6')
  shelves(work, -3.3, POOL + 0.1)
  // two large pictures of nothing but colour on the far wall
  for (const [u0, u1, colour, band] of [[-12.6, -10.8, '#b5563a', '#e0b070'], [-9.6, -7.4, '#31505a', '#d98a54']] as const) {
    k.box('inside', [u0, 1.75, back + 0.01], [u1, 3.7, back + 0.06], colour)
    k.box('inside', [u0 + 0.14, 2.1, back + 0.05], [u1 - 0.14, 2.75, back + 0.075], band)
  }
  // the lamp beside the chair
  k.lathe('inside', -1.05, 0.5, [[0.17, FLOOR], [0.17, FLOOR + 0.03], [0.018, FLOOR + 0.05], [0.018, FLOOR + 1.5]], BRONZE, 8)
  k.lathe('lit', -1.05, 0.5, [[0.24, FLOOR + 1.5], [0.16, FLOOR + 1.86]], '#ffc98c', 14)
  // a hanging globe over the sofa, as the light is not to come from one side only
  k.lathe('inside', -5.2, -0.4, [[0.012, 2.9], [0.012, CEILING]], BRONZE, 5)
  k.lathe('lit', -5.2, -0.4, Array.from({ length: 11 }, (_, i) => [0.25 * Math.sin(i * Math.PI / 10), 2.7 - 0.23 * Math.cos(i * Math.PI / 10)] as const), '#ffc98c', 20)
}

/** The bedroom at the left end, which opens on the deck, and the hall behind the front door. */
function ends({ k }: Work) {
  k.group = 'own room'
  const face = (p: Point, q: Point, r: Point, s: Point, colour: string) => k.quad('inside', p, q, r, s, colour)
  for (const [u0, u1] of [[LEFT, -14.1], [3.3, 7]] as const) {
    const [front, back] = [FRONT - 0.14, BACK + 0.14]
    face([u0, FLOOR + 0.01, front], [u1, FLOOR + 0.01, front], [u1, FLOOR + 0.01, back], [u0, FLOOR + 0.01, back], '#a88d6c')
    face([u0, CEILING, back], [u1, CEILING, back], [u1, CEILING, front], [u0, CEILING, front], '#dcc6a4')
    face([u1, FLOOR, front], [u0, FLOOR, front], [u0, CEILING, front], [u1, CEILING, front], WALL)
    face([u1, FLOOR, back], [u1, FLOOR, front], [u1, CEILING, front], [u1, CEILING, back], WARM)
    if (u0 > 0) face([u0, FLOOR, front], [u0, FLOOR, back], [u0, CEILING, back], [u0, CEILING, front], WARM)
    for (const [a, b] of u0 > 0 ? [[u0, DOOR[0]], [DOOR[1], u1]] : [[u0, u1]]) face([a, FLOOR, back], [b, FLOOR, back], [b, CEILING, back], [a, CEILING, back], WALL)
  }
  k.box('inside', [-18.2, FLOOR, -1.2], [-15.9, FLOOR + 0.32, 1.2], WOOD)
  k.box('inside', [-18.1, FLOOR + 0.32, -1.1], [-15.9, FLOOR + 0.62, 1.1], '#e0d4bf')
  k.box('inside', [-18.15, FLOOR + 0.5, -1.16], [-16.7, FLOOR + 0.66, 1.16], '#a8553a')
  k.box('inside', [-15.9, FLOOR, -1.4], [-15.75, FLOOR + 1.3, 1.4], WOOD)
  for (const v of [-0.85, 0.1]) k.box('inside', [-16.45, FLOOR + 0.62, v], [-16, FLOOR + 0.8, v + 0.72], '#efe6d6')
  k.lathe('lit', -15.9, 1.85, [[0.1, FLOOR + 0.7], [0.15, FLOOR + 0.84], [0.1, FLOOR + 0.98], [0, FLOOR + 1]], '#ffc98c', 10)
  k.box('inside', [-16.1, FLOOR, 1.6], [-15.7, FLOOR + 0.66, 2.1], WOOD)
}

/** The bar itself: glass on every side, a dark line above, a pale one below, and the lamps that nobody sees under its lip. */
function bar(work: Work) {
  const { k } = work
  const glass = glassFor(work)
  k.group = 'own front glass'
  for (const run of [[LEFT, OPEN[0]], [OPEN[1], RIGHT]] as Spot[]) pane(k, `mirrorFront${glass}`, run, FRONT)
  k.group = 'own back glass'
  for (const run of [[LEFT, SLIT[0]], [SLIT[1], DOOR[0]], [DOOR[1], RIGHT]] as Spot[]) pane(k, `mirrorBack${glass}`, run, BACK)
  k.group = 'own end glass'
  const on = (v: number): Spot => [(FRONT - v) / PANE, 0]
  k.quad(`mirrorEnd${glass}`, [RIGHT, FLOOR, FRONT], [RIGHT, FLOOR, BACK], [RIGHT, HEAD, BACK], [RIGHT, HEAD, FRONT], '#ffffff', [on(FRONT), on(BACK), [on(BACK)[0], 1], [0, 1]])

  k.group = 'own frame'
  const lip = 0.05
  k.box('lead', [LEFT - lip, HEAD, BACK - lip], [RIGHT + lip, TOP, FRONT + lip], BRONZE, '')
  k.cap('lead', [[LEFT + 0.12, BACK + 0.12], [RIGHT - 0.12, BACK + 0.12], [RIGHT - 0.12, FRONT - 0.12], [LEFT + 0.12, FRONT - 0.12]], TOP + 0.012, '#bba993')
  k.box('concrete', [LEFT - lip, SLAB, BACK - lip], [RIGHT + lip, FLOOR, FRONT + lip], CONCRETE, '')
  for (const v of [FRONT - 0.2, BACK + 0.12]) k.quad('lit', [LEFT + 0.5, SLAB - 0.012, v], [RIGHT - 0.5, SLAB - 0.012, v], [RIGHT - 0.5, SLAB - 0.012, v + 0.08], [LEFT + 0.5, SLAB - 0.012, v + 0.08], '#ffb877')
  // the opening: five thin posts, a track for the panes above and below, and the edges of the panes that have slid behind the others
  for (let i = 0; i < 5; i++) {
    const u = OPEN[0] + (OPEN[1] - OPEN[0]) * i / 4
    k.box('iron', [u - 0.035, FLOOR, FRONT - 0.13], [u + 0.035, HEAD, FRONT + 0.01], BRONZE)
  }
  k.box('lead', [OPEN[0], 4.6, FRONT - 0.13], [OPEN[1], HEAD, FRONT + 0.005], BRONZE, '')
  k.box('iron', [OPEN[0], FLOOR, FRONT - 0.13], [OPEN[1], FLOOR + 0.03, FRONT + 0.01], BRONZE)
  // the left end, slid open
  for (const v of [BACK + 0.07, -1.05, 1.05, FRONT - 0.07]) k.box('iron', [LEFT - 0.03, FLOOR, v - 0.035], [LEFT + 0.07, HEAD, v + 0.035], BRONZE)
  k.box('lead', [LEFT - 0.03, 4.6, BACK], [LEFT + 0.07, HEAD, FRONT], BRONZE, '')
  // the front door stands half open: a dark leaf edge, and warm light beside it
  k.box('steel', [DOOR[0] - 0.02, FLOOR, BACK - 0.95], [DOOR[0] + 0.035, HEAD - 0.5, BACK], '#aeb1b0', '')
  k.box('iron', [DOOR[0], HEAD - 0.5, BACK - 0.01], [DOOR[1], HEAD, BACK + 0.1], BRONZE, '')
  k.box('iron', [DOOR[1] - 0.04, FLOOR, BACK - 0.01], [DOOR[1] + 0.04, HEAD, BACK + 0.1], BRONZE)
  // where a pane has slid away, the backs of those that stay have an edge
  for (const u of OPEN) k.box('iron', [u - 0.02, FLOOR, FRONT - 0.13], [u + 0.02, HEAD, FRONT + 0.004], BRONZE)
}

/** What carries it: a solid foot at the left, set back so that the bar floats over it, and round columns where the ground falls away. */
function under({ k, at, detail }: Work) {
  k.group = 'own foot'
  const low = (u0: number, v0: number, u1: number, v1: number) => Math.min(at(u0, v0), at(u1, v0), at(u0, v1), at(u1, v1)) - 0.6
  const [b0, b1] = BASE
  k.box('concrete', [b0, low(b0, -2.15, b1, 2.15), -2.15], [b1, SLAB, 2.15], '#8d8478')
  for (const u of COLUMNS) for (const v of [-2.1, 2.1]) k.lathe('concrete', u, v, [[0.225, at(u, v) - 0.5], [0.225, SLAB]], '#c3b9aa', detail.mouldings ? 20 : 10)
  for (const { from, to, out, top } of STEPS) k.box('concrete', [from, low(from, FRONT, to, FRONT + out), FRONT - 1], [to, top, FRONT + out], '#bdb3a4')
  // tall pots of rough clay on the steps, for what grows in them see land.ts
  for (const { u, v, y, r } of POTS) k.lathe('stucco', u, v, [[r * 0.62, y], [r * 0.95, y + r * 0.9], [r, y + r * 1.7], [r * 0.86, y + r * 1.72], [r * 0.84, y + r * 1.5], [0, y + r * 1.5]], '#77523f', 24)
  // the step at the back door
  k.box('concrete', [3.2, low(3.2, BACK - 1.8, 6, BACK), BACK - 1.8], [6, Math.max(0.35, at(4.5, BACK - 1) + 0.15), BACK + 1], '#bdb3a4')
}

/** Weathered boards before the bedroom, and two low chairs that look down the valley. */
function deck({ k, at }: Work) {
  k.group = 'own deck'
  const { from, to } = DECK
  const y = FLOOR - 0.08
  k.box('boards', [from, y - 0.16, BACK], [to - 0.06, y, FRONT], '#9a8a78', '')
  for (const u of [from + 0.3, to - 0.5]) for (const v of [BACK + 0.3, FRONT - 0.3]) k.box('iron', [u - 0.05, at(u, v) - 0.4, v - 0.05], [u + 0.05, y - 0.1, v + 0.05], BRONZE)
  for (const v of [-1, 1.2]) {
    const u = from + 1.5
    for (const s of [v - 0.32, v + 0.32]) {
      k.box('iron', [u - 0.38, y, s - 0.02], [u - 0.34, y + 0.4, s + 0.02], BRONZE)
      k.box('iron', [u + 0.28, y, s - 0.02], [u + 0.32, y + 0.34, s + 0.02], BRONZE)
      k.box('iron', [u - 0.4, y + 0.52, s - 0.03], [u + 0.36, y + 0.56, s + 0.03], WOOD, '')
    }
    for (const way of [0, 1]) { // the seat and the back, each seen from both sides
      const seat: Point[] = [[u - 0.4, y + 0.4, v - 0.3], [u - 0.4, y + 0.4, v + 0.3], [u + 0.3, y + 0.3, v + 0.3], [u + 0.3, y + 0.3, v - 0.3]]
      const back: Point[] = [[u + 0.28, y + 0.3, v - 0.3], [u + 0.28, y + 0.3, v + 0.3], [u + 0.62, y + 0.95, v + 0.3], [u + 0.62, y + 0.95, v - 0.3]]
      for (const [p, q, r, s] of [seat, back]) if (way) k.quad('canvas', p, q, r, s, '#c8b48f')
    }
  }
}

export function house(work: Work) {
  bar(work)
  under(work)
  room(work)
  ends(work)
  deck(work)
}
