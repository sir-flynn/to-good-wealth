import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { offset, type Profile } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { type Gap, Mason, pointed, square, tone, walls } from './mason'
import { C, EAVES, HALF_U, HALF_V, HALL, HIGH_TERRACES, LOW_TERRACES, LOWER, PLATFORM, PORCH, SPIRE, TIP, TOWER, UPPER, UPPER_HALF, UPPER_PORCH } from './measures'

const OUT: Point = [0, 0, 0]

/** A storey with a porch in the middle of each side, and a hall before the east one if it has one, clockwise from its north-west corner. */
function crossed(u: number, v: number, { half: p, out }: { half: number; out: number }, hall?: { half: number; out: number }): Spot[] {
  const east: Spot[] = hall
    ? [[u, -hall.half], [u + hall.out, -hall.half], [u + hall.out, -p], [u + hall.out + out, -p], [u + hall.out + out, p], [u + hall.out, p], [u + hall.out, hall.half], [u, hall.half]]
    : [[u, -p], [u + out, -p], [u + out, p], [u, p]]
  return [[-u, -v], [-p, -v], [-p, -v - out], [p, -v - out], [p, -v], [u, -v], ...east, [u, v], [p, v], [p, v + out], [-p, v + out], [-p, v], [-u, v], [-u, p], [-u - out, p], [-u - out, -p], [-u, -p]]
}
/** Which sides of such an outline are the fronts of its porches. */
const frontsOf = (ring: readonly Spot[], { half, out }: { half: number; out: number }) => ring.flatMap(([a, b], i) => {
  const [c, d] = ring[(i + 1) % ring.length]
  const middle = Math.abs(a + c) < 1e-6 || Math.abs(b + d) < 1e-6
  return middle && Math.abs(Math.hypot(c - a, d - b) - half * 2) < 1e-6 && out > 0 ? [i] : []
})

/** The edge of a flame gable: a pointed arch that breaks into tongues, each of which curls up and outwards. */
function flames(s: number, half: number, foot: number, top: number, tongues: number): Spot[] {
  const side: Spot[] = []
  const on = (t: number): Spot => [half * (1 - t ** 1.75), foot + (top - foot) * 0.8 * (1 - (1 - t) ** 1.25)]
  const reach = (top - foot) * 0.17
  for (let i = 0; i < tongues; i++) { // each leaves the arch outwards, swells, and turns up to a point
    const [a, b] = [on((i + 0.06) / tongues), on((i + 0.94) / tongues)]
    const lean = 1 - 0.55 * i / tongues
    side.push([a[0], a[1]], [a[0] + reach * 0.5 * lean, a[1] + reach * 0.16], [a[0] + reach * 0.78 * lean, a[1] + reach * 0.62], [a[0] + reach * 0.66 * lean, a[1] + reach * 1.5], [a[0] + reach * 0.3 * lean, a[1] + reach * 0.98], [b[0] + reach * 0.04, b[1]])
  }
  const [peak, tall] = [half * 0.12, top - foot]
  side.push([peak, foot + tall * 0.83])
  return [...side.map(([a, y]): Spot => [s + a, y]), [s, top], ...side.reverse().map(([a, y]): Spot => [s - a, y])]
}

