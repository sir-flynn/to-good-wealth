import type { Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { figure, HAIRS, SKINS } from './Figure'
import { inland } from './land'
import { onRow, QUAY, ROW, SOUTH_ROW, SQUARE, towards } from './measures'
import { type At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'
import { raiseUpside } from './upside'

// Small boats on their buoys: wooden rowing boats of this coast, pointed at both ends, a few white motor boats, two sailing yachts and a launch.
// Each is drawn about its own middle with its bow to x, and floats at nought.

const [WHITE, WOOD, DARK, MAHOGANY] = ['#ebe7dc', '#a87a4c', '#5d4128', '#7d3d22']

/** A hull between two ends. `half` and `sheer` say how wide and high it is at each share of its length, and `rake` how far its bow leans out. */
function shell(s: Solid, long: number, half: (t: number) => number, sheer: (t: number) => number, { colour = WHITE, edge, rake = 0.4, steps, inner = WOOD, stern = false, finish = 'enamel' }: { colour?: string; edge: string; rake?: number; steps: number; inner?: string; stern?: boolean; finish?: string }) {
  const at = (t: number, k: number, way: number, off = 0): At => [(t - 0.5) * long + (stern ? 0 : -rake * (1 - t) ** 4 * k) + rake * t ** 4 * k, -0.25 + (sheer(t) + 0.25) * k, way * Math.max(0, half(t) * (0.66 + 0.34 * k ** 0.7) - off)]
  for (const way of [1, -1]) {
    const flip = way < 0
    s.skin(finish, steps, 2, (t, k) => at(t, k * 0.8, way), colour, { flip, metres: (t, k) => [t * long, k] })
    s.skin('enamel', steps, 1, (t, k) => at(t, 0.8 + 0.2 * k, way), edge, { flip })
    s.skin('enamel', steps, 1, (t, k) => { const [x, y, z] = at(t, 1, way, 0.09 * k); return [x, y + 0.015, z] }, DARK, { flip })
    s.skin('teak', steps, 1, (t, k) => { const [x, y, z] = at(t, 1 - k * 0.55, way, 0.09 + 0.1 * k); return [x, y, z] }, inner, { flip: !flip })
  }
  s.skin('teak', steps, 1, (t, k) => { const [x, y, z] = at(t, 0.45, 1, 0.16); return [x, y, z * (1 - 2 * k)] }, inner, { metres: (t, k) => [t * long, k * 1.6] })
  if (stern) s.face(finish, [at(0, 0, -1), at(0, 0, 1), at(0, 0.5, 1), at(0, 1, 1), at(0, 1, -1), at(0, 0.5, -1)], colour)
  return at
}

function gozzo(edge: string, cover: string | null, fine: boolean) {
  const s = new Solid(fine ? 6 : 3)
  const half = (t: number) => 0.95 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6
  const at = shell(s, 5.2, half, (t) => 0.6 + 0.62 * (2 * t - 1) ** 4 + 0.08 * t, { edge, steps: fine ? 12 : 6, rake: 0.18 })
  for (const t of [0.28, 0.5, 0.7]) { const [x, , z] = at(t, 0.8, 1, 0.1); s.box('teak', [x - 0.13, 0.44, -z], [x + 0.13, 0.48, z], WOOD) }
  s.pipe('enamel', [[2.62, 0.5, 0], [2.72, 1.5, 0]], 0.05, edge, 5)
  if (cover) { // a cloth tied over her
    const n = fine ? 8 : 4
    s.skin('linen', n, 4, (a, b) => { const t = 0.1 + a * 0.62; const [x, y, z] = at(t, 1, 1, -0.03); const c = b * 2 - 1; return [x, y + 0.03 + 0.3 * (1 - c * c), -z * c] }, cover, { flip: false })
  } else if (fine) for (const way of [1, -1]) s.pipe('teak', [[-1.9, 0.52, way * 0.3], [1.5, 0.56, way * 0.42]], 0.03, WOOD, 4)
  return s
}

function motorboat(long: number, fine: boolean) {
  const s = new Solid(fine ? 6 : 3)
  const half = (t: number) => long * 0.155 * (0.86 + 0.14 * smooth(0, 0.3, t)) * Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.2)
  shell(s, long, half, (t) => 0.82 + 0.5 * smooth(0.2, 1, t), { edge: '#2c4762', steps: fine ? 14 : 7, rake: 0.8, stern: true, inner: '#ddd6c6' })
  const w = long * 0.12
  s.prism('enamel', [[-long * 0.02, -w], [long * 0.2, -w * 0.9], [long * 0.34, -w * 0.3], [long * 0.34, w * 0.3], [long * 0.2, w * 0.9], [-long * 0.02, w]], 0.5, 1.42, WHITE)
  // the screen leans back over the wheel
  const pane = (a: At, b: At, c: At, d: At) => s.face('cabin', [a, b, c, d], '#2c343a')
  pane([long * 0.17, 1.42, -w * 0.5], [long * 0.17, 1.42, w * 0.5], [long * 0.1, 1.95, w * 0.5], [long * 0.1, 1.95, -w * 0.5])
  pane([long * 0.17, 1.42, w * 0.5], [-long * 0.02, 1.42, w * 0.92], [-long * 0.03, 1.9, w * 0.86], [long * 0.1, 1.95, w * 0.5])
  pane([-long * 0.02, 1.42, -w * 0.92], [long * 0.17, 1.42, -w * 0.5], [long * 0.1, 1.95, -w * 0.5], [-long * 0.03, 1.9, -w * 0.86])
  s.box('linen', [-long * 0.4, 0.55, -w * 0.86], [-long * 0.28, 1.05, w * 0.86], '#e6dfd0')
  s.box('linen', [-long * 0.14, 0.55, -w * 0.7], [-long * 0.07, 1.25, w * 0.7], '#e6dfd0')
  s.box('enamel', [-long * 0.53, 0.2, -0.24], [-long * 0.47, 1.25, 0.24], '#2a2c30')
  return s
}

/** A sloop of 14 m with her sail furled along the boom. */
function sloop(colour: string, fine: boolean) {
  const s = new Solid(fine ? 7 : 4)
  const long = 14
  const half = (t: number) => 1.95 * (0.62 + 0.38 * smooth(0, 0.4, t)) * Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 1.9)
  const sheer = (t: number) => 1.05 + 0.32 * smooth(0.3, 1, t)
  shell(s, long, half, sheer, { colour, edge: colour === WHITE ? '#a8875a' : WHITE, steps: fine ? 18 : 8, rake: 1.1, stern: true })
  s.skin('teak', 10, 1, (t, k) => [(t - 0.5) * long + 1.1 * t ** 4, sheer(t) - 0.02, half(t) * 0.97 * (1 - 2 * k)], '#b98d5f', { metres: (t, k) => [t * long, k * 3] })
  s.prism('enamel', [[-2, -1.05], [2.6, -0.85], [3.5, -0.4], [3.5, 0.4], [2.6, 0.85], [-2, 1.05]], 1.05, 1.62, WHITE)
  for (const z of [-1.06, 1.06]) s.face('cabin', z < 0 ? [[2.3, 1.25, z * 0.84], [-1.7, 1.25, z], [-1.7, 1.48, z], [2.3, 1.48, z * 0.84]] : [[-1.7, 1.25, z], [2.3, 1.25, z * 0.84], [2.3, 1.48, z * 0.84], [-1.7, 1.48, z]], '#20262b')
  s.pipe('enamel', [[1.6, 1, 0], [1.5, 18, 0]], [0.1, 0.065], '#d9d6cc', fine ? 7 : 4)
  s.pipe('linen', [[1.45, 2.5, 0], [-0.5, 2.62, 0], [-3.9, 2.42, 0]], [0.2, 0.11], '#dcd5c4', fine ? 7 : 4)
  for (const z of [-0.95, 0.95]) s.pipe('enamel', [[1.55, 10.2, 0], [1.55, 10.2, z]], 0.035, '#d9d6cc', 3)
  const wires: At[][] = [[[1.5, 17.8, 0], [8, 1.5, 0]], [[1.5, 17.8, 0], [-6.9, 1.15, 0]], ...[-1, 1].map((w): At[] => [[1.5, 17.5, 0], [1.55, 10.2, w * 0.95], [1.3, 1.15, w * 1.85]])]
  for (const wire of wires) s.pipe('enamel', wire, 0.03, '#c3c6c6', 3)
  return s
}

