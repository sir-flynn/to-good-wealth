import type { Spot } from '../../kit/building/Faces'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { along, BOAT, BRIDGE, DARK, DECK, GREY, MAIN, OCHRE, UPPER, WHITE, WORK } from './measures'
import type { At, Solid } from '../../kit/building/Solid'

/** A plan with its front corners cut away, clockwise as seen from above. Its walls are, in turn: starboard, aft, port, a corner, the front, a corner. */
const plan = (aft: number, front: number, half: number, cut: number): Spot[] => [
  [along(front) - cut, half], [along(aft), half], [along(aft), -half], [along(front) - cut, -half], [along(front), cut - half], [along(front), half - cut],
]
const walls = (outline: readonly Spot[]) => outline.map((a, i) => wall(a, outline[(i + 1) % outline.length]))
const LAMP = '#fff1da'

/** One storey: its walls with square windows in dark frames. */
function storey(work: Work, s: Solid, outline: Spot[], y0: number, y1: number, windows: (W: Wall, i: number) => readonly number[], size: number, sill: number, skip = -1) {
  const { k } = work
  walls(outline).forEach((W, i) => {
    if (i === skip) return
    const openings = windows(W, i).map((at): Opening => ({ s: at, w: size, y0: sill, y1: sill + size, nx: 1, ny: 1, type: GLAZING.modern, sill: false, recess: 0.09 }))
    k.front('paintwork', W, y0, y1, openings, WHITE)
    if (!work.detail.mouldings) return
    for (const { s: at } of openings) { // a dark rubber frame, its corners cut so that they look round
      const [a, b, c, d, r] = [at - size / 2, at + size / 2, sill, sill + size, 0.13]
      const flat = (points: readonly (readonly [number, number])[]) => s.face('paintwork', points.map(([p, y]) => W.at(p, y, 0.012)).reverse(), '#2c3238')
      const [o, e] = [0.06, 0]
      flat([[a - o, c - o], [b + o, c - o], [b - e, c], [a + e, c]])
      flat([[b + o, c - o], [b + o, d + o], [b, d], [b, c]])
      flat([[b + o, d + o], [a - o, d + o], [a, d], [b, d]])
      flat([[a - o, d + o], [a - o, c - o], [a, c], [a, d]])
      for (const [p, y, u, v] of [[a, c, 1, 1], [b, c, -1, 1], [b, d, -1, -1], [a, d, 1, -1]]) {
        const corner = [[p, y], [p + u * r, y], [p, y + v * r]] as const
        s.face('paintwork', (u * v > 0 ? corner.toReversed() : corner).map(([q, h]) => W.at(q, h, -0.07)), '#2c3238')
      }
    }
  })
}

const spread = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + (to - from) * (i + 0.5) / count)

/** A door of steel with round corners, a small window and a wheel. */
function door(s: Solid, W: Wall, at: number, y: number, colour = '#d3d1c6') {
  const part = (a: number, b: number, y0: number, y1: number, out: number, tint: string, finish = 'paintwork') => s.face(finish, [W.at(b, y0, out), W.at(a, y0, out), W.at(a, y1, out), W.at(b, y1, out)], tint)
  part(at - 0.5, at + 0.5, y + 0.14, y + 2.16, 0.015, '#5d6466')
  part(at - 0.42, at + 0.42, y + 0.2, y + 2.1, 0.03, colour)
  part(at - 0.16, at + 0.16, y + 1.35, y + 1.72, 0.045, '#ffd49a', 'glow')
  part(at + 0.24, at + 0.34, y + 1.02, y + 1.12, 0.05, DARK)
}

/** Posts and two wires about an open edge. */
export function rail(s: Solid, line: readonly At[], every = 1.5) {
  for (const up of [0.55, 1.05]) s.pipe('paintwork', line.map(([x, y, z]): At => [x, y + up, z]), up > 1 ? 0.028 : 0.02, WHITE, 4)
  line.slice(1).forEach((b, i) => {
    const a = line[i]
    const long = Math.hypot(b[0] - a[0], b[2] - a[2])
    const count = Math.max(1, Math.round(long / every))
    for (let n = i ? 1 : 0; n <= count; n++) {
      const [x, y, z] = [0, 1, 2].map((axis) => a[axis] + (b[axis] - a[axis]) * n / count)
      s.pipe('paintwork', [[x, y, z], [x, y + 1.06, z]], 0.026, WHITE, 4)
    }
  })
}

