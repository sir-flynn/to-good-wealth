import type { Point } from '../../kit/building/Faces'
import { shapeFrom } from '../../kit/building/classical'
import type { Work } from '../kind'
import { INK, SWING } from './measures'
import { board, here, limb, placed } from './parts'
import { person, SWINGER } from './people'

const { at: [U, V], turn: TURN, half: HALF, high: HIGH } = SWING
/** From the beam to a seat. */
const LONG = HIGH - 0.62
const SEATS = [-2.1, 0, 2.1]

/** A seat on two chains, hanging from nought. */
function seat(k: Parameters<Parameters<typeof shapeFrom>[0]>[0]) {
  for (const x of [-0.29, 0.29]) {
    limb(k, 'iron', [x, 0.1, 0], [x, -0.06, 0], 0.03, 0.03, INK.iron, 5)
    limb(k, 'iron', [x, 0, 0], [x, -LONG, 0], 0.013, 0.013, '#50565a', 4)
  }
  board(k, 'rubber', here, [-0.33, -LONG - 0.05, -0.11], [0.33, -LONG, 0.11], '#8e3a2f')
}

/** A frame of round timber with three swings, the middle one high in the air with a boy on it, on a round of sand. */
export function swings(work: Work) {
  const { k, at, to, whole } = work
  const y = at(U, V)
  const put = placed([U, V], y, TURN)
  k.group = 'own swings'
  const sides = whole ? 10 : 6
  const pole = (a: Point, b: Point, r: number, r1 = r) => limb(k, 'timber', put(...a), put(...b), r, r1, INK.oak, sides, true)
  pole([-HALF - 0.25, HIGH, 0], [HALF + 0.25, HIGH, 0], 0.095)
  for (const x of [-HALF, HALF]) {
    for (const z of [-1, 1]) {
      pole([x, -0.3, z * 1.55], [x, HIGH + 0.06, -z * 0.03], 0.1, 0.085)
      limb(k, 'iron', put(x, -0.1, z * 1.49), put(x, 0.24, z * 1.37), 0.118, 0.114, INK.iron, sides)
    }
    pole([x, 1.6, -0.95], [x, 1.6, 0.95], 0.062)
    pole([x, 2.9, 0], [x - Math.sign(x) * 1.15, HIGH, 0], 0.05)
  }
  for (const x of SEATS) for (const d of [-0.29, 0.29]) limb(k, 'iron', put(x + d - 0.05, HIGH, 0), put(x + d + 0.05, HIGH, 0), 0.112, 0.112, INK.iron, sides)
  // the two that hang still are nearly so
  for (const [x, lean] of [[SEATS[0], 0.05], [SEATS[2], -0.09]]) {
    const swung = placed([U, V], y, TURN)
    for (const d of [-0.29, 0.29]) limb(k, 'iron', swung(x + d, HIGH - 0.06, 0), swung(x + d, HIGH - LONG * Math.cos(lean), LONG * Math.sin(lean)), 0.013, 0.013, '#50565a', 4)
    const z = LONG * Math.sin(lean)
    board(k, 'rubber', swung, [x - 0.33, HIGH - LONG - 0.05, z - 0.11], [x + 0.33, HIGH - LONG, z + 0.11], '#8e3a2f')
  }
  // the middle one moves: its finishes turn it about the beam, and hold it at its highest while nothing moves
  const about = { frame: 'building', casts: false, receives: true } as const
  const middle = [{ at: [U, y + HIGH - 0.06, V] as const, turn: TURN }]
  for (const { finish, shape } of shapeFrom((s) => {
    seat(s)
    person(s, (x, up, z) => [x, up - LONG - 0.02, z + 0.03], 'swing', 1.28, SWINGER, whole)
  })) to.crowd(to.shape(`swinging ${finish}`, () => shape), middle, { ...about, name: `own swinging ${finish}`, finish: 'swinging' })
  if (!whole) return
  // a low edge of timber round the sand
  k.group = 'own swings'
  const n = 28
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n * 6.2832, (i + 0.94) / n * 6.2832]
    const on = (t: number): Point => [U + Math.sin(t) * SWING.sand, y + 0.05, V + Math.cos(t) * SWING.sand]
    limb(k, 'timber', on(a), on(b), 0.085, 0.085, '#7b6247', 6, true)
  }
}
