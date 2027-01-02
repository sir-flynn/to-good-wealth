import type { Point } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { rect } from '../curves'
import { bird, goat, type Goat, sheep } from './beasts'
import { Clay, stand } from './Clay'
import { beam, railed } from './make'
import { FRAME, GALVANISED, PADDOCK, RAIL, SLEEPER } from './measures'
import { person, pupil } from './people'

const RAD = Math.PI / 180
const [BLACK, WHITE, GOLD, PALE] = ['#2a2321', '#e4dccd', '#9a7a5a', '#b7a083']
const BAGOT: Goat = { front: BLACK, back: WHITE }
const GOLDEN: Goat = { front: GOLD, back: PALE }

/** Stacked sleepers, each course crossing the one below, with a deck on top. */
function stack({ k }: Work, [u, v]: readonly [number, number], [wide, deep]: readonly [number, number], foot: number, top: number) {
  const thick = 0.2
  const courses = Math.round((top - foot) / thick) - 1
  for (let c = 0; c < courses; c++) {
    const y = foot + thick * (c + 0.5)
    const across = c % 2 === 0
    for (const s of [-1, 1]) {
      const at = s * ((across ? deep : wide) / 2 - 0.16)
      const from: Point = across ? [u - wide / 2, y, v + at] : [u + at, y, v - deep / 2]
      const to: Point = across ? [u + wide / 2, y, v + at] : [u + at, y, v + deep / 2]
      beam(k, 'wood', from, to, 0.25, thick, SLEEPER)
    }
  }
  const n = Math.round(deep / 0.27)
  for (let i = 0; i < n; i++) beam(k, 'wood', [u - wide / 2 - 0.05, top - thick / 2, v - deep / 2 + (i + 0.5) * deep / n], [u + wide / 2 + 0.05, top - thick / 2, v - deep / 2 + (i + 0.5) * deep / n], deep / n - 0.02, thick * 0.9, i % 3 ? '#574536' : SLEEPER)
}

/** A cable drum on its side or on end. */
function drum(clay: Clay, at: Point, turn: number, size: number, lies = false) {
  clay.within(stand([at[0], at[1] + (lies ? size : 0), at[2]], turn, size, 0, lies ? Math.PI / 2 : 0), () => {
    for (const y of lies ? [-0.42, 0.34] : [0, 0.76]) {
      clay.turned('wood', [0, 0], [[1, y], [1, y + 0.08]], '#9a7d58', 20)
      clay.turned('wood', [0, 0], [[1, y + 0.08], [0, y + 0.08]], '#a98a62', 20)
      clay.turned('wood', [0, 0], [[0, y], [1, y]], '#8a6d4c', 20)
    }
    clay.turned('wood', [0, 0], [[0.5, lies ? -0.4 : 0.06], [0.5, lies ? 0.36 : 0.78]], '#7d6346', 14)
  })
}