/** An orange ring on its board. */
export function lifebuoy(s: Solid, [x, y, z]: At, way: 'side' | 'aft', sides: number) {
  const ring = (k: number): At => {
    const [c, d] = [Math.cos(k * Math.PI * 2) * 0.3, Math.sin(k * Math.PI * 2) * 0.3]
    return way === 'side' ? [x + c, y + d, z] : [x, y + d, z + c]
  }
  for (let q = 0; q < 4; q++) {
    s.pipe('paintwork', Array.from({ length: 4 }, (_, i) => ring((q + 0.07 + i / 3 * 0.86) / 4)), 0.075, '#d8541e', sides)
    s.pipe('paintwork', [ring((q - 0.07) / 4), ring((q + 0.07) / 4)], 0.08, WHITE, sides)
  }
}

function hangar(s: Solid, fine: boolean) {
  const u = along(19)
  const [low, top] = [WORK, MAIN + 0.45]
  // the after wall, with a hangar to port and a laboratory to starboard open in it
  const pieces: [z0: number, z1: number, y0: number, y1: number][] = [[-4.1, -3.4, low, top], [-0.6, 0.8, low, top], [1.9, 4.1, low, top], [0.8, 1.9, low + 2.2, top]]
  for (const [z0, z1, y0, y1] of pieces) s.face('paintwork', [[u, y0, z0], [u, y0, z1], [u, y1, z1], [u, y1, z0]], WHITE)
  s.room('glow', [u, low + 0.04, -3.4], [u + 5, top - 0.02, -0.6], '#8d8a7e', '#5b615d')
  s.room('glow', [u, low + 0.04, 0.8], [u + 3, low + 2.2, 1.9], '#a39f92', '#6a6f6b')
  // what is kept in them: a bench, drawers, a cylinder, a coat on its hook
  s.box('glow', [u + 1.5, low + 0.04, -3.38], [u + 4.8, low + 0.95, -2.7], '#56675f')
  s.box('glow', [u + 4, low + 0.04, -2.4], [u + 4.9, low + 1.9, -1.2], '#4d5a66')
  s.box('glow', [u + 2, low + 1.5, -3.38], [u + 4.6, low + 2, -3.05], '#7d5a3a')
  s.lathe('glow', [u + 1, -3.1], [[0.16, low + 0.04], [0.16, low + 1.4], [0.05, low + 1.6], [0, low + 1.62]], '#35566b', 8)
  s.box('glow', [u + 2.2, low + 0.04, 0.82], [u + 2.9, low + 1, 1.5], '#6d7a74')
  // the roller door, half hidden in its housing, and a yellow line round the way in
  s.box('paintwork', [u - 0.28, top - 0.42, -3.55], [u, top - 0.02, -0.45], GREY)
  for (const z of [-3.47, -0.6]) s.box('paintwork', [u - 0.06, low, z], [u, top - 0.4, z + 0.07], OCHRE)
  for (const z of [0.72, 1.9]) s.box('paintwork', [u - 0.05, low, z], [u, low + 2.28, z + 0.08], '#5d6466')
  s.box('paintwork', [u - 0.05, low + 2.2, 0.72], [u, low + 2.28, 1.98], '#5d6466')
  lifebuoy(s, [u - 0.12, low + 1.5, 3], 'aft', fine ? 6 : 4)
  if (!fine) return
  s.box('paintwork', [u - 0.3, low + 0.95, 0], [u, low + 1.55, 0.45], '#a5271f')
  for (let i = 0; i < 4; i++) s.pipe('paintwork', Array.from({ length: 9 }, (_, n): At => [u - 0.1 - i * 0.05, low + 1.05 + Math.sin(n / 8 * Math.PI * 2) * 0.28, 2.3 + Math.cos(n / 8 * Math.PI * 2) * 0.28]), 0.035, '#3d5a73', 4)
}