interface Door { s: number; half: number; foot: number; top: number; /** How high over the arch its gable rises. */ gable: number; deep: number }
/** A way in under a flame gable, between pilasters, all of it in stucco that the rain has blackened. */
function doorway(m: Mason, W: Wall, { s, half, foot, top, gable, deep }: Door, fine: boolean, black = true) {
  const k = half / 1.8
  const frame = half + 1.5 * k
  const head = top + 0.35 * k
  const arch = pointed(s, half, foot, top, fine ? 7 : 4)
  const back = deep ? -0.02 : 0.05 // a blind one is only painted black
  m.plate('stuccoed', W, [[s - frame, foot], [s + frame, foot], [s + frame, head], [s - frame, head]], back, 0.34 * k, C.stucco, { hole: arch, inside: '#7d5a44', open: true })
  // the arch is drawn twice more, each time a little smaller, and nearer to whoever stands before it
  if (fine) m.plate('stuccoed', W, pointed(s, half + 0.5 * k, foot, top + 0.75 * k, 7), 0.3 * k, 0.56 * k, '#a8957d', { hole: pointed(s, half + 0.14 * k, foot, top + 0.18 * k, 7), open: true })
  for (const side of [-1, 1]) {
    const [a, b] = [s + side * (half + 0.62 * k), s + side * frame].sort((p, q) => p - q)
    m.block('stuccoed', W, a, b, foot, head, 0.3 * k, 0.62 * k, C.stucco)
    m.block('stuccoed', W, a - 0.12 * k, b + 0.12 * k, foot, foot + 0.7 * k, 0.3 * k, 0.78 * k, '#8f7a63')
    m.block('stuccoed', W, a - 0.16 * k, b + 0.16 * k, head - 0.5 * k, head + 0.12 * k, 0.3 * k, 0.82 * k, '#b59a7c')
  }
  const line = flames(s, frame + 0.1 * k, head - 0.02, top + gable, fine ? 4 : 3)
  m.plate('stuccoed', W, line, 0.06 * k, (fine ? 0.5 : 0.35) * k, fine ? C.worn : '#b09478', { edge: '#5b5046' })
  if (fine) { // a second arch within the gable, and the seated figure that is worn to a lump in it
    m.plate('stuccoed', W, pointed(s, frame * 0.66, head + 0.1 * k, top + gable * 0.66, 6), 0.46 * k, 0.72 * k, '#b39a7e', { hole: pointed(s, frame * 0.46, head + 0.1 * k, top + gable * 0.5, 6), open: true })
    m.plate('stuccoed', W, pointed(s, frame * 0.2, head + 0.1 * k, top + gable * 0.36, 4), 0.46 * k, 0.62 * k, '#9a8872')
  }
  // what one sees through it
  if (black) m.quad('plain', W.at(s + half, foot, back), W.at(s - half, foot, back), W.at(s - half, top, back), W.at(s + half, top, back), C.black)
}

/** The larger gable that stands behind the first: two edges, one within the other, and a lotus in the middle. */
function backGable(m: Mason, W: Wall, s: number, half: number, foot: number, top: number, out: number, fine: boolean) {
  m.plate('stuccoed', W, flames(s, half, foot, top, fine ? 5 : 3), out - 0.8, out, fine ? '#9a7c62' : '#b39a7e', { edge: '#5b5046' })
  if (!fine) return
  m.plate('stuccoed', W, pointed(s, half * 0.84, foot, foot + (top - foot) * 0.76, 7), out - 0.1, out + 0.2, '#b2957a', { hole: pointed(s, half * 0.68, foot, foot + (top - foot) * 0.62, 7), edge: '#6e5f52', open: true })
  m.plate('stuccoed', W, pointed(s, half * 0.34, foot, foot + (top - foot) * 0.42, 5), out - 0.1, out + 0.16, '#a88c72', { hole: pointed(s, half * 0.2, foot, foot + (top - foot) * 0.27, 5), edge: '#6e5f52', open: true })
}

/** The passage behind the door of a porch, dark, with somebody in gold sitting at its end. */
function passage(m: Mason, W: Wall, { s, half, foot, top, deep }: Door) {
  const inner = -deep
  const [dim, dark] = ['#4f3428', '#1d1310']
  const fade = (near: string, far: string) => [near, far].map((each) => new Color(each).toArray() as [number, number, number])
  const [a, b] = fade(dim, dark)
  const side = (s0: number, way: number) => m.quad('plain', way > 0 ? W.at(s0, foot, 0) : W.at(s0, foot, inner), way > 0 ? W.at(s0, foot, inner) : W.at(s0, foot, 0), way > 0 ? W.at(s0, top, inner) : W.at(s0, top, 0), way > 0 ? W.at(s0, top, 0) : W.at(s0, top, inner), way > 0 ? [a, b, b, a] : [b, a, a, b])
  side(s + half + 0.3, 1)
  side(s - half - 0.3, -1)
  m.quad('plain', W.at(s + half + 0.3, foot + 0.02, 0.3), W.at(s - half - 0.3, foot + 0.02, 0.3), W.at(s - half - 0.3, foot + 0.02, inner), W.at(s + half + 0.3, foot + 0.02, inner), [a, a, b, b])
  m.quad('plain', W.at(s + half + 0.3, top, inner), W.at(s - half - 0.3, top, inner), W.at(s - half - 0.3, top, 0), W.at(s + half + 0.3, top, 0), dark)
  m.quad('plain', W.at(s + half + 0.3, foot, inner), W.at(s - half - 0.3, foot, inner), W.at(s - half - 0.3, top, inner), W.at(s + half + 0.3, top, inner), dark)
}

