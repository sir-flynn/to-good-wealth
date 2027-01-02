import { PlaneGeometry } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import { wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { bale } from './barn'
import { Clay, stand } from './Clay'
import { beam, disc, framed, railed } from './make'
import { CREAM, GALVANISED, GATE, HENS, laneAt, LOOSE, RAIL, SAGE, SLEEPER, TABLE, TRIM } from './measures'
import { hens } from './paddock'
import { person, pupil, SKINS } from './people'

/** The house of the hens, on legs, and the boy who holds a warm egg as if it might go off. */
function henHouse(work: Work) {
  const { k, at, to, whole, detail } = work
  const [u, v] = HENS
  const y = at(u, v)
  k.group = 'own hen house'
  const [w, d, foot, eaves, ridge] = [1, 0.7, 0.62, 1.5, 2]
  for (const s of [-1, 1]) for (const t of [-1, 1]) beam(k, 'wood', [u + s * (w - 0.08), y - 0.1, v + t * (d - 0.08)], [u + s * (w - 0.08), y + foot, v + t * (d - 0.08)], 0.09, 0.09, SLEEPER, 'e')
  const ring: Spot[] = [[u - w, v - d], [u + w, v - d], [u + w, v + d], [u - w, v + d]]
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    k.face('planks', W, 0, W.length, y + foot, y + eaves, 0, SAGE)
    for (const s of [0.04, W.length - 0.04]) k.block('painted', W, s - 0.05, s + 0.05, y + foot, y + eaves, 0, 0.03, TRIM)
    if (i % 2) k.tri('planks', W.at(W.length, y + eaves), W.at(0, y + eaves), W.at(d, y + ridge), SAGE)
  })
  k.quad('wood', [u - w, y + foot, v - d], [u + w, y + foot, v - d], [u + w, y + foot, v + d], [u - w, y + foot, v + d], SLEEPER)
  for (const t of [-1, 1]) beam(k, 'sheet', [u - w - 0.16, y + (eaves + ridge) / 2 + 0.01, v + t * (d / 2 + 0.06)], [u + w + 0.16, y + (eaves + ridge) / 2 + 0.01, v + t * (d / 2 + 0.06)], 0.02, 0.02, GALVANISED)
  const slope = (t: number) => {
    const [a, b, c, e]: Point[] = [[u - w - 0.16, y + eaves - 0.1, v + t * (d + 0.14)], [u + w + 0.16, y + eaves - 0.1, v + t * (d + 0.14)], [u + w + 0.16, y + ridge + 0.03, v], [u - w - 0.16, y + ridge + 0.03, v]]
    if (t > 0) k.quad('sheet', a, b, c, e, GALVANISED)
    else k.quad('sheet', b, a, e, c, GALVANISED)
  }
  slope(1)
  slope(-1)
  // a round-topped hole and the ramp to it, a door with a heart, and a box for the eggs
  const front = wall([u - w, v + d], [u - w, v - d])
  const west = (x: number, up: number): Point => front.at(d + x, y + up, 0.012)
  k.quad('plain', west(0.17, foot + 0.05), west(-0.17, foot + 0.05), west(-0.17, foot + 0.4), west(0.17, foot + 0.4), '#241c19')
  disc(k, 'plain', (x, up) => west(-x, up), [0, foot + 0.4], [0.17, 0.14], '#241c19', { sides: 8, to: 0.5 })
  beam(k, 'wood', [u - w - 0.02, y + foot + 0.02, v], [u - w - 1.15, y + 0.03, v - 0.1], 0.32, 0.035, '#a58a62')
  for (let i = 1; i < 7; i++) beam(k, 'wood', [u - w - i * 0.16, y + foot + 0.05 - i * 0.084, v - 0.15], [u - w - i * 0.16, y + foot + 0.05 - i * 0.084, v + 0.13], 0.03, 0.025, RAIL)
  const south = wall([u + w, v + d], [u - w, v + d])
  k.block('planks', south, 0.5, 1.5, y + foot + 0.1, y + foot + 0.48, 0, 0.3, SAGE)
  k.block('painted', south, 0.46, 1.54, y + foot + 0.48, y + foot + 0.52, 0, 0.35, TRIM)

  const clay = new Clay(whole ? 1 : detail.shadows ? 0.72 : 0.44)
  const on = (a: number, b: number, turn: number, up = 0) => stand([a, at(a, b) + up, b], turn * Math.PI / 180)
  // he looks at nothing but the egg
  clay.within(on(u - 1.9, v + 1.5, -46), () => person(clay, {
    tall: 1.24, top: '#3f6a8f', legs: '#4b4a50', boots: '#c23b30', skin: SKINS[1], hair: '#6a452c', cut: 'short', mien: 'down', nod: 20, hands: [[0.045, 0.795, 0.225], [-0.045, 0.79, 0.225]], points: [-0.5, 0.28, 0.6], palm: [-0.45, 0.85, 0.1], curl: 0.42,
    holds(c) { c.ball('plain', [0, 0.842, 0.238], [0.025, 0.033, 0.025], '#ecd3b2', 12) },
  }))
  clay.within(on(u - 1.2, v + 2.3, -138), () => person(clay, {
    tall: 1.74, grown: true, top: '#5f7a5a', legs: '#3d4658', boots: '#3c5140', skin: SKINS[2], hair: '#3a251a', cut: 'tail', mien: 'laughs', leans: 30, nod: -2, look: 6, hands: [[0.1, 0.5, 0.3], [-0.14, 0.52, 0.28]],
  }))
  hens(clay, [[u - 2.5, v - 0.5, 200], [u - 3.3, v + 0.5, 60], [u - 0.3, v + 2.6, 120], [u + 1.9, v + 1.2, -40], [u - 1.45, v - 1.6, 20], [u + 0.9, v + 3.3, 250], [u - 4.1, v + 2.9, 100]].slice(0, whole ? 7 : 5) as [number, number, number][], at)
  clay.raise(to, 'own egg')
}

