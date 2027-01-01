import { Color, CylinderGeometry } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'
import { oval, rect } from '../curves'
import { facing, standing } from './draw'
import { LET_IN, type Light, shining } from './field'
import { bend, byJet, RUNWAY, taxiway } from './measures'
import { spot } from './terminal'

const [CONCRETE, TAR, YELLOW, PAINT, RUBBER] = ['#b4b1a8', '#5a5b5c', '#d9a62e', '#d5d5d0', '#8a8883']
const WIDE = 23

/** A line with spots no further apart than so many metres. */
const evenly = (line: readonly Spot[], step: number): Spot[] => line.flatMap((here, i) => {
  const next = line[i + 1]
  if (!next) return [here]
  const n = Math.max(1, Math.ceil(Math.hypot(next[0] - here[0], next[1] - here[1]) / step))
  return Array.from({ length: n }, (_, j): Spot => [here[0] + (next[0] - here[0]) * j / n, here[1] + (next[1] - here[1]) * j / n])
})
/** The way a wheel takes from the line before the hangars to a stand of theirs. */
const turnIn = (u: number, side = 0) => [...bend([u + 32 + side, 34 + side], [u + side, 34 + side], [u + side, 12]), [u + side, -4] as Spot]
/** And the way to where the jet waits: off the taxiway, along the apron, and round to her wheel. */
const arrival = (steps: number): Spot[] => [...bend([-112, 82], [-74, 76], [-52, 44], steps), ...bend([-52, 44], [-38, 24], byJet(0, 11.8), steps).slice(1), byJet(0, 0)]

/** A strip of paint along a line, drawn wider than it is so that it can fade softly into the ground. */
function strip({ k }: Work, line: readonly Spot[], wide: number, colour: string, y = 0.012, finish = 'marking', pad = 0.5) {
  const half = wide / 2
  const edge = finish === 'marking' ? (half + pad) / half : half
  const reach = finish === 'marking' ? half + pad : half
  const [left, right] = [offset(line, reach, false), offset(line, -reach, false)]
  let run = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const on = run + Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])
    const [a, b, c, d] = [right[i], right[i + 1], left[i + 1], left[i]]
    const corners = [[a, [-edge, run]], [b, [-edge, on]], [c, [edge, on]], [d, [edge, run]]] as const
    const up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0
    const [p, q, r, s] = up ? corners : corners.toReversed()
    const at = ([u, v]: Spot) => [u, y, v] as const
    k.quad(finish, at(p[0]), at(q[0]), at(r[0]), at(s[0]), colour, [p[1], q[1], r[1], s[1]])
    run = on
  }
}

/** The ground that is paved: the apron before the hangars and round the terminal, the taxiway and the runway. */
function paved(work: Work) {
  const { k, whole } = work
  k.group = 'own apron'
  const front = Array.from({ length: 27 }, (_, i): Spot => spot(-54 + i * 108 / 26, -12))
  k.cap('apron', rect(-700, -5, -62, 50), 0, CONCRETE)
  k.cap('apron', rect(-62, -5, 122, 66), 0, CONCRETE)
  k.cap('apron', [[-19, -4], [-19, -74], ...front, [122, 26], [122, -4]].filter(([u, v]) => u < 110 || v > 20) as Spot[], 0, CONCRETE)
  const taxi = evenly(taxiway(whole ? 16 : 8), 60)
  strip(work, taxi, WIDE, TAR, -0.01, 'tarmac')
  for (const u of [-330, -560]) k.cap('tarmac', rect(u - 14, 49, u + 14, 68), -0.005, TAR)
  k.cap('tarmac', oval([-72, 76], 21, 30, 0, 360, 24).slice(1).map(([u, v]): Spot => [u, Math.max(50, v)]), -0.005, TAR)
  const { a, b, wide } = RUNWAY
  strip(work, [a, b], wide, '#515355', 0.05, 'tarmac')

  k.group = 'own markings'
  for (const side of [-1, 1]) strip(work, offset(taxi, side * (WIDE / 2 - 0.9), false), 0.15, YELLOW)
  strip(work, taxi, 0.2, YELLOW)
  // the lines that lead to the stands swing in from one that runs before the hangars
  strip(work, evenly([[-700, 34], [96, 34]], 60), 0.15, YELLOW)
  strip(work, arrival(whole ? 14 : 7), 0.15, YELLOW)
  for (const u of [-70, -175, -280, -430, -525, -620]) strip(work, turnIn(u), 0.15, YELLOW)
  strip(work, [byJet(-1.2, 11.8), byJet(1.2, 11.8)], 0.15, YELLOW) // where the nose wheel stops
  for (const u of [-70, -175, -280]) for (const side of [-2.1, 2.1]) strip(work, turnIn(u, side), 0.5, RUBBER, 0.008, 'marking', 1.2)
  for (const side of [-2.1, 2.1]) strip(work, offset(arrival(whole ? 14 : 7), side, false), 0.45, RUBBER, 0.008, 'marking', 1.3)
  // where vans may stand: a white box, hatched, by the wall of the hangar
  const box = rect(-17.2, -40, -13.4, -12)
  box.forEach((corner, i) => strip(work, [corner, box[(i + 1) % 4]], 0.14, PAINT))
  for (let v = -38; v < -13; v += 3.2) strip(work, [[-17, v], [-13.6, v + 2.4]], 0.14, PAINT)
  // drains, and the covers of whatever runs below
  for (const [p, q] of [[[-320, 46], [-64, 46]], [[40, 60], [120, 60]]] as [Spot, Spot][]) strip(work, [p, q], 0.16, '#6e6d69', 0.01, 'marking', 0.3)
  for (const [u, v] of [[13, 41], [2, 29.5], [24, 23], [-12, 38], [-34, 22], [44, 36], [-60, 17]] as const) {
    const ring = Array.from({ length: 16 }, (_, i): Spot => [u + Math.sin(i / 8 * Math.PI) * 0.36, v + Math.cos(i / 8 * Math.PI) * 0.36])
    k.cap('steel', ring, 0.014, '#6d6f70')
    k.cap('lead', ring.map(([a, b]): Spot => [u + (a - u) * 0.82, v + (b - v) * 0.82]), 0.018, '#55575a')
  }
  // the way for those on foot, from the doors of the terminal to the jet
  const walk = [spot(0, 7), byJet(8, 9)]
  const [du, dv] = [walk[1][0] - walk[0][0], walk[1][1] - walk[0][1]]
  const long = Math.hypot(du, dv)
  for (const side of [-1, 1]) strip(work, walk.map(([u, v]): Spot => [u - dv / long * 1.1 * side, v + du / long * 1.1 * side]), 0.12, PAINT)
  const along = (t: number, out = 0): Spot => [a[0] + (b[0] - a[0]) * t - out * 0.47, a[1] + (b[1] - a[1]) * t + out * 0.883]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const on = (from: number, to: number, out: number, width: number) => strip(work, [along(from / length, out), along(to / length, out)], width, PAINT, 0.09)
  for (let s = 120; s < length - 120; s += 60) on(s, s + 30, 0, 0.9)
  for (const end of [14, length - 44]) for (let n = 0; n < 12; n++) on(end, end + 30, (n < 6 ? -1 : 1) * (3 + (n % 6) * 3.4), 1.8)
  for (const end of [330, length - 375]) for (const side of [-1, 1]) on(end, end + 45, side * 10, 9)
  for (const side of [-1, 1]) on(0, length, side * 22, 0.9)
}

