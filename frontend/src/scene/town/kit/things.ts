// The small life of a street. All of it stands on y, facing +z unless it is turned.
import type { Bag, Point } from './bag'
import type { Dice } from './dice'
import { COATS, IRON, K, PALE, TIMBER, WOOD, bulb, ink, plain, type Ink } from './inks'

export function lampPost(bag: Bag, x: number, y: number, z: number, tall = 3.4) {
  const dark = plain('#2b1c38')
  bag.lathe(x, z, [[0.16, 0], [0.1, 0.35], [0.055, 0.5], [0.045, tall - 0.35]], dark, 5, 0, y)
  bag.lathe(x, z, [[0.12, tall - 0.35], [0.22, tall + 0.05]], bulb(4.2), 6, 0, y)
  bag.lathe(x, z, [[0.28, tall + 0.05], [0.05, tall + 0.32], [0, tall + 0.42]], dark, 6, 0, y)
}

/** Somebody standing, or sitting when `y` is let down a little. */
export function person(bag: Bag, x: number, z: number, coat: string, turn = 0, y = 0, tall = 1) {
  if (!bag.shows(0.75 * tall)) return
  const skin = plain(['#c99a80', '#8a5a48', '#e0b59c'][Math.floor(Math.abs(x * 7 + z * 3)) % 3])
  const cloth = plain(coat)
  if (bag.least > 0.45) return bag.at(x, y, z, turn, () => { // from far off, a coat and a head
    bag.lathe(0, 0, [[0.16, 0], [0.25, 1.25], [0.05, 1.5]], cloth, 5)
    bag.blob([0, 1.63, 0], [0.16, 0.18, 0.16], skin, undefined, 0, 0)
  }, tall)
  bag.at(x, y, z, turn, () => {
    bag.lathe(0, 0, [[0.1, 0], [0.19, 0.08], [0.17, 0.82]], plain('#3d3048'), 6)
    bag.lathe(0, 0, [[0.2, 0.75], [0.24, 0.95], [0.25, 1.3], [0.1, 1.46], [0.07, 1.52]], cloth, 7)
    bag.blob([0, 1.63, 0], [0.13, 0.16, 0.14], skin, undefined, 0, 1)
    bag.blob([0, 1.7, -0.03], [0.145, 0.13, 0.15], plain(['#4a3038', '#2a2028', '#8a6a48', '#b8a89a'][Math.floor(Math.abs(x * 5 + z)) % 4]), undefined, 0, 0)
    for (const k of [-1, 1]) bag.rod([0.25 * k, 1.34, 0], [0.3 * k, 0.86, 0.14], 0.065, 0.05, cloth, 4)
  }, tall)
}
export function people(bag: Bag, luck: Dice, count: number, spot: (i: number) => readonly [number, number, number?]) {
  const r = luck.apart()
  for (let i = 0; i < count; i++) {
    const [x, z, turn = r() * 6.28] = spot(i)
    person(bag, x, z, r.pick(COATS), turn)
  }
}

export function table(bag: Bag, x: number, z: number, cloth: Ink, chairs = 3) {
  if (!bag.shows(0.9)) return
  bag.lathe(x, z, [[0.24, 0], [0.05, 0.06], [0.05, 0.7], [0.5, 0.72], [0.5, 0.77], [0, 0.77]], plain('#e7dcdc'), 9)
  bag.lathe(x, z, [[0.07, 0.77], [0.07, 0.9], [0, 0.95]], bulb(2, '#ffcf94'), 5)
  for (let i = 0; i < chairs; i++) {
    const a = (i / chairs) * Math.PI * 2 + 0.4
    bag.at(x + Math.sin(a) * 0.85, 0, z + Math.cos(a) * 0.85, a, () => {
      bag.box([-0.2, 0.2], [0.42, 0.47], [-0.2, 0.2], cloth, '')
      bag.box([-0.2, 0.2], [0.6, 0.9], [0.18, 0.22], cloth, '')
      for (const [u, v] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) bag.box([u * 0.17 - 0.02, u * 0.17 + 0.02], [0, 0.44], [v * 0.17 - 0.02, v * 0.17 + 0.02], IRON, 'tb')
    })
  }
}