/** Breakfast: a long table under a string of lamps, with ten children who have found out where it comes from. */
function breakfast(work: Work) {
  const { k, at, to, whole, detail } = work
  const spot = framed(TABLE, 24)
  const y = at(...TABLE)
  const p3 = (x: number, up: number, z: number): Point => [spot(x, z)[0], y + up, spot(x, z)[1]]
  k.group = 'own table'
  const [half, top] = [2.7, 0.66]
  beam(k, 'wood', p3(-half, top - 0.03, 0), p3(half, top - 0.03, 0), 0.9, 0.05, '#8d7355')
  for (const x of [-half + 0.5, half - 0.5]) for (const s of [-1, 1]) beam(k, 'wood', p3(x, 0, s * 0.42), p3(x, top - 0.05, -s * 0.2), 0.08, 0.06, '#7d6346')
  for (const s of [-1, 1]) {
    beam(k, 'wood', p3(-half, 0.38, s * 0.86), p3(half, 0.38, s * 0.86), 0.28, 0.05, '#9a7d58')
    for (const x of [-half + 0.3, 0, half - 0.3]) beam(k, 'wood', p3(x, 0, s * 0.86), p3(x, 0.36, s * 0.86), 0.24, 0.06, '#7d6346', 'e')
  }
  const turn = 24 * Math.PI / 180
  const clay = new Clay(whole ? 0.86 : detail.shadows ? 0.64 : 0.46)
  const guests = new Clay(whole ? 0.48 : detail.shadows ? 0.42 : 0.3)
  clay.within(stand([TABLE[0], y, TABLE[1]], turn), () => {
    clay.skin('gingham', whole ? 27 : 9, 10, (p, q, out) => { // a cloth that hangs over both sides in soft folds
      const across = (q - 0.5) * 1.34
      const over = Math.max(0, Math.abs(across) - 0.46)
      const x = (p - 0.5) * 2 * (half + 0.04)
      return out.set(x, top + 0.012 - over * 0.96, Math.sign(across) * Math.min(0.46, Math.abs(across)) + Math.sign(across) * over * (0.2 + 0.24 * Math.sin(x * 7.3)))
    }, '#f2ede0', [5.4, 1.34])
    const on = top + 0.02
    // eggs in a bowl and in cups, bread, tomatoes, jugs of milk
    for (const [x, z] of [[-1.5, 0.05], [0.75, -0.05]]) {
      clay.turned('plain', [x, z], [[0.07, on], [0.17, on + 0.1]], '#d7c7a8', 12)
      clay.turned('plain', [x, z], [[0.16, on + 0.095], [0, on + 0.06]], '#c9b692', 12)
      for (let i = 0; i < 6; i++) clay.ball('plain', [x + Math.sin(i * 1.05) * 0.09 * (i ? 1 : 0), on + 0.11, z + Math.cos(i * 1.05) * 0.09 * (i ? 1 : 0)], [0.035, 0.032, 0.03], i % 2 ? '#d9a87c' : '#efe2cc', 7)
    }
    clay.tube('plain', [[-0.55, on + 0.06, 0.02, 0.05, 0.05], [-0.42, on + 0.08, 0.02, 0.1, 0.085], [-0.15, on + 0.08, 0.02, 0.1, 0.085], [-0.02, on + 0.06, 0.02, 0.05, 0.05]], '#a5693a', 9, 8)
    clay.box('wood', [-0.68, on, -0.14], [0.12, on + 0.02, 0.18], '#a98a62', 'b')
    for (let i = 0; i < 9; i++) clay.ball('shiny', [1.45 + (i % 3) * 0.11, on + 0.05 + (i > 7 ? 0.08 : 0), -0.1 + Math.floor(i / 3) * 0.1], [0.055, 0.048, 0.055], i % 4 === 1 ? '#dba02e' : '#c83a24', 8)
    for (const [x, colour] of [[-2.25, '#e8e4da'], [0.32, '#9fb7c4'], [2.2, '#e8e4da']] as const) clay.turned('shiny', [x, -0.02], [[0.075, on], [0.085, on + 0.1], [0.055, on + 0.2], [0.066, on + 0.25]], colour, 10)
    for (let i = 0; i < (whole ? 10 : detail.shadows ? 8 : 4); i++) {
      const [x, s] = [-2.16 + Math.floor(i / 2) * (whole ? 1.08 : 1.5), i % 2 ? 1 : -1]
      clay.turned('plain', [x, s * 0.3], [[0.085, on + 0.006], [0.12, on + 0.016], [0, on + 0.014]], '#f1ece0', 12)
      clay.ball('plain', [x - 0.02, on + 0.02, s * 0.3], [0.05, 0.007, 0.045], '#fbf8ee', 7)
      clay.ball('plain', [x - 0.02, on + 0.028, s * 0.3], [0.019, 0.01, 0.019], '#eba428', 6)
      const hands = ([[[0.13, 0.27, 0.26], [-0.1, 0.27, 0.3]], [[0.07, 0.4, 0.22], [-0.12, 0.27, 0.27]], [[0.13, 0.27, 0.26], [-0.16, 0.36, 0.24]]] as const)[i % 3]
      guests.within(stand([TABLE[0], y, TABLE[1]], turn).multiply(stand([x + ((i * 5) % 3 - 1) * 0.06, 0.41, s * 0.8], s > 0 ? Math.PI : 0)), () => person(guests, pupil(i + 3, { sits: true, hands, look: ((i * 37) % 70) - 35, nod: i % 3 ? 4 : 16, leans: 7 })))
    }
  })
  for (const [x, z] of [[3.5, -0.5], [3.75, 0.05]]) churn(clay, p3(x, 0, z))

  // two posts, and the lamps between them
  const [posts, high, N] = [3.5, 3.1, whole ? 12 : 8]
  const line = (t: number): Point => p3(-posts + t * posts * 2, high - 1.9 * t * (1 - t), 0)
  for (const s of [-1, 1]) beam(k, 'wood', p3(s * posts, -0.3, 0), p3(s * posts, high + 0.08, 0), 0.11, 0.11, SLEEPER)
  const bulbs = Array.from({ length: N }, (_, i) => line((i + 0.5) / N))
  clay.tube('plain', Array.from({ length: 9 }, (_, i) => [...line(i / 8), 0.012] as const), '#2b2726', 4, 16)
  for (const [u, up, v] of bulbs) clay.ball('lit', [u, up - 0.1, v], [0.062, 0.075, 0.062], '#fff0d4', 9)
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), bulbs.map(([u, up, v]) => ({ at: [u, up - 0.1, v], size: 0.44 })), { name: 'own bulbs', frame: 'building', finish: 'bulb' })
  clay.raise(to, 'own breakfast')
  guests.raise(to, 'own guests')
}