export function house(work: Work, s: Solid) {
  const { k, detail, lamps } = work
  const fine = detail.mouldings
  k.group = 'own house'
  k.trim = { finish: 'paintwork', colour: WHITE, reveal: '#3a4045' }
  const [low, second, third] = [plan(19, 30, 4.1, 0.5), plan(19, 37, 4.1, 1.5), plan(21, 35.5, 3.7, 1.4)]
  walls(low).forEach((W, i) => { if (i !== 1) k.face('paintwork', W, 0, W.length, WORK, MAIN + 0.5, 0, WHITE) })
  hangar(s, fine)
  const seven = (W: Wall, from: number, to: number) => spread(W.along(along(from)), W.along(along(to)), 7)
  storey(work, s, second, MAIN, BOAT, (W, i) => (i === 0 || i === 2 ? seven(W, 23, 34.9) : i === 4 ? spread(0.3, W.length - 0.3, 4) : i === 1 ? [1.3, W.length - 1.3] : [W.length / 2]), 0.7, 5.95)
  storey(work, s, third, BOAT, UPPER, (W, i) => (i === 0 || i === 2 ? seven(W, 22.4, 33.9) : i === 4 ? spread(0.2, W.length - 0.2, 4) : i === 1 ? [1.2] : [W.length / 2]), 0.75, 8.9)
  const aft = walls(second)[1]
  const upper = walls(third)[1]
  door(s, aft, 4.1, MAIN + 0.45)
  door(s, upper, 5, BOAT)
  for (const i of [0, 2]) door(s, walls(second)[i], walls(second)[i].along(along(21)), MAIN)

  // the boat deck stands out over the side, and is walked on; its edge is white and its underside in shade
  const walk = plan(18.2, 37.3, 5.05, 2.2)
  s.prism('paintwork', walk, BOAT - 0.2, BOAT, WHITE, { top: DECK, under: true })
  s.prism('paintwork', plan(20.6, 35.9, 3.95, 1.5), UPPER - 0.14, UPPER, WHITE, { top: DECK, under: true })
  for (const way of [1, -1]) for (const x of [18.6, 22.5, 26.5, 30.5]) s.pipe('paintwork', [[along(x), x < 20 ? WORK : 5.9 + (x > 30 ? 0.05 : 0), way * 4.95], [along(x), BOAT - 0.2, way * 4.95]], 0.07, WHITE, 5)

  // floodlights under its edge pour on the deck where the work is done
  for (const z of [-3.6, -1.2, 1.2, 3.6]) {
    s.box('paintwork', [along(17.95), BOAT - 0.42, z - 0.32], [along(18.25), BOAT - 0.05, z + 0.32], DARK)
    s.face('glow', [[along(17.94), BOAT - 0.38, z - 0.27], [along(17.94), BOAT - 0.38, z + 0.27], [along(17.94), BOAT - 0.1, z + 0.27], [along(17.94), BOAT - 0.1, z - 0.27]], LAMP)
    lamps.push({ u: along(17.8), v: z, y: BOAT - 0.24, round: false })
  }
  s.box('glow', [along(18.9), 5.72, -3.5], [along(18.99), 5.88, 3.4], LAMP)
  bridge(work, s)
  funnel(s, fine)
  mast(s, fine, lamps)
  boatDeck(s, fine)
  if (!fine) return
  const edge = walk.map(([u, v]): At => [u, BOAT, v]).map(([u, y, v]): At => [u, y, v - Math.sign(v) * 0.07])
  rail(s, [edge[4], edge[3], edge[2], [edge[2][0], BOAT, 2.2]])
  rail(s, [[edge[1][0], BOAT, 3.2], edge[1], edge[0], edge[5], edge[4]])
  rail(s, [[along(26.8), UPPER, 3.85], [along(20.7), UPPER, 3.85], [along(20.7), UPPER, -3.85], [along(26.8), UPPER, -3.85]])
  // a steep stair from the working deck to the boat deck, and a ladder on to the roof
  stair(s, [along(16.1), WORK, 2.7], [along(18.3), BOAT, 2.7], 0.8)
  for (const z of [1.5, 1.95]) s.pipe('paintwork', [[along(20.8), BOAT, z], [along(20.8), UPPER + 1, z]], 0.03, WHITE, 4)
  for (let y = BOAT + 0.3; y < UPPER; y += 0.3) s.pipe('paintwork', [[along(20.8), y, 1.5], [along(20.8), y, 1.95]], 0.02, WHITE, 4)
}

function stair(s: Solid, [x0, y0, z]: At, [x1, y1]: At, wide: number) {
  for (const side of [-1, 1]) {
    const w = z + side * wide / 2
    s.pipe('paintwork', [[x0, y0, w], [x1, y1, w]], 0.07, GREY, 4)
    s.pipe('paintwork', [[x0, y0 + 0.95, w], [x1, y1 + 0.95, w]], 0.028, WHITE, 4)
  }
  const steps = Math.round((y1 - y0) / 0.27)
  for (let i = 1; i < steps; i++) {
    const [x, y] = [x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]
    s.box('paintwork', [x - 0.1, y - 0.03, z - wide / 2], [x + 0.12, y, z + wide / 2], DECK)
  }
}