export function paddock(work: Work) {
  const { k, at, to, whole, detail } = work
  const { west, east, north, south } = PADDOCK
  k.group = 'own paddock'
  railed(k, [...rect(west, north, east, south), [west, north]], at, { every: whole ? 2 : 2.75, gaps: [[22 + 18 + 15, 22 + 18 + 18.2]] })
  const [fu, fv] = FRAME.at
  const y = at(fu, fv)
  stack(work, [fu, fv], [2.6, 2.2], y, y + FRAME.low)
  stack(work, [fu + 0.55, fv - 0.1], [1.45, 1.6], y + FRAME.low, y + FRAME.high)
  for (const s of [-0.42, 0, 0.42]) beam(k, 'wood', [fu - 3.9, y + 0.02, fv + s], [fu - 1.25, y + FRAME.low - 0.1, fv + s], 0.38, 0.08, '#6a5543')
  for (let i = 1; i < 7; i++) beam(k, 'wood', [fu - 3.9 + i * 0.38, y + 0.07 + i * 0.1, fv - 0.58], [fu - 3.9 + i * 0.38, y + 0.07 + i * 0.1, fv + 0.58], 0.05, 0.05, RAIL)
  beam(k, 'wood', [fu + 1.2, y + FRAME.low + 0.05, fv + 0.6], [fu + 3.4, y + 0.72, fv + 1.5], 0.34, 0.09, '#6a5543')
  // a rack with hay in it, and a trough
  const [hu, hv] = [10.4, -3.2]
  for (const s of [-1.1, 1.1]) for (const d of [-0.28, 0.28]) beam(k, 'wood', [hu + s, y, hv + 0.3 + d], [hu + s, y + 1.5, hv + 0.3 + d * 1.5], 0.08, 0.08, RAIL)
  for (let i = 0; i < 11; i++) beam(k, 'wood', [hu - 1.1 + i * 0.22, y + 0.75, hv + 0.34], [hu - 1.1 + i * 0.22, y + 1.45, hv + 0.72], 0.03, 0.03, RAIL, 'e')
  beam(k, 'wood', [hu - 1.2, y + 1.48, hv + 0.72], [hu + 1.2, y + 1.48, hv + 0.72], 0.07, 0.07, RAIL)
  const clay = new Clay(whole ? 1 : detail.shadows ? 0.7 : 0.55)
  const random = chance(9)
  clay.ball('straw', [hu, y + 1.22, hv + 0.38], [1.08, 0.27, 0.2], '#a39a5a', 12)
  const [tu, tv] = [12.3, 9.5]
  k.box('shiny', [tu - 0.3, y, tv - 0.9], [tu + 0.3, y + 0.46, tv + 0.9], GALVANISED, 'bt')
  k.box('shiny', [tu - 0.26, y + 0.38, tv - 0.86], [tu + 0.26, y + 0.4, tv + 0.86], '#4d6066', 'b')
  drum(clay, [4.3, y, 1.6], 0.4, 0.62)
  drum(clay, [7.4, y, 12.2], 1.2, 0.8, true)
  clay.raise(to, 'own paddock things')

  // a low bench of sleepers along the rail, where those stand who would rather be fed than climb
  const [BENCH, LOW] = [[west + 1.15, 5.5], 0.42] as const
  for (let i = 0; i < 4; i++) beam(k, 'wood', [BENCH[0] - 0.42 + i * 0.28, y + LOW - 0.1, BENCH[1] - 2.1], [BENCH[0] - 0.42 + i * 0.28, y + LOW - 0.1, BENCH[1] + 2.1], 0.265, 0.2, i % 2 ? '#574536' : SLEEPER)
  for (const d of [-1.7, 0, 1.7]) beam(k, 'wood', [BENCH[0] - 0.5, y + 0.11, BENCH[1] + d], [BENCH[0] + 0.5, y + 0.11, BENCH[1] + d], 0.25, 0.22, SLEEPER)

  // whoever lives there. Locks of hair where there is room for them
  const locks = whole ? 190 : detail.shadows ? 40 : 6
  const herd = new Clay(whole ? 0.76 : detail.shadows ? 0.62 : 0.44)
  const put = (u: number, v: number, up: number, turn: number, make: Goat, size = 1) => herd.within(stand([u, at(u, v) + up, v], turn * RAD, size), () => goat(herd, { locks: make.kid ? Math.round(locks / 4) : locks, ...make }, random))
  const nearest: typeof put = (...all) => herd.plainly(whole ? 1.25 : 1.2, () => put(...all))
  nearest(BENCH[0], BENCH[1] - 1.05, LOW, 184, { ...BAGOT, head: [-0.05, 0.3, 0.3], look: -34, nod: 14, chews: true, locks: Math.round(locks * 1.6) }, 1.12)
  nearest(BENCH[0] + 0.06, BENCH[1] + 1.1, LOW, 6, { ...GOLDEN, head: [-0.03, 0.27, 0.32], look: -18, nod: 16, locks: Math.round(locks * 1.4) }, 1.06)
  put(fu + 0.5, fv - 0.1, FRAME.high, 198, { ...BAGOT, head: [0.02, 0.27, 0.3], look: 42, nod: 24 }, 1.15)
  put(4.3, 1.6, 0.84 * 0.62, -40, { ...GOLDEN, kid: true, head: [0, 0.24, 0.2] }, 0.62)
  const leaning: Goat = { ...BAGOT, rears: { lift: 52, feet: [0.09, 1.12, 0.33] }, head: [0, 0.12, 0.34], nod: 62 }
  put(west + 0.66, 1.2, 0, -90, { ...leaning, book: true, locks: Math.round(locks * 1.6) }, 1.08)
  if (whole || detail.shadows) put(9.4, -1.6, 0, 168, { ...BAGOT, head: [0, 0.22, 0.34], nod: 2 }, 1.06)
  herd.raise(to, 'own goats')

  // three at the rail with their hands out
  const class_ = new Clay(whole ? 0.64 : detail.shadows ? 0.5 : 0.36)
  const show = (u: number, v: number, turn: number, i: number, more: Parameters<typeof pupil>[1]) => class_.within(stand([u, at(u, v), v], turn * RAD), () => person(class_, pupil(i, more)))
  const far: typeof show = (...all) => class_.plainly(0.7, () => show(...all))
  show(west - 0.85, 0.2, 62, 0, { hands: [[0.1, 0.93, 0.34], [-0.09, 0.86, 0.3]], leans: 8, look: 6 })
  show(west - 0.74, 7.25, 112, 2, { hands: [[0.09, 0.93, 0.37], [-0.1, 0.87, 0.34]], points: [-0.1, 0.1, 1], palm: [0, 1, 0], curl: 0.25, leans: 8, look: 10, nod: -8 })
  show(west - 0.95, 9.05, 112, 4, { hands: [[0.16, 0.96, 0.2], [-0.13, 0.96, 0.24]], leans: 5, look: 20 })
  if (whole) far(west - 1.5, 4.4, 75, 3, { hands: [[0.13, 0.74, 0.14], [-0.1, 0.78, 0.17]], look: 15 })
  if (whole) far(3.2, south + 0.9, 184, 5, { hands: [[0.14, 1.0, 0.24], [-0.14, 1.0, 0.24]], leans: 6 })
  if (detail.corners) { // and as many more as a class has, where there is every luxury
    far(-6, -24.9, 190, 7, { hands: [[0.12, 1, 0.24], [-0.12, 1, 0.24]], leans: 6 })
    far(-4.9, -24.8, 172, 9, { look: 20, hands: [[0.1, 0.95, 0.3], [-0.17, 0.55, 0.05]] })
    far(-21, 9.6, 110, 10, { look: -20 })
    far(-20.3, 10.8, 95, 11, {})
    far(-5.2, -9.6, 60, 12, { hands: [[0.08, 0.8, 0.22], [-0.08, 0.8, 0.22]] })
    far(-4.3, -9.1, -120, 13, { look: 10 })
  }
  class_.raise(to, 'own class at the rail')
  fields(work)
}