function churn(clay: Clay, [u, y, v]: Point) {
  clay.turned('shiny', [u, v], [[0.17, y], [0.17, y + 0.42], [0.1, y + 0.55], [0.1, y + 0.62], [0.13, y + 0.64], [0.13, y + 0.69], [0.03, y + 0.72]], GALVANISED, 14)
}

/** The gate on the lane: two posts and a painted goat over them, in no words. Barrow, bales and bicycles beside it. */
function gate(work: Work) {
  const { k, at, to, whole, detail } = work
  const [u, v] = [laneAt(GATE[1]) + 3.1, GATE[1]]
  const y = at(u, v)
  const spot = framed([u, v], 100) // across the lane's way, looking to it
  const p3 = (x: number, up: number, z: number): Point => [spot(x, z)[0], y + up, spot(x, z)[1]]
  k.group = 'own gate'
  for (const x of [-2, 2]) {
    beam(k, 'wood', p3(x, -0.3, 0), p3(x, 3.4, 0), 0.22, 0.22, SLEEPER)
    beam(k, 'wood', p3(x, 3.4, 0), p3(x, 3.46, 0), 0.3, 0.3, '#6a5543')
  }
  for (const side of [1, -1]) {
    const at2 = (x: number, up: number): Point => p3(x * side, 2.85 + up, side * 0.05)
    k.quad('painted', at2(-1.9, -0.35), at2(1.9, -0.35), at2(1.9, 0.35), at2(-1.9, 0.35), CREAM)
    const near = (x: number, up: number): Point => p3(x * side, 2.85 + up, side * 0.062)
    const body = '#33302c'
    const blot = (x: number, up: number, w: number, h: number, t = 0) => disc(k, 'painted', near, [x, up], [w, h], body, { turn: t, sides: whole ? 12 : 8 })
    // a goat that walks: body, neck, head, horns, beard, legs and tail, with the sun on one side and a carrot on the other
    blot(0, 0.02, 0.3, 0.125)
    blot(0.3, 0.13, 0.15, 0.06, 0.8)
    blot(0.43, 0.2, 0.105, 0.048, -0.3)
    blot(0.34, 0.285, 0.1, 0.016, 2.5)
    blot(0.3, 0.27, 0.09, 0.014, 2.75)
    blot(0.47, 0.115, 0.018, 0.05, 0.1)
    blot(-0.32, 0.1, 0.07, 0.022, 2.2)
    for (const [x, t] of [[-0.24, 0.08], [-0.15, -0.14], [0.14, 0.12], [0.24, -0.1]]) blot(x, -0.16, 0.022, 0.145, t)
    const painted = (colour: string, x: number, up: number, w: number, h: number, t = 0) => disc(k, 'painted', near, [x, up], [w, h], colour, { turn: t, sides: whole ? 12 : 8 })
    painted('#d99a2c', -1.35, 0.02, 0.17, 0.17)
    for (let i = 0; i < 8; i++) painted('#d99a2c', -1.35 + Math.cos(i * 0.785) * 0.255, 0.02 + Math.sin(i * 0.785) * 0.255, 0.05, 0.016, i * 0.785)
    painted('#c9622c', 1.38, -0.03, 0.2, 0.055, 0.35)
    for (const t of [0.1, 0.6, 1.1]) painted('#4f7d3e', 1.38 + 0.19 + Math.cos(t) * 0.09, 0.04 + Math.sin(t) * 0.08, 0.1, 0.02, t)
    for (let i = 0; i < 9; i++) painted(i % 2 ? '#4f7d3e' : '#6b9a4c', -0.78 + i * 0.2, -0.325, 0.11, 0.035)
    for (const [a, b] of [[-0.35, -0.31], [0.31, 0.35]]) k.quad('painted', near(-1.9, a), near(1.9, a), near(1.9, b), near(-1.9, b), '#a64e3e')
  }
  beam(k, 'wood', p3(-2.05, 3.24, 0), p3(2.05, 3.24, 0), 0.1, 0.08, SLEEPER)
  beam(k, 'wood', p3(-2.05, 2.46, 0), p3(2.05, 2.46, 0), 0.08, 0.06, SLEEPER)
  // two leaves of a field gate, standing open into the yard
  for (const s of [-1, 1]) {
    const way = framed([spot(s * 1.87, -0.1)[0], spot(s * 1.87, -0.1)[1]], 100 + s * 78)
    const leaf = (x: number, up: number): Point => [way(-s * x, 0)[0], y + up, way(-s * x, 0)[1]]
    for (const up of [0.2, 0.45, 0.72, 1.12]) beam(k, 'wood', leaf(0, up), leaf(1.8, up), 0.04, 0.1, '#a08a6c')
    for (const x of [0.05, 1.75]) beam(k, 'wood', leaf(x, 0.1), leaf(x, 1.2), 0.06, 0.09, '#a08a6c')
    beam(k, 'wood', leaf(0.1, 0.2), leaf(1.7, 1.1), 0.035, 0.08, '#a08a6c')
  }
  const clay = new Clay(whole ? 1 : 0.6)
  clay.within(stand([u + 3.2, y, v - 2.9], 0.7), () => barrow(clay))
  clay.raise(to, 'own barrow', detail.shadows ? {} : { casts: false })
  for (const [a, b, up, turn] of [[2.6, 3, 0, 0.2], [3.7, 3.15, 0, 0.35], [3.1, 3.1, 0.385, 0.1]]) bale(k, [u + a, y + up, v + b], turn, whole)
  if (!whole) return
  const cycles = new Clay()
  for (const [d, colour, turn] of [[-3.1, '#2f6f7f', 0.12], [-3.75, '#a8433a', -0.05]] as const) cycles.within(stand([u + 0.25, y, v + d], turn - Math.PI / 2, 1, 0, 0.12), () => bicycle(cycles, colour))
  cycles.raise(to, 'own bicycles')
}