/** A varnished launch. */
function launch(fine: boolean) {
  const s = new Solid(fine ? 6 : 3)
  const half = (t: number) => 1.2 * (0.8 + 0.2 * smooth(0, 0.4, t)) * Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.5)
  shell(s, 8.2, half, (t) => 0.74 + 0.3 * smooth(0.2, 1, t), { colour: MAHOGANY, edge: MAHOGANY, steps: fine ? 14 : 7, rake: 0.7, stern: true, finish: 'varnish' })
  s.skin('varnish', 8, 1, (t, k) => { const a = 0.56 + t * 0.43; return [(a - 0.5) * 8.2 + 0.7 * a ** 4, 0.8 + 0.3 * smooth(0.2, 1, a) * 0.95, half(a) * 0.95 * (1 - 2 * k)] }, MAHOGANY, { metres: (t, k) => [t * 4, k * 2] })
  s.box('linen', [-3.9, 0.5, -0.85], [-2.4, 0.84, 0.85], '#e2d3bd')
  for (const x of [-1.9, -0.4]) s.box('linen', [x, 0.4, -0.8], [x + 0.35, 1.05, 0.8], '#e2d3bd')
  s.face('cabin', [[0.7, 0.95, -0.85], [0.7, 0.95, 0.85], [0.35, 1.4, 0.75], [0.35, 1.4, -0.75]], '#3a464c')
  return s
}

interface Moored { at: Spot; bearing: number; kind: 'gozzo' | 'motor' | 'big'; variant: number }