const FOOT: Profile = [[0.62, 0], [0.62, 0.34], [0.5, 0.42], [0.5, 0.72], [0.66, 0.84], [0.66, 1], [0.34, 1.16], [0.34, 1.4], [0.46, 1.5], [0.46, 1.62], [0, 1.8]]
const CORNICE: Profile = [[0, 0], [0.16, 0.06], [0.16, 0.26], [0.36, 0.46], [0.36, 0.7], [0.62, 0.95], [0.62, 1.22], [0.78, 1.3], [0.78, 1.6], [0.2, 1.6]]
const PLAIN_FOOT: Profile = [[0.62, 0], [0.62, 1], [0, 1.8]]
const PLAIN_CORNICE: Profile = [[0, 0], [0.62, 1], [0.78, 1.6], [0.2, 1.6]]
const shifted = (profile: Profile, y: number, by = 1): Profile => profile.map(([out, up]) => [out * by, y + up * by])

/** The walls of a storey, with their mouldings, a band of hanging leaves, and pilasters at the corners. */
function storey(m: Mason, ring: readonly Spot[], foot: number, top: number, gaps: ReadonlyMap<number, Gap>, size: number, fine: boolean) {
  const [low, high] = [fine ? FOOT : PLAIN_FOOT, fine ? CORNICE : PLAIN_CORNICE]
  const door = Math.max(0, ...[...gaps.values()].map((gap) => gap.top))
  const [base, band, lip] = [foot + 1.8 * size, top - 2.85 * size, top - 1.6 * size]
  const cut = { gaps }
  m.sweep('brickwork', ring, shifted(low, foot, size), C.brick, { ...cut, dim: low.map(([out]) => 0.66 + out * 0.6) })
  // dark where the foot and the cornice keep the sky off, and light between them
  const lines: [number, number][] = [[base, 0.7], [base + 1.3 * size, 1.04], ...(door > base + 1.4 * size && door < band ? [[door, 1]] as [number, number][] : []), [band, 0.9]]
  m.sweep('torn', ring, lines.map(([y]) => [0, y]), C.brick, { ...cut, dim: lines.map(([, by]) => by) })
  m.sweep('frieze', ring, [[0.06, band], [0.06, lip]], C.brick, { ...cut, dim: [0.96, 0.62] })
  m.sweep('brickwork', ring, shifted(high, lip, size), C.fresh, { dim: high.map(([out], i) => (i === high.length - 1 ? 1.05 : 0.6 + out * 0.62)) })
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % ring.length])
    if (W.length < 3.4 * size) return
    const wide = 1.2 * size
    const spots = [[0, wide], [W.length - wide, W.length]]
    if (fine && !gaps.has(i) && W.length > 12) for (const t of [0.27, 0.73]) spots.push([W.length * t - wide * 0.35, W.length * t + wide * 0.35])
    for (const [s0, s1] of spots) {
      m.block('torn', W, s0, s1, base - 0.1, band + 0.1, 0, 0.16 * size, C.brick)
      if (fine) for (const [y, up] of [[base - 0.05, 0.5], [(base + band) / 2 - 0.3, 0.55], [band - 0.45, 0.5]]) m.block('stuccoed', W, s0, s1, y, y + up * size, 0.1, 0.24 * size, C.stucco)
    }
  })
}

/** A terrace: its wall with a band of small square plaques, once glazed green, and its lip. */
function terrace(m: Mason, ring: readonly Spot[], foot: number, high: number, fine: boolean) {
  const k = high / 3
  const line: Profile = fine ? [[0.3, foot], [0.3, foot + 0.3 * k], [0.12, foot + 0.5 * k], [0.12, foot + 0.75 * k], [0, foot + 0.9 * k], [0, foot + 2.2 * k], [0.2, foot + 2.35 * k], [0.2, foot + 2.55 * k], [0.4, foot + 2.7 * k], [0.4, foot + high], [0, foot + high]]
    : [[0.2, foot], [0, foot + 0.9 * k], [0, foot + 2.3 * k], [0.4, foot + 2.7 * k], [0.4, foot + high], [0, foot + high]]
  m.sweep('brickwork', ring, line, C.brick, { dim: line.map(([out, y], i) => (i === line.length - 1 ? 1 : y < foot + 0.8 * k ? 0.62 + out : 0.84 + out * 0.5)) })
}