function barrow(clay: Clay) {
  const green = '#4a6b4f'
  for (const [a, b] of [[[-0.3, 0.62, -0.38], [0.3, 0.62, -0.38]], [[0.3, 0.62, -0.38], [0.24, 0.62, 0.46]], [[0.24, 0.62, 0.46], [-0.24, 0.62, 0.46]], [[-0.24, 0.62, 0.46], [-0.3, 0.62, -0.38]]] as const) {
    const low = (p: readonly number[]) => [p[0] * 0.6, 0.34, p[2] * 0.62] as const
    clay.face('shiny', [low(b), low(a), a, b].reverse(), green)
    clay.face('shiny', [low(b), low(a), a, b], green)
  }
  clay.ball('straw', [0, 0.6, 0.03], [0.25, 0.14, 0.34], '#8a7448', 9)
  clay.within(stand([0, 0.2, 0.62], 0, 1, 0, Math.PI / 2), () => {
    clay.turned('plain', [0, 0], [[0.2, -0.045], [0.2, 0.045]], '#22201f', 14)
    for (const s of [-1, 1]) clay.turned('plain', [0, 0], s > 0 ? [[0.2, 0.045], [0, 0.05]] : [[0, -0.05], [0.2, -0.045]], '#3a3836', 14)
  })
  for (const s of [-1, 1]) {
    clay.bar('wood', [0.07 * s, 0.2, 0.62], [0.27 * s, 0.5, -0.95], 0.022, '#8d7355')
    clay.bar('plain', [0.2 * s, 0.36, -0.2], [0.24 * s, 0, -0.34], 0.018, '#2b2726')
  }
}