export function parasol(bag: Bag, x: number, z: number, hex: string, wide = 1.5) {
  bag.shadeRound(x, z, wide * 0.95, 2.4)
  if (!bag.shows(wide)) return
  bag.lathe(x, z, [[0.05, 0], [0.05, 2.4]], IRON, 4)
  const at = (t: number, out: number, y: number): Point => [x + Math.sin(t) * out, y, z + Math.cos(t) * out]
  for (let i = 0; i < 8; i++) {
    const [a, c] = [(i / 8) * 6.2832, ((i + 1) / 8) * 6.2832]
    const by = ink(K.cloth, i % 2 ? hex : '#eadcd8', 0, 0.14)
    bag.triangle(at(a, wide, 2.15), at(c, wide, 2.15), [x, 2.85, z], by)
    if (bag.shows(0.5)) bag.quad(at(a, wide, 1.96), at(c, wide, 1.96), at(c, wide, 2.15), at(a, wide, 2.15), by)
  }
}

export function washing(bag: Bag, x0: number, x1: number, z: number, luck: Dice, cloths = ['#f3ebef', '#f3ebef', '#cfdbe6', '#e9c3bd', '#d8d3e6'], high = 2.5) {
  const r = luck.apart()
  if (!bag.shows(1)) return
  for (const x of [x0, x1]) {
    bag.rod([x, 0, z], [x, high, z], 0.06, 0.05, TIMBER, 5)
    bag.rod([x, high - 0.15, z - 0.45], [x, high - 0.15, z + 0.45], 0.04, 0.04, TIMBER)
  }
  for (const k of [-0.38, 0.38]) {
    bag.rod([x0, high - 0.12, z + k], [x1, high - 0.12, z + k], 0.015, 0.015, PALE, 3)
    for (let x = x0 + 0.3; x < x1 - 0.8;) {
      const [wide, tall] = [r.between(0.6, 1.4), r.between(0.8, 1.5)]
      bag.quad([x, high - 0.14 - tall, z + k], [x + wide, high - 0.14 - tall, z + k], [x + wide, high - 0.14, z + k], [x, high - 0.14, z + k], ink(K.cloth, r.pick(cloths), 0, 0.12, x, 0.55), [[1.6, 1], [2, 1], [0.4, 0], [0, 0]])
      x += wide + 0.22
    }
  }
}

/** A car, a van or a lorry's worth of one, longer when it is told to be. */
export function car(bag: Bag, x: number, z: number, turn: number, hex: string, van = false) {
  bag.at(x, 0, z, turn, () => {
    bag.shade(-0.85, 0.85, -2, 2, van ? 1.9 : 1.2)
    if (!bag.shows(1.6)) return
    const [body, glass] = [plain(hex), plain('#2b2438')]
    const line: [number, number][] = van
      ? [[-2.3, 0.32], [-2.35, 2.05], [1.1, 2.1], [1.75, 1.2], [2.3, 1], [2.35, 0.32]]
      : [[-1.95, 0.32], [-2, 0.72], [-1.75, 0.92], [-1, 0.98], [-0.55, 1.45], [0.75, 1.47], [1.3, 0.98], [1.9, 0.86], [2, 0.55], [1.95, 0.32]]
    const half = (y: number) => 0.8 - (van ? 0 : Math.max(0, y - 0.95) * 0.3)
    for (let i = 0; i < line.length - 1; i++) {
      const [[a, p], [c, q]] = [line[i], line[i + 1]]
      bag.quad([-half(p), p, a], [half(p), p, a], [half(q), q, c], [-half(q), q, c], (van ? i === 2 : i === 3 || i === 5) ? glass : body)
    }
    for (const s of [-1, 1]) {
      const middle: Point = [s * 0.8, 0.7, 0]
      line.forEach(([a, p], i) => {
        const [c, q] = line[(i + 1) % line.length]
        const [m, n]: Point[] = [[s * half(p), p, a], [s * half(q), q, c]]
        if (s < 0) bag.triangle(middle, m, n, body)
        else bag.triangle(middle, n, m, body)
      })
      if (!bag.shows(0.8)) continue
      for (const u of [-1.25, 1.25]) bag.rod([s * 0.6, 0.33, u], [s * 0.86, 0.33, u], 0.33, 0.33, plain('#1d1726'), 9)
      bag.box([s * 0.55 - 0.12, s * 0.55 + 0.12], [0.62, 0.78], [van ? 2.3 : 1.95, van ? 2.38 : 2.03], bulb(1.6), '')
      if (!van) {
        const w: Point[] = [[s * 0.75, 1.02, -0.9], [s * 0.75, 1.02, 1], [s * 0.68, 1.38, 0.62], [s * 0.68, 1.38, -0.5]]
        bag.quad(...((s > 0 ? [w[1], w[0], w[3], w[2]] : w) as [Point, Point, Point, Point]), glass)
      }
    }
  })
}