/** The bridge is wider than the house under it, so that its wings look straight down the side. Its windows go all round and lean out. */
function bridge(work: Work, s: Solid) {
  const { k, detail } = work
  const { sill, head, roof } = BRIDGE
  const outline = plan(27, 34.6, 4.7, 1.3)
  s.prism('paintwork', outline, UPPER, sill, WHITE, { under: true })
  const LEAN = 0.24
  walls(outline).forEach((W, i) => {
    // each window stands on the sill and leans out by a quarter of its height, so that no lamp inside is mirrored in it
    const out = (y: number) => (i === 1 ? 0 : (y - sill) * LEAN)
    const leaning: Wall = { ...W, at: (along_, y, more = 0) => W.at(along_, y, more + out(y)) }
    const panes = Math.max(1, Math.round(W.length / (i === 4 ? 1.02 : 1.3)))
    for (let n = 0; n < panes; n++) {
      const [a, b] = [n * W.length / panes, (n + 1) * W.length / panes]
      if (i === 1 && (n === 0 || n === panes - 1)) { s.face('paintwork', [W.at(b, sill), W.at(a, sill), W.at(a, head), W.at(b, head)], WHITE); continue }
      k.pane(leaning, a, b, sill, head, -0.03, { nx: 1, ny: 1, type: GLAZING.modern, floor: 1 })
    }
    for (let n = 0; n <= panes; n++) {
      const at = Math.min(W.length - 0.05, Math.max(0.05, n * W.length / panes))
      s.face('paintwork', [leaning.at(at + 0.08, sill, 0.02), leaning.at(at - 0.08, sill, 0.02), leaning.at(at - 0.08, head, 0.02), leaning.at(at + 0.08, head, 0.02)], WHITE)
    }
  })
  const over = plan(26.5, 35.3, 5.05, 1.5)
  s.prism('paintwork', over, head, roof, WHITE, { top: '#c9c9c2', under: true })
  s.prism('paintwork', plan(26.6, 35.36, 5.1, 1.5), head + 0.07, head + 0.15, OCHRE, { top: null })
  for (const way of [1, -1]) lifebuoy(s, [along(28.4), 11.05, way * 4.8], 'side', detail.mouldings ? 6 : 4)
  if (!detail.mouldings) return
  rail(s, [[along(27), roof, 4.7], [along(33.6), roof, 4.7], [along(34.9), roof, 3.4], [along(34.9), roof, -3.4], [along(33.6), roof, -4.7], [along(27), roof, -4.7]], 1.7)
  for (const z of [-3.2, 0, 3.2]) s.pipe('paintwork', [[along(34.95), head - 0.06, z], [along(35.15), sill + 0.35, z + 0.35]], 0.018, DARK, 3) // wipers
  for (const way of [1, -1]) { // searchlights
    s.pipe('paintwork', [[along(33.8), roof, way * 3.9], [along(33.8), roof + 0.5, way * 3.9]], 0.05, WHITE, 5)
    s.pipe('paintwork', [[along(33.5), roof + 0.72, way * 3.9], [along(34), roof + 0.72, way * 3.9]], 0.24, DARK, 10)
    s.pipe('glow', [[along(34), roof + 0.72, way * 3.9], [along(34.03), roof + 0.72, way * 3.9]], 0.2, LAMP, 10)
  }
}

function funnel(s: Solid, fine: boolean) {
  const at = (grow: number): Spot[] => [[along(24.2 + grow), 1.2 + grow], [along(22.1), 1.3 + grow], [along(21.6 - grow), 0.8 + grow], [along(21.6 - grow), -0.8 - grow], [along(22.1), -1.3 - grow], [along(24.2 + grow), -1.2 - grow], [along(24.7 + grow), -0.7], [along(24.7 + grow), 0.7]]
  s.prism('paintwork', at(0), UPPER, 14.9, WHITE, { top: DARK })
  s.prism('paintwork', at(0.05), 12.9, 14.1, OCHRE, { top: null })
  s.prism('paintwork', at(0.08), 14.68, 14.92, DARK, { top: DARK, under: true })
  for (const z of [-0.5, 0.45]) s.pipe('paintwork', [[along(23.1), 14.8, z], [along(22.9), 15.5, z], [along(22.4), 15.9, z]], 0.26, '#3a3735', fine ? 10 : 6)
  s.pipe('paintwork', [[along(24), 14.8, 0], [along(23.9), 15.6, 0]], 0.12, GREY, 6)
  if (!fine) return
  for (const way of [1, -1]) for (let i = 0; i < 5; i++) s.box('paintwork', [along(22.5), 11.3 + i * 0.2, way * 1.24 - 0.06], [along(23.8), 11.38 + i * 0.2, way * 1.24 + 0.08], GREY)
}