/** A bicycle that faces +z. */
function bicycle(clay: Clay, colour: string) {
  const [R, BACK, FRONT] = [0.33, -0.5, 0.52]
  for (const z of [BACK, FRONT]) {
    clay.tube('plain', Array.from({ length: 17 }, (_, i) => [0, R + Math.sin(i * Math.PI / 8) * (R - 0.02), z + Math.cos(i * Math.PI / 8) * (R - 0.02), 0.019] as const), '#211f1e', 5, 20, [1, 0, 0])
    for (let i = 0; i < 6; i++) clay.bar('shiny', [0, R + Math.sin(i * 0.5236) * 0.3, z + Math.cos(i * 0.5236) * 0.3], [0, R - Math.sin(i * 0.5236) * 0.3, z - Math.cos(i * 0.5236) * 0.3], 0.004, '#b9bcbc', 3)
  }
  const bar = (a: Point, b: Point, r = 0.016) => clay.bar('shiny', a, b, r, colour, 6)
  const [crank, seat, fork]: Point[] = [[0, 0.3, -0.06], [0, 0.82, -0.2], [0, 0.78, 0.34]]
  bar(crank, seat)
  bar(seat, fork)
  bar(crank, [0, 0.66, 0.37])
  bar(fork, [0, 0.33, FRONT])
  for (const s of [-0.05, 0.05]) {
    bar([s, 0.33, BACK], crank, 0.01)
    bar([s, 0.33, BACK], [0, 0.72, -0.17], 0.01)
  }
  clay.bar('shiny', fork, [0, 0.98, 0.3], 0.014, '#b9bcbc', 6)
  clay.tube('plain', [[-0.27, 0.98, 0.16, 0.016], [-0.16, 1, 0.3, 0.013], [0.16, 1, 0.3, 0.013], [0.27, 0.98, 0.16, 0.016]], '#2b2726', 5, 8)
  clay.ball('plain', [0, 0.89, -0.23], [0.07, 0.03, 0.13], '#4a3226', 7)
  clay.bar('shiny', [0, 0.8, -0.19], [0, 0.88, -0.22], 0.014, '#b9bcbc', 5)
  clay.skin('wood', 10, 3, (p, q, out) => out.set(-Math.sin(p * 6.283) * (0.13 + q * 0.05), 0.74 + q * 0.22, 0.52 - Math.cos(p * 6.283) * (0.1 + q * 0.04)), '#a98a5c', [0.9, 0.25], true)
}