const MERLON = { wide: 0.78, every: 1.42, high: 1.15 }
/** One tooth of a battlement: a small gabled block. */
function merlon(fine: boolean) {
  const m = new Mason()
  const [w, h, d] = [MERLON.wide / 2, MERLON.high, 0.24]
  if (!fine) { // its front, its back and its slopes
    for (const s of [1, -1]) {
      m.faces('x', [[-w * s, 0, d * s], [w * s, 0, d * s], [w * s, h * 0.66, d * s], [0, h, d * s], [-w * s, h * 0.66, d * s]], [[0, 1, 2], [0, 2, 4], [4, 2, 3]], [0.72, 0.72, 1, 1.1, 1].map((by) => tone('#ffffff', by)))
      m.quad('x', [w * s, h * 0.66, d * s], [w * s, h * 0.66, -d * s], [0, h, -d * s], [0, h, d * s], '#ffffff')
    }
    return m.shape()
  }
  const W = wall([w, d], [-w, d]) // faces v
  const line: Spot[] = [[0, 0], [w * 2, 0], [w * 2, h * 0.58], [w * 1.62, h * 0.7], [w, h], [w * 0.38, h * 0.7], [0, h * 0.58]]
  m.plate('brickwork', W, line, -d * 2, 0, '#ffffff', { open: true })
  const X = wall([-w, -d], [w, -d])
  m.plate('brickwork', X, line, 0, 0.001, '#ffffff', { open: true })
  return m.shape()
}
/** A battlement along an outline, here and there with a tooth gone. */
function battlement(ring: readonly Spot[], y: number, random: () => number, skip: (u: number, v: number) => boolean = () => false): Stand[] {
  const stands: Stand[] = []
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const W = wall(a, b)
    const n = Math.floor((W.length - 1.2) / MERLON.every)
    for (let k = 0; k <= n; k++) {
      const [u, v] = W.spot(W.length / 2 + (k - n / 2) * MERLON.every, -0.3)
      if (random() < 0.06 || skip(u, v)) continue
      stands.push({ at: [u, y - 0.03, v], turn: Math.atan2(W.facing[0], W.facing[1]), size: [1, 0.9 + random() * 0.16, 1], colour: new Color(random() < 0.35 ? C.fresh : C.brick).multiplyScalar(0.86 + random() * 0.26) })
    }
  })
  return stands
}

/** A turret as stands on every corner: a square shrine with a niche on each side, a bell, rings and a point. A metre high. */
export function turret(fine: boolean) {
  const m = new Mason()
  const [brick, pale] = [C.brick, '#b08a68']
  m.sweep('torn', square(0.17), fine ? [[0.03, 0], [0.03, 0.03], [0, 0.05], [0, 0.24], [0.02, 0.26], [0.035, 0.28], [0.035, 0.3], [-0.02, 0.3], [-0.02, 0.34], [0, 0.36], [-0.05, 0.36], [-0.05, 0.4]] : [[0.02, 0], [0, 0.26], [0.03, 0.3], [-0.02, 0.3], [-0.05, 0.4]], brick)
  for (const W of walls(0.17)) {
    const s = W.length / 2
    if (!fine) {
      m.faces('x', [W.at(s + 0.12, 0.3, 0.02), W.at(s - 0.12, 0.3, 0.02), W.at(s, 0.48, 0.02)], [[0, 1, 2]], pale)
      continue
    }
    m.plate('stuccoed', W, [[s + 0.1, 0.03], [s + 0.11, 0.24], [s + 0.13, 0.33], [s + 0.07, 0.32], [s + 0.06, 0.4], [s, 0.49], [s - 0.06, 0.4], [s - 0.07, 0.32], [s - 0.13, 0.33], [s - 0.11, 0.24], [s - 0.1, 0.03]].reverse().map(([a, y]): Spot => [a, y]), 0, 0.035, pale)
    m.plate('plain', W, pointed(s, 0.045, 0.06, 0.24, 3), 0.03, 0.037, C.dark)
  }
  m.lathe('stuccoed', 0, 0, fine ? [[0.15, 0.38], [0.15, 0.41], [0.115, 0.43], [0.125, 0.47], [0.11, 0.53], [0.075, 0.585], [0.085, 0.6], [0.085, 0.615], [0.06, 0.625], [0.068, 0.65], [0.05, 0.67], [0.056, 0.695], [0.038, 0.715], [0.044, 0.74], [0.026, 0.765], [0.03, 0.79], [0.012, 0.83], [0, 1]] : [[0.15, 0.38], [0.12, 0.5], [0.06, 0.62], [0.05, 0.7], [0.02, 0.8], [0, 1]], pale, fine ? 8 : 6)
  return m.shape()
}