/** Lamps along the taxiway and the runway, and the tall masts with floodlights round the apron. */
function lamps(work: Work) {
  const { k, to, whole } = work
  const taxi = evenly(taxiway(), 15)
  const stub = to.shape('stub of a lamp', () => fromGeometry(new CylinderGeometry(0.05, 0.07, 0.34, 6, 1, true).translate(0, 0.17, 0), ['position', 'normal']))
  const places = [-1, 1].flatMap((side) => offset(taxi, side * (WIDE / 2 + 1.3), false)).concat(Array.from({ length: 11 }, (_, i): Spot => [-64 + i * 17, 67.4])).filter(([u, v]) => v < 560 && u > -700)
  const near = places.filter(([u, v]) => Math.hypot(u, v) < 260)
  to.crowd(stub, near.map(([u, v]) => ({ at: [u, -0.1, v], colour: new Color('#c9a53a') })), { name: 'own lamp stubs', frame: 'building', finish: 'cloth' })
  const lights: Light[] = places.filter((_, i) => whole || i % 2).map(([u, v]) => ({ at: [u, 0.36, v], size: Math.hypot(u, v) < 260 ? 0.1 : 0.16, colour: '#2f6bff', glow: 7 }))
  for (const [u, v] of LET_IN) lights.push({ at: [u, 0.03, v], size: 0.09, colour: '#2f6bff', glow: 8 })
  const { a, b } = RUNWAY
  const [p, q] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(p, q)
  const by = (s: number, side: number, y: number, size: number, colour: string) => lights.push({ at: [a[0] + p * s / long - side * q / long, y, a[1] + q * s / long + side * p / long], size, colour, glow: 8 })
  for (let s = 0; s <= long; s += whole ? 30 : s > 600 && s < 1020 ? 60 : 120) for (const side of [-1, 1]) by(s, side * 24.5, 0.4, 0.17, '#ffe2a8')
  for (const [end, way] of [[0, -1], [long, 1]] as const) for (let n = 1; n < 9; n += whole ? 1 : 2) for (const side of [-2, 0, 2]) by(end + way * n * 30, side, 1.2, 0.3, '#fff0d0') // those that lead an aircraft in
  shining(work, 'field lights', lights)
  k.group = 'own masts'
  for (const [u, v, way] of [[112, 60, 285], [-58, 55, 20], [-178, 46, 330], [-300, 46, 330], [-470, 46, 330], [20, -70, 130]] as const) {
    const pen = standing(k, [u, v], 0, facing(way))
    pen.turned('steel', [0, 0, 0], [0, 19, 0], [[0.34, 0], [0.34, 0.1], [0.19, 0.14], [0.1, 18]], '#a7acb0', 10)
    pen.box('steel', [-1.5, 17.8, -0.1], [1.5, 17.95, 0.1], '#8f9498', '')
    for (const x of [-1.2, -0.4, 0.4, 1.2]) {
      const head = pen.within(x, 18.1, 0.14, 0, 0.5)
      head.box('iron', [-0.32, -0.2, -0.12], [0.32, 0.26, 0.1], '#5d6266', '')
      head.box('inside', [-0.27, -0.15, 0.1], [0.27, 0.21, 0.115], '#e8ecee', '')
    }
  }
}
export function apron(work: Work) {
  paved(work)
  lamps(work)
}