/** Panels that a class has painted, along the fence by the sheds: bright shapes and no letters. */
function panels({ k, at, whole }: Work) {
  k.group = 'own panels'
  const colours = ['#3f7fa0', '#d9a03a', '#c2533c', '#6f9a54', '#8a5f8f', '#e0c9a0']
  for (let i = 0; i < 6; i++) {
    const [u, v] = [-7 + i * 2.5, 22.2]
    const y = at(u, v)
    const face = (x: number, up: number): Point => [u + x, y + up, v - 0.035]
    beam(k, 'planks', [u - 1.15, y + 0.9, v + 0.03], [u + 1.15, y + 0.9, v + 0.03], 0.04, 1.3, '#8f7a5e')
    beam(k, 'painted', [u - 1.15, y + 0.9, v], [u + 1.15, y + 0.9, v], 0.04, 1.3, colours[i])
    const facing = (x: number, up: number): Point => face(-x, up)
    const blot = (colour: string, x: number, up: number, w: number, h: number, turn = 0) => disc(k, 'painted', (a, b) => { const p = facing(a, b); return [p[0], p[1], p[2] - 0.004] }, [x, up], [w, h], colour, { turn, sides: whole ? 14 : 8 })
    const other = (n: number) => colours[(i + n) % 6]
    if (i % 3 === 0) { // a sunflower
      for (let p = 0; p < 9; p++) blot('#eab63a', Math.cos(p * 0.698) * 0.3, 1.1 + Math.sin(p * 0.698) * 0.3, 0.15, 0.06, p * 0.698)
      blot('#5a3a26', 0, 1.1, 0.19, 0.19)
      blot('#4f7d3e', 0, 0.52, 0.03, 0.24)
      blot('#4f7d3e', 0.2, 0.5, 0.18, 0.06, 0.5)
    } else if (i % 3 === 1) { // a hen
      blot('#f0e6d2', 0, 0.85, 0.42, 0.28)
      blot('#f0e6d2', 0.36, 1.13, 0.13, 0.15)
      blot('#f0e6d2', -0.42, 1.05, 0.12, 0.25, 0.5)
      blot('#c2402f', 0.37, 1.29, 0.1, 0.05)
      blot('#d98a2c', 0.53, 1.12, 0.07, 0.03)
      blot('#2b2726', 0.39, 1.15, 0.022, 0.022)
      blot(other(2), -0.05, 0.86, 0.2, 0.12, -0.3)
    } else for (let p = 0; p < 5; p++) blot(other(p + 1), -0.8 + p * 0.4, 0.78 + (p % 2) * 0.24, 0.2, 0.2 + (p % 3) * 0.06)
    for (const x of [-1.15, 1.15]) beam(k, 'wood', [u + x, y - 0.2, v + 0.06], [u + x, y + 1.62, v + 0.06], 0.09, 0.09, RAIL)
  }
}