/** The tower: square with rounded shoulders, drawn in by fourteen level ridges, with a flat rib up the middle of each side. */
export function tower(m: Mason, foot: number, top: number, wide: number, head: number, ridges: number, fine: boolean, finish = 'stuccoed', colour: string = C.tower) {
  const high = top - foot
  /** Half its breadth at a share of its height: it swells a little before it draws in. */
  const half = (t: number) => wide + (head - wide) * (t * 0.42 + t ** 2.8 * 0.58) + wide * 0.03 * Math.sin(Math.PI * Math.min(1, t * 2))
  const around = fine ? 9 : 4
  // one side of its plan from corner to corner, redented towards the corners
  const plan = Array.from({ length: around }, (_, i) => {
    const a = (i / around - 0.5) * 2
    const back = Math.abs(a) > 0.99 ? 0.1 : Math.abs(a) > 0.7 ? 0.045 : 0
    return [a * (1 - back * 0.5), 1 - back] as const
  })
  const columns = around * 4
  const rows = ridges * (fine ? 4 : 2) + 1
  const line = Array.from({ length: rows }, (_, i): [number, number] => {
    if (!fine) return [half(i / (rows - 1)) * (i % 2 ? 0.95 : 1.02), foot + high * i / (rows - 1)]
    const [ridge, part] = [Math.floor(i / 4), i % 4]
    const at = Math.min(1, (ridge + [0, 0.12, 0.66, 0.78][part]) / ridges)
    return [half(at) + [-0.16, 0.1, 0.06, -0.2][part] * wide / 5.5, foot + high * at]
  })
  m.net(finish, rows, columns, (i, j) => {
    const [side, [a, b]] = [Math.floor(j / around), plan[j % around]]
    const [r, y] = line[i]
    const t = side * Math.PI / 2
    return [r * (a * Math.cos(t) + b * Math.sin(t)), y, r * (b * Math.cos(t) - a * Math.sin(t))]
  }, colour, { loop: true, metres: (i, j) => [j / around * wide * 2, line[i][1]] })
  const steps = fine ? 12 : 5
  // the ribs, each a strip with sides, and niches one over another on it
  for (let side = 0; side < 4; side++) m.put(OUT, side * Math.PI / 2, 1, () => {
    const rib = (i: number, s: number, out: number): Point => [s * half(i / steps) * 0.34, foot + high * i / steps, half(i / steps) + out]
    const proud = 0.42 * wide / 5.5
    m.net(finish, steps + 1, 2, (i, j) => rib(i, j ? 1 : -1, proud), colour)
    for (const s of [-1, 1]) m.net(finish, steps + 1, 2, (i, j) => rib(i, s, (j === 0) === (s > 0) ? proud : -0.3), colour)
    if (!fine) return
    for (let n = 0; n < 5; n++) {
      const t = 0.06 + n * 0.185
      const [r, y] = [half(t), foot + high * t]
      const lean = (half(t + 0.12) - r) / (high * 0.12)
      const arch = pointed(0, r * 0.18, 0, high * 0.125, 4)
      const out = (up: number) => r + proud + lean * up
      const face = (ring: Spot[], more: number, tint: string) => m.faces(finish, ring.map(([s, up]): Point => [s, y + up, out(up) + more]), ring.slice(2).map((_, i) => [0, ring.length - 1 - i, ring.length - 2 - i]), tint)
      face(arch.map(([s, up]): Spot => [s * 1.5, up * 1.14]).reverse(), 0.12, '#a98a6a')
      face([...arch].reverse(), 0.16, '#4a3327')
    }
  })
}