export function bench(bag: Bag, x: number, z: number, turn = 0, long = 1.8) {
  bag.at(x, 0, z, turn, () => {
    bag.box([-long / 2, long / 2], [0.42, 0.5], [-0.22, 0.22], WOOD, '')
    bag.box([-long / 2, long / 2], [0.62, 0.95], [-0.28, -0.22], WOOD, '')
    for (const u of [-1, 1]) bag.box([u * long * 0.42 - 0.04, u * long * 0.42 + 0.04], [0, 0.95], [-0.27, 0.2], IRON, 'tb')
  })
}

export function barrel(bag: Bag, x: number, z: number, hex = '#8a5a48', y = 0) {
  bag.lathe(x, z, [[0.28, 0], [0.36, 0.42], [0.28, 0.85], [0, 0.85]], plain(hex), 8, 0, y)
}
export function crates(bag: Bag, x: number, z: number, luck: Dice, count = 4) {
  const r = luck.apart()
  for (let i = 0; i < count; i++) {
    const [u, v, big] = [r.between(-0.8, 0.8), r.between(-0.5, 0.5), r.between(0.45, 0.75)]
    bag.box([x + u - big / 2, x + u + big / 2], [i === count - 1 ? 0.6 : 0, (i === count - 1 ? 0.6 : 0) + big], [z + v - big / 2, z + v + big / 2], ink(K.boards, r.pick(['#a5846c', '#8d6f5e', '#b8977a']), 0.2))
  }
}

export function bicycle(bag: Bag, x: number, z: number, turn: number, hex: string, scale = 1) {
  bag.at(x, 0, z, turn, () => {
    if (!bag.shows(1.2)) return
    const frame = plain(hex)
    for (const v of [-0.5, 0.5]) for (let i = 0; i < 8; i++) {
      const [a, c] = [(i / 8) * 6.2832, ((i + 1) / 8) * 6.2832]
      bag.rod([0, 0.34 + Math.cos(a) * 0.32, v + Math.sin(a) * 0.32], [0, 0.34 + Math.cos(c) * 0.32, v + Math.sin(c) * 0.32], 0.03, 0.03, IRON, 3)
    }
    for (const [a, b] of [[[0, 0.34, -0.5], [0, 0.8, -0.2]], [[0, 0.8, -0.2], [0, 0.82, 0.32]], [[0, 0.34, 0.5], [0, 0.98, 0.3]], [[0, 0.34, -0.5], [0, 0.36, 0]], [[0, 0.36, 0], [0, 0.82, 0.32]]] as [Point, Point][]) bag.rod(a, b, 0.035, 0.035, frame, 4)
    bag.rod([-0.22, 1, 0.28], [0.22, 1, 0.28], 0.025, 0.025, IRON, 3)
    bag.box([-0.07, 0.07], [0.84, 0.9], [-0.34, -0.1], IRON, '')
  }, scale)
}