function mast(s: Solid, fine: boolean, lamps: Work['lamps']) {
  const u = along(29.6)
  const { roof } = BRIDGE
  for (const [x, z] of [[28.6, -0.9], [28.6, 0.9], [31, 0]]) s.pipe('paintwork', [[along(x), roof - 0.05, z], [u, 19, z * 0.15]], [0.15, 0.1], WHITE, fine ? 7 : 5)
  s.pipe('paintwork', [[u, 18.4, 0], [u, 21.5, 0]], [0.12, 0.06], WHITE, fine ? 7 : 5)
  for (const [y, half] of [[16.4, 1.6], [18.9, 2.3]]) s.box('paintwork', [u - 0.1, y, -half], [u + 0.1, y + 0.14, half], WHITE)
  s.box('paintwork', [along(30), 16.5, -0.5], [along(31.1), 16.58, 0.5], GREY)
  s.box('paintwork', [along(30.3), 16.58, -0.22], [along(30.8), 16.95, 0.22], WHITE)
  s.box('paintwork', [along(30.38), 16.95, -1.5], [along(30.66), 17.18, 1.5], WHITE) // the radar that turns
  s.pipe('paintwork', [[u, 19.05, 1.9], [u, 19.9, 1.9]], 0.03, GREY, 4)
  s.pipe('paintwork', [[u - 0.25, 19.9, 1.9], [u + 0.3, 19.9, 1.9]], 0.02, DARK, 4)
  // domes that talk to satellites
  const round = fine ? 18 : 10
  s.ball('gloss', [along(27.8), 14.75, -2.9], [1.15, 1.2, 1.15], WHITE, round)
  s.lathe('paintwork', [along(27.8), -2.9], [[0.5, roof - 0.05], [0.42, 13.7]], WHITE, 8)
  s.ball('gloss', [along(27.8), 14.05, 2.9], [0.6, 0.66, 0.6], WHITE, round - 4)
  s.lathe('paintwork', [along(27.8), 2.9], [[0.24, roof - 0.05], [0.2, 13.5]], WHITE, 6)
  // steady lights: white at the masthead, and on the arm beneath
  for (const [y, z] of [[21.62, 0], [19.2, -2.2], [16.72, 1.5], [16.72, -1.5]]) {
    s.lathe('glow', [u, z], [[0.11, y - 0.14], [0.13, y], [0.05, y + 0.14], [0, y + 0.15]], '#fff3dc', 6)
    lamps.push({ u, v: z, y, round: false })
  }
  if (!fine) return
  for (const [x, z, high] of [[33.4, 3.1, 18.4], [33.4, -3.1, 17.6], [27.2, 4.2, 17], [27.2, -4.4, 16.4]]) s.pipe('paintwork', [[along(x), roof, z], [along(x) - 0.15, high, z]], [0.035, 0.015], WHITE, 4)
  for (const [x, z] of [[24.6, 1.05], [24.6, -1.05]]) s.pipe('paintwork', [[u, 18.9, z * 1.9], [along(x), 14.9, z]], 0.024, '#6b6f72', 3)
  s.pipe('paintwork', [[u, 21, 0], [along(45.85), 8.9, 0]], 0.024, '#6b6f72', 3)
  for (let y = roof + 0.4; y < 18.6; y += 0.4) s.pipe('paintwork', [[u - 0.85 * (19 - y) / 6 - 0.03, y, -0.2], [u - 0.85 * (19 - y) / 6 - 0.03, y, 0.2]], 0.018, GREY, 3)
}

/** Life rafts in white drums on their cradles, a locker, and a boat under its cover. */
function boatDeck(s: Solid, fine: boolean) {
  for (const way of [1, -1]) for (const x of [28.6, 30.4]) {
    s.pipe('paintwork', [[along(x - 0.65), BOAT + 0.62, way * 4.42], [along(x + 0.65), BOAT + 0.62, way * 4.42]], 0.33, WHITE, fine ? 12 : 7)
    for (const d of [-0.4, 0.4]) s.box('paintwork', [along(x + d - 0.05), BOAT, way * 4.42 - 0.3], [along(x + d + 0.05), BOAT + 0.4, way * 4.42 + 0.3], GREY)
    if (fine) s.pipe('paintwork', [[along(x - 0.03), BOAT + 0.62, way * 4.42], [along(x + 0.03), BOAT + 0.62, way * 4.42]], 0.35, DARK, 12)
  }
  s.box('paintwork', [along(25), UPPER, -3], [along(26.4), UPPER + 0.9, -1.9], '#c8c6bb', 'b')
  s.box('paintwork', [along(25.2), UPPER, 1.9], [along(26.2), UPPER + 1.1, 2.9], GREY, 'b')
  lifebuoy(s, [along(24.6), BOAT + 0.62, 5.06], 'side', fine ? 6 : 4)
}