/** The round spire: a bell, rings that shrink, a lotus bud, and the thin metal at its very tip. */
export function spire(m: Mason, foot: number, top: number, wide: number, rings: number, sides: number, finish = 'stuccoed', colour: string = C.tower) {
  const high = top - foot
  const profile: [number, number][] = [[wide * 1.16, foot], [wide * 1.16, foot + high * 0.05], [wide * 0.95, foot + high * 0.07], [wide, foot + high * 0.13], [wide * 0.86, foot + high * 0.2], [wide * 0.66, foot + high * 0.245]]
  for (let i = 0; i < rings; i++) {
    const [t, next] = [i / rings, (i + 0.55) / rings]
    const r = (at: number) => wide * (0.66 - 0.5 * at ** 0.85)
    profile.push([r(t) * 1.1, foot + high * (0.25 + 0.47 * t)], [r(next) * 1.06, foot + high * (0.25 + 0.47 * next)], [r(next) * 0.84, foot + high * (0.25 + 0.47 * (i + 0.72) / rings)])
  }
  m.lathe(finish, 0, 0, [...profile, [wide * 0.13, foot + high * 0.73], [wide * 0.19, foot + high * 0.78], [wide * 0.1, foot + high * 0.86], [wide * 0.035, foot + high * 0.9]], colour, sides)
  m.lathe('leaf', 0, 0, [[wide * 0.02, foot + high * 0.88], [wide * 0.17, foot + high * 0.885], [wide * 0.08, foot + high * 0.915], [wide * 0.11, foot + high * 0.925], [wide * 0.03, foot + high * 0.95], [0, top]], C.gold, Math.min(sides, 8))
}

/** Steps up to a porch, between two low walls. */
function steps(m: Mason, W: Wall, s: number, half: number, high: number, run: number) {
  const n = 5
  for (let i = 0; i < n; i++) m.block('brickwork', W, s - half, s + half, 0, high * (n - i) / n, -0.2, run * (i + 1) / n, i % 2 ? C.brick : C.fresh)
  for (const side of [-1, 1]) m.block('torn', W, s + side * (half + 0.4) - 0.4, s + side * (half + 0.4) + 0.4, 0, high + 0.25, -0.2, run + 0.2, C.brick)
}

/** The gold Buddha at the end of a passage: sitting, a hand on a knee, a metre high. */
function seated(fine: boolean) {
  const m = new Mason()
  m.shade = 0.32 // it sits in the dark
  m.lathe('leaf', 0, 0, [[0.42, -0.12], [0.44, -0.06], [0.36, 0], [0.4, 0.04], [0, 0.05]], C.gold, fine ? 12 : 7)
  m.limb('leaf', [[-0.38, 0.1, 0.05], [-0.2, 0.11, 0.2], [0, 0.1, 0.24], [0.2, 0.11, 0.2], [0.38, 0.1, 0.05]], [0.05, 0.085, 0.07, 0.085, 0.05], C.gold, fine ? 7 : 4)
  m.limb('leaf', [[0, 0.08, 0], [0, 0.25, -0.01], [0, 0.45, 0], [0, 0.56, 0], [0, 0.61, 0]], [[0.2, 0.15], [0.145, 0.1], [0.2, 0.115], [0.13, 0.08], [0.05, 0.05]], C.gold, fine ? 10 : 6)
  for (const side of [-1, 1]) m.limb('leaf', [[side * 0.18, 0.52, 0], [side * 0.26, 0.34, 0.01], side > 0 ? [0.3, 0.17, 0.17] : [-0.04, 0.17, 0.2]], [0.055, 0.045, 0.03], C.gold, fine ? 7 : 4)
  m.limb('leaf', [[0, 0.6, 0.01], [0, 0.68, 0.02], [0, 0.76, 0.01], [0, 0.82, 0], [0, 0.85, 0], [0, 0.92, 0]], [0.045, 0.085, 0.09, 0.06, 0.038, 0.01], C.gold, fine ? 10 : 6)
  return m.shape()
}