/** The pastures: six sheep in the north, two donkeys beyond the barn. */
function fields({ k, at, to, whole, detail }: Work) {
  k.group = 'own fields'
  const every = whole ? 2.6 : 4
  railed(k, [[-15.5, -26], [34, -26], [44, -6]], at, { every, high: 1.15, rails: whole ? 3 : 2, colour: '#85705a' })
  railed(k, [[-15.5, -26], [-10.5, -53]], at, { every, high: 1.15, rails: whole ? 3 : 2, colour: '#85705a' })
  const flock = new Clay(whole ? 0.8 : detail.shadows ? 0.6 : 0.34)
  const spots = [[2, -33, 40], [6.5, -36.5, 200], [-4, -38, 110], [13, -32, -60], [18, -38, 20], [-1, -43, 150]] as const
  spots.forEach(([u, v, turn], i) => { if (whole || i < (detail.shadows ? 4 : 2)) flock.within(stand([u, at(u, v), v], turn * RAD, 1.05), () => sheep(flock, i % 3 !== 1)) })
  for (const [u, v, turn, low] of ([[36, -14, -75, false], [40, -19, -130, true]] as const).slice(detail.shadows ? 0 : 1)) flock.within(stand([u, at(u, v), v], turn * RAD, 1.5), () => goat(flock, { front: '#8d8177', back: '#8a7e74', donkey: true, legs: '#a79b8e', head: low ? [0, -0.28, 0.4] : [0, 0.26, 0.28], nod: low ? 66 : 34 }))
  flock.raise(to, 'own flock', detail.shadows ? {} : { casts: false })
}

/** Seven hens about their house. */
export function hens(clay: Clay, spots: readonly (readonly [u: number, v: number, turn: number])[], at: (u: number, v: number) => number) {
  const [W, B, R] = [{ body: '#e6dfd0', tail: '#d2c8b6' }, { body: '#9a5c34', tail: '#4a2a1e', head: '#b87442' }, { body: '#2b2626', tail: '#1f2a28', head: '#332b29' }]
  spots.forEach(([u, v, turn], i) => clay.within(stand([u, at(u, v), v], turn * RAD, 1.15), () => bird(clay, { ...[W, B, B, R, W, B, R][i % 7], pecks: i % 3 === 1 })))
}