/** Boats in loose rows along both sides, with clear water in the middle for whoever comes and goes. */
function moorings(whole: boolean): Moored[] {
  const random = chance(404)
  const all: Moored[] = []
  const put = (at: Spot, wind: number, small = false) => {
    if (inland(...at) > -4.5) return
    // where somebody arrives, and wherever a hand may turn them about the yacht, the water is clear
    const [u, v] = at
    if (Math.hypot(u, v) < 44 || Math.hypot(u - 27, v - 23) < 30) return
    const n = random()
    all.push({ at: [u + (random() - 0.5) * 2.4, v + (random() - 0.5) * 2], bearing: wind + (random() - 0.5) * 34, kind: small || n < 0.68 ? 'gozzo' : n < 0.9 ? 'motor' : 'big', variant: Math.floor(random() * 4) })
  }
  for (const [row, out] of [[0, 8.5], [1, 17]] as const) for (let b = ROW.from + 1.6 + row * 1.2; b < ROW.to - 3; b += 2.55) put(onRow(b, ROW.deep + out), 62)
  const [way, off] = [towards(SOUTH_ROW.way), towards(SOUTH_ROW.way - 90)]
  for (const out of [8, 16]) for (let s = 8; s < 66; s += 8) put([SOUTH_ROW.from[0] + way[0] * s + off[0] * (SOUTH_ROW.deep + out), SOUTH_ROW.from[1] + way[1] * s + off[1] * (SOUTH_ROW.deep + out)], 70)
  for (let v = -50; v < -22; v += 7.5) put([SQUARE.east + 11, v], 75, true)
  return whole ? all : all.filter((_, i) => i % 4 === 1)
}

export function boats(work: Work) {
  const { to, detail, whole } = work
  const fine = detail.mouldings
  const edges = [['#2f5f86', null], ['#a8392c', '#3f6a8c'], ['#2f6b4d', null], ['#c79a3a', '#b7a47c']] as const
  const spots = moorings(whole)
  const stands = (chosen: readonly { at: Spot; bearing: number }[]): Stand[] => chosen.map(({ at: [u, v], bearing }) => ({ at: [u, 0, v], turn: -(bearing - 90) * Math.PI / 180 }))
  const lay = (name: string, make: (fine: boolean) => Solid, chosen: readonly { at: Spot; bearing: number }[]) => {
    if (!chosen.length) return
    make(fine).raiseCrowd(to, `own ${name}`, stands(chosen), { casts: true, receives: true })
    raiseUpside(make(false), to, name, stands(chosen), ['cabin', 'teak'])
  }
  edges.forEach(([edge, cover], i) => lay(`rowing boats ${i}`, (f) => gozzo(edge, cover, f), spots.filter(({ kind, variant }) => kind === 'gozzo' && variant === i)))
  lay('motor boats', (f) => motorboat(7.2, f), spots.filter(({ kind }) => kind === 'motor'))
  lay('larger motor boats', (f) => motorboat(9.4, f), spots.filter(({ kind }) => kind === 'big'))
  lay('sloop', (f) => sloop(WHITE, f), [{ at: [-82, -45], bearing: 66 }])
  lay('dark sloop', (f) => sloop('#22344a', f), [{ at: [-72, -2], bearing: 58 }])
  lay('launch', launch, [{ at: [-34, -47], bearing: 82 }])
  // three drawn up where the square goes down to the water
  const drawn = [[-111.6, -47.6, 74], [-112.2, -51.2, 82], [-112, -24.5, 93]] as const
  drawn.forEach(([u, v, b], i) => gozzo(edges[i][0], null, fine).raiseCrowd(to, `own boats ashore ${i}`, [{ at: [u, QUAY + 0.34, v], turn: -(b - 90) * Math.PI / 180 }], { casts: true, receives: true }))
  // buoys at their bows, orange and white
  const buoy = (colour: string) => {
    const s = new Solid(4)
    s.ball('enamel', [0, 0.1, 0], [0.27, 0.27, 0.27], colour, fine ? 9 : 5)
    return s
  }
  for (const [n, colour] of [[0, '#dc6a2a'], [1, '#ece8de']] as const) {
    buoy(colour).raiseCrowd(to, `own buoys ${n}`, spots.filter((_, i) => i % 2 === n).map(({ at: [u, v], bearing }) => { const [a, b] = towards(bearing); return { at: [u + a * 6.4, 0, v + b * 6.4] } }))
  }
  // a fisherman at his oars, and somebody in the launch
  const sides = whole ? 7 : 4
  for (const [i, [at, turn]] of ([[[-32.9, 0.42, -46.6], 1.1]] as const).entries()) to.crowd(to.shape(`afloat ${i}`, () => figure('hold', { skin: SKINS[1], hair: HAIRS[4], top: '#dfe3e2', legs: '#39455a', long: true, hat: '#d9c08a', sides })), [{ at, turn }], { name: 'own people afloat', frame: 'building', finish: 'skin', casts: true })
}