export function temple(work: Work) {
  const { to, at, detail } = work
  const fine = detail.mouldings
  const base = at(0, 0)
  const random = chance(1183)
  const m = new Mason()
  const teeth: Stand[] = []
  const [large, small]: Stand[][] = [[], []]
  const figures: Stand[] = []
  const stand = (list: Stand[], u: number, y: number, v: number, high: number) => list.push({ at: [u, base + y, v], size: high, turn: Math.floor(random() * 4) * Math.PI / 2, colour: new Color(0.9, 0.88, 0.86).multiplyScalar(0.94 + random() * 0.14) })

  m.put([0, base, 0], 0, 1, () => {
    // the platform, and the lower storey with its porches and its hall
    const ring = crossed(HALF_U, HALF_V, PORCH, HALL)
    const fronts = frontsOf(ring, PORCH)
    const [foot, lift] = [PLATFORM.high, PLATFORM.wide]
    const edge = offset(ring, lift)
    m.sweep('brickwork', edge, [[0.1, -1.5], [0.1, 0.3], [0, 0.4], [0, 0.85], [0.14, 0.95], [0.14, foot], [0, foot]], C.brick)
    m.cap('brickwork', edge, foot, C.fresh)
    const door: Omit<Door, 's'> = { half: 1.8, foot, top: foot + 6.5, gable: 5, deep: 9 }
    const gaps = new Map(fronts.map((i) => [i, { from: PORCH.half - 2.4, to: PORCH.half + 2.4, top: foot + 6.75 }]))
    storey(m, ring, foot, LOWER, gaps, 1, fine)
    m.cap('brickwork', offset(ring, 0.2), LOWER, C.brick)
    for (const i of fronts) {
      const W = wall(ring[i], ring[(i + 1) % ring.length])
      const s = W.length / 2
      doorway(m, W, { s, ...door }, fine, false)
      passage(m, W, { s, ...door })
      const [u, v] = W.spot(s, -door.deep + 1.6)
      figures.push({ at: [u, base + foot + 0.7, v], turn: Math.atan2(W.facing[0], W.facing[1]), size: 4 })
      // a second gable stands behind the first, over the cornice, and then the porch's own roof with its spire
      backGable(m, W, s, 4.4, LOWER - 0.3, LOWER + 5.2, -0.7, fine)
      const roof = (half: number, deep: number): Spot[] => [W.spot(s - half, -1.3), W.spot(s + half, -1.3), W.spot(s + half, -1.3 - deep), W.spot(s - half, -1.3 - deep)]
      for (const [half, deep, y0, y1] of [[4.2, 6, LOWER, LOWER + 1.7], [3, 4.6, LOWER + 1.7, LOWER + 3.1]] as const) {
        m.sweep('brickwork', roof(half, deep), [[0, y0], [0, y1 - 0.4], [0.2, y1 - 0.25], [0.2, y1]], C.brick)
        m.cap('brickwork', offset(roof(half, deep), 0.2), y1, C.brick)
      }
      const [su, sv] = W.spot(s, -3.4)
      stand(large, su, LOWER + 3.1, sv, 3.8)
      steps(m, wall(edge[i], edge[(i + 1) % edge.length]), edge.length ? (PORCH.half + lift) : 0, 3, foot, 2.4)
    }
    // one smaller opening between each porch and the corner, and two on each side of the hall
    const smaller = { half: 0.8, foot: foot + 1.9, top: foot + 5.1, gable: 2.5, deep: 0 }
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % ring.length])
      if (fronts.includes(i) || W.length < 7) return
      for (const t of [0.5]) doorway(m, W, { s: W.length * t, ...smaller }, fine)
    })
    // the roof of the hall, in two steps with a spire on it
    const [hu, hv] = [HALF_U + HALL.out / 2 - 1.6, HALL.half]
    for (const [half, deep, y0, y1] of [[HALL.out / 2 + 0.6, hv - 2.6, LOWER, LOWER + 2], [HALL.out / 2 - 1.6, hv - 5.4, LOWER + 2, LOWER + 3.8]] as const) {
      const step = square(half, deep, hu, 0)
      terrace(m, step, y0, y1 - y0, fine)
      m.cap('brickwork', offset(step, 0.3), y1, C.brick)
      teeth.push(...battlement(offset(step, 0.4), y1, random))
    }
    const clear = (u: number, v: number) => fronts.some((i) => {
      const W = wall(ring[i], ring[(i + 1) % ring.length])
      const [a, b] = W.spot(W.length / 2)
      return Math.hypot(u - a, v - b) < 5
    })
    teeth.push(...battlement(offset(ring, 0.7), LOWER, random, clear))
    for (const [u, v] of square(HALF_U - 0.9, HALF_V - 0.9)) stand(large, u, LOWER, v, 6)
    for (const v of [-1, 1]) stand(large, HALF_U + HALL.out - 0.9, LOWER, v * (HALL.half - 0.9), 4.4)

    // three terraces, each with its battlement, and a turret on the corners of the lower two
    LOW_TERRACES.forEach((half, i) => {
      const [y, here] = [LOWER + 3 * i, square(half, half + (HALF_V - HALF_U))]
      terrace(m, here, y, 3, fine)
      m.cap('brickwork', offset(here, 0.1), y + 3, C.brick)
      teeth.push(...battlement(offset(here, 0.4), y + 3, random))
      if (i < 2) for (const [u, v] of square(half - 0.9, half - 0.4)) stand(large, u, y + 3, v, 6 - i * 0.3)
    })

    // the upper storey
    const upper = crossed(UPPER_HALF, UPPER_HALF, UPPER_PORCH)
    const above = frontsOf(upper, UPPER_PORCH)
    const opening: Omit<Door, 's'> = { half: 1.25, foot: UPPER + 0.5, top: UPPER + 5.3, gable: 3.7, deep: 5 }
    storey(m, upper, UPPER, EAVES, new Map(above.map((i) => [i, { from: UPPER_PORCH.half - 1.7, to: UPPER_PORCH.half + 1.7, top: UPPER + 5.15 }])), 0.72, fine)
    m.cap('brickwork', offset(upper, 0.1), EAVES, C.brick)
    upper.forEach((a, i) => {
      const W = wall(a, upper[(i + 1) % upper.length])
      if (above.includes(i)) {
        const s = W.length / 2
        doorway(m, W, { s, ...opening }, fine, false)
        passage(m, W, { s, ...opening })
        backGable(m, W, s, 2.9, EAVES - 0.2, EAVES + 3.3, -0.4, fine)
        const roof: Spot[] = [W.spot(s - 2.6, -1), W.spot(s + 2.6, -1), W.spot(s + 2.6, -5), W.spot(s - 2.6, -5)]
        m.sweep('brickwork', roof, [[0, EAVES], [0, EAVES + 1.3], [0.16, EAVES + 1.5], [0.16, EAVES + 1.8]], C.brick)
        m.cap('brickwork', offset(roof, 0.16), EAVES + 1.8, C.brick)
        const [u, v] = W.spot(s, -2.5)
        stand(large, u, EAVES + 1.8, v, 5)
      } else if (W.length > 7) doorway(m, W, { s: W.length * 0.52, half: 0.5, foot: UPPER + 2, top: UPPER + 4, gable: 1.5, deep: 0 }, fine)
    })
    teeth.push(...battlement(offset(upper, 0.5), EAVES, random, (u, v) => Math.min(Math.abs(u), Math.abs(v)) < 2.6))
    for (const [u, v] of square(UPPER_HALF - 0.7)) stand(small, u, EAVES, v, 4.2)
    HIGH_TERRACES.forEach((half, i) => {
      const y = EAVES + 3 * i
      terrace(m, square(half), y, 3, fine)
      m.cap('brickwork', square(half + 0.1), y + 3, C.brick)
      teeth.push(...battlement(square(half + 0.4), y + 3, random))
      if (i < 2) for (const [u, v] of square(half - 0.6)) stand(small, u, y + 3, v, 4 - i * 0.2)
    })

    m.sweep('stuccoed', square(5.1), [[0.3, TOWER - 0.2], [0.3, TOWER + 0.35], [0, TOWER + 0.5], [0, TOWER + 0.8]], C.tower)
    tower(m, TOWER, SPIRE, 4.9, 2.15, fine ? 14 : 9, fine)
    m.lathe('stuccoed', 0, 0, [[2.1, SPIRE - 0.5], [2.6, SPIRE - 0.2], [2.6, SPIRE + 0.2], [1.8, SPIRE + 0.3]], C.tower, fine ? 20 : 10)
    spire(m, SPIRE + 0.2, TIP, 1.85, fine ? 11 : 7, fine ? 20 : 10)
  })
  m.setDown(to)
  const about = { frame: 'building', casts: true, receives: true } as const
  to.crowd(to.shape(`merlon ${fine}`, () => merlon(fine)), teeth.map(({ at: [u, y, v], ...each }) => ({ ...each, at: [u, y + base, v] as const })), { ...about, name: 'own battlements', finish: 'plain' })
  const model = to.shape(`turret ${fine}`, () => turret(fine))
  to.crowd(model, [...large, ...small], { ...about, name: 'own turrets', finish: 'torn' })
  to.crowd(to.shape('seated', () => seated(fine)), fine ? figures : figures.slice(0, 4), { ...about, name: 'own gold figures', finish: 'leaf' })
}