/** Old tyres with herbs in them, and churns by the barn. */
function oddments(work: Work) {
  const { at, to, whole, detail, k } = work
  const clay = new Clay(whole ? 1 : 0.6)
  for (const [u, v, n] of [[-3.4, -7.2, 2], [-4.7, -7.9, 1], [-2.8, -19.4, 2], [15.4, -3.4, 1], [-20.4, 9.6, 2]].slice(0, detail.shadows ? 5 : 2)) {
    for (let i = 0; i < n; i++) {
      const y = at(u, v) + i * 0.2
      clay.tube('plain', Array.from({ length: 13 }, (_, j) => [u + Math.sin(j * Math.PI / 6) * 0.26, y + 0.1, v + Math.cos(j * Math.PI / 6) * 0.26, 0.11, 0.1] as const), '#2d2b2b', 7, 14)
    }
    clay.turned('plain', [u, v], [[0.24, at(u, v) + n * 0.2 - 0.05], [0, at(u, v) + n * 0.2 - 0.02]], '#3d2f26', 9)
  }
  churn(clay, [-1.9, at(-2, -19), -18.7])
  churn(clay, [-2.5, at(-2, -7), -6.6])
  clay.raise(to, 'own tyres', detail.shadows ? {} : { casts: false })
  k.group = 'own oddments'
  for (const [u, v, up, turn] of [[-4.4, -16.8, 0, 1.4], [-4.3, -18, 0, 1.6], [-4.35, -17.4, 0.385, 1.5]]) bale(k, [u, at(u, v) + up, v], turn, whole)
}

/** Specks of dust and pollen that hang over the yard with the sun in them. */
function motes({ to, at, whole, detail }: Work) {
  if (!whole) return
  const random = chance(99)
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), Array.from({ length: detail.corners ? 420 : 240 }, () => {
    const [u, v] = [-22 + random() * 40, -20 + random() * 38]
    return { at: [u, at(u, v) + 0.3 + random() ** 1.6 * 4.5, v] as const, size: 0.018 + random() * 0.03 }
  }), { name: 'own motes', frame: 'building', finish: LOOSE.dust })
}

export function yard(work: Work) {
  motes(work)
  henHouse(work)
  breakfast(work)
  gate(work)
  panels(work)
  oddments(work)
  const { k, at, whole } = work
  // the fence between the yard and the lane, patched
  k.group = 'own lane fence'
  const line = (v: number): Spot => [laneAt(v) + 3.1, v]
  railed(k, [line(-26), line(8.9)], at, { high: 1.05, rails: whole ? 3 : 2, every: whole ? 2.3 : 3.2, colour: '#8a745c' })
  railed(k, [line(13.1), line(21.5), [-9, 22.2]], at, { high: 1.05, rails: whole ? 3 : 2, every: whole ? 2.3 : 3.2, colour: '#8a745c' })
}