/** A flag that moves, from the top of its pole at x, y, z. */
export function flag(bag: Bag, x: number, y: number, z: number, hex: string, wide = 2.2, high = 1.3) {
  const by = ink(K.cloth, hex, 0, 0.16, (x * 3) % 6, 1)
  const parts = bag.least > 0.6 ? 2 : 5
  if (!bag.shows(high * 1.4)) return
  for (let i = 0; i < parts; i++) {
    const [a, c] = [i / parts, (i + 1) / parts]
    bag.quad([x + a * wide, y - high, z], [x + c * wide, y - high, z], [x + c * wide, y, z], [x + a * wide, y, z], by, [[a * 4, 0], [c * 4, 0], [c * 4, 1], [a * 4, 1]])
  }
}
/** However far off, a flag has a pole. Where a round one would be too thin to be worth drawing, two crossed strips stand in for it. */
export function pole(bag: Bag, x: number, y: number, z: number, tall: number) {
  const by = plain('#efe4e2')
  const thick = Math.min(0.24, Math.max(0.09, bag.least * 0.51))
  if (bag.shows(thick * 2)) return bag.lathe(x, z, [[thick, 0], [thick * 0.6, tall]], by, 5, 0, y)
  bag.quad([x - thick, y, z], [x + thick, y, z], [x + thick, y + tall, z], [x - thick, y + tall, z], by)
  bag.quad([x, y, z + thick], [x, y, z - thick], [x, y + tall, z - thick], [x, y + tall, z + thick], by)
}
export function flagpole(bag: Bag, x: number, y: number, z: number, tall: number, hex: string, wide = 2.2) {
  pole(bag, x, y, z, tall)
  bag.blob([x, y + tall + 0.1, z], [0.14, 0.14, 0.14], plain('#d9a058'), undefined, 0, 0)
  flag(bag, x, y + tall - 0.05, z, hex, wide, wide * 0.6)
}

/** A line of small flags or lamps, hanging a little between two points. */
export function strung(bag: Bag, a: Point, b: Point, what: 'lamps' | 'bunting', hex = '#d3435a') {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const far = bag.least > 0.45 // fewer and larger lamps, so that a lit street still reads as one
  const n = Math.max(3, Math.round(long / (what === 'lamps' && far ? 4 : 0.8)))
  const at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * long * 0.07, a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = at(i / n)
    if (what === 'lamps') bag.blob([x, y, z], far ? [0.14, 0.14, 0.14] : [0.09, 0.11, 0.09], bulb(3.2, '#ffcf94'), undefined, 0, 0)
    else if (i < n && bag.shows(0.5)) {
      const [u, , w] = at((i + 0.7) / n)
      bag.triangle([x, y, z], [(x + u) / 2, y - 0.42, (z + w) / 2], [u, y, w], ink(K.cloth, [hex, '#efe4e2', '#d9a058'][i % 3], 0, 0.1))
    }
    if (i && bag.shows(0.22)) bag.rod(at((i - 1) / n), [x, y, z], 0.012, 0.012, IRON, 3)
  }
}

/** A low wall, a fence of rails, or a picket fence, from one point to another on level ground. */
export function fence(bag: Bag, a: readonly [number, number], b: readonly [number, number], by: Ink, kind: 'wall' | 'rails' | 'pickets' = 'wall', high = 0.9) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  bag.at(a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    if (kind === 'wall') {
      bag.box([0, long], [-0.4, high], [-0.16, 0.16], by)
      bag.box([-0.04, long + 0.04], [high, high + 0.1], [-0.22, 0.22], PALE, '')
      return
    }
    for (const y of [0.35, high - 0.12]) bag.box([0, long], [y, y + 0.08], [-0.03, 0.03], by, '')
    const step = kind === 'pickets' ? 0.24 : 1.5
    if (bag.shows(kind === 'pickets' ? 0.3 : 0.45)) for (let u = 0; u <= long + 0.01; u += step) bag.box([u - 0.05, u + 0.05], [0, high], [-0.045, 0.045], by, 'b')
  })
}

export const bucket = (bag: Bag, x: number, z: number, hex = '#7d95a8') => bag.lathe(x, z, [[0.16, 0], [0.22, 0.36], [0.19, 0.36], [0, 0.3]], plain(hex), 7)

export function ladder(bag: Bag, x: number, z: number, high: number, lean = 1.1) {
  for (const s of [-0.24, 0.24]) bag.rod([x + s, 0, z + lean], [x + s, high, z + 0.12], 0.05, 0.05, plain('#c79f6a'), 4)
  if (bag.shows(0.4)) for (let y = 0.4; y < high; y += 0.4) bag.rod([x - 0.24, y, z + lean + (0.12 - lean) * (y / high)], [x + 0.24, y, z + lean + (0.12 - lean) * (y / high)], 0.03, 0.03, plain('#c79f6a'), 3)
}
