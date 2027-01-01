import { Color, Matrix4, Vector3 } from 'three'
import type { Work } from '../kind'
import { DOOR_AFTER as AFTER, DOOR_WIDE as DOOR, finely, quay, ROW, TOWARDS, turnTo, type Book, WING } from './measures'
import { type At, Solid } from './Solid'

// Our own wing, as the board has it: a row of enormous books on the quay. Each is made standing on nought with its back towards the south, and
// then set down with its back towards the harbour.

const [GOLD, PAGES] = ['#d9b25c', '#ece2c9']

/** The turn and the spot of something on the quay, from what it was drawn as: facing the south, its middle at nought. */
export const placed = (r: number, s: number, { y = 0, faces = TOWARDS, lean = 0 } = {}) => {
  const [u, v] = quay(r, s)
  return new Matrix4().makeTranslation(u, y, v).multiply(new Matrix4().makeRotationY(turnTo(faces))).multiply(new Matrix4().makeRotationZ(lean * Math.PI / 180))
}

/** A little lighter where hands have rubbed it, or darker. */
const rubbed = (hex: string, by: number) => `#${new Color(hex).lerp(new Color(by > 0 ? '#e6cfa4' : '#1a1210'), Math.abs(by)).getHexString()}`
/** Leather is told from cloth by where its corners say they lie on the surface. */
const HIDE = 60
const T = 0.13

/** A book that stands closed: two boards that reach out beyond its leaves, and a gently rounded back between them with cords under the cloth. */
export function book(s: Solid, { wide, high, deep, cloth, bands, label, leather, turned }: Book, fine: boolean) {
  const w = wide / 2
  const from = leather ? HIDE : 0
  const box = (a: At, b: At, skip = '') => { // as the boards are seen from the side, the weave runs over them
    const [[x0, y0, z0], [x1, y1, z1]] = [a, b]
    const put = (points: At[], marks: [number, number][]) => s.sheet('bound', points, marks.map(([p, q]) => [p + from, q] as const), cloth)
    put([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, y0], [T, y0], [T, y1], [0, y1]])
    put([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[0, y0], [T, y0], [T, y1], [0, y1]])
    put([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[0, y0], [z1 - z0, y0], [z1 - z0, y1], [0, y1]])
    put([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[0, y0], [z1 - z0, y0], [z1 - z0, y1], [0, y1]])
    if (!skip) put([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[0, 0], [T, 0], [T, 1], [0, 1]])
  }
  const HINGE = -0.34
  for (const side of [1, -1]) {
    const [x0, x1] = side > 0 ? [w - T, w] : [-w, -w + T]
    box([x0, 0, -deep], [x1, high, HINGE])
    // corners of another leather, worn at the tips, and a line of gold along them
    for (const [y, up] of [[high, -1], [0, 1]] as const) for (const [size, out, finish, colour] of [[1.06, 0.006, 'gilt', GOLD], [0.95, 0.012, 'bound', label ?? rubbed(cloth, -0.35)], [0.16, 0.018, 'bound', rubbed(cloth, 0.55)]] as const) {
      const x = side * (w + out)
      const three: At[] = [[x, y, -deep], [x, y, -deep + size], [x, y + up * size, -deep]]
      const marks: [number, number][] = [[HIDE, 0], [HIDE + size, 0], [HIDE, size]]
      const [face, at] = side * up < 0 ? [three.reverse(), marks.reverse()] : [three, marks]
      s.sheet(finish, face, at, colour)
    }
  }
  // the leaves: their heads run as fine lines along the book, and the front edge is hollowed a little
  const [x, y0, y1, front] = [w - T, 0.14, high - 0.2, -deep + 0.3]
  const n = fine ? 8 : 3
  const hollow = (t: number) => front + 0.16 * Math.sin(t * Math.PI)
  s.skin('pages', n, 1, (t, up) => [x - t * 2 * x, y0 + up * (y1 - y0), hollow(t)], PAGES, { metres: (t, up) => [t * 2 * x, up * high] })
  for (let i = 0; i < n; i++) {
    const [a, b] = [x - i / n * 2 * x, x - (i + 1) / n * 2 * x]
    s.sheet('pages', [[b, y1, -0.3], [a, y1, -0.3], [a, y1, hollow(i / n)], [b, y1, hollow((i + 1) / n)]], [[b, 0], [a, 0], [a, deep], [b, deep]], PAGES)
  }
  // the back, and what is pressed into it. `on` lies a spot of a flat drawing upon its curve
  const round = wide * 0.1
  const half = w - 0.05
  const on = (flat: number, y: number, out = 0): At => {
    const a = Math.max(-1, Math.min(1, flat / half))
    return [a * (half + out * Math.abs(a)), y, HINGE + 0.12 + round * 1.9 * Math.sqrt(Math.max(0, 1 - a * a * 0.93)) + out]
  }
  const steps = fine ? 12 : 6
  const curve = (t: number) => -half * Math.cos(t * Math.PI)
  const levels = [0, 0.02, 0.1, 0.9, 0.98, 1]
  const tones = [rubbed(cloth, 0.3), rubbed(cloth, 0.1), cloth, cloth, rubbed(cloth, 0.1), rubbed(cloth, 0.34)]
  const rise = (up: number) => {
    const j = Math.min(4, Math.floor(up * 5))
    return high * (levels[j] + (levels[j + 1] - levels[j]) * (up * 5 - j))
  }
  s.skin('bound', steps, 5, (t, up) => on(curve(t), rise(up)), (_, j) => tones[j], { metres: (t, up) => [from + t * wide * 1.1, rise(up)] })
  for (const side of [-1, 1]) { // the groove a cover turns in
    const [a, b]: [At, At] = [[side * (w - T), 0, HINGE], on(side * half, 0)]
    const face: At[] = [a, b, [b[0], high, b[2]], [a[0], high, a[2]]]
    s.face('bound', side < 0 ? face : face.reverse(), rubbed(cloth, -0.5))
  }
  const top = Array.from({ length: steps + 1 }, (_, i) => on(curve(i / steps), high))
  s.face('bound', [[half, high, HINGE], [w - T, high - 0.01, -0.5], [-w + T, high - 0.01, -0.5], [-half, high, HINGE], ...top], rubbed(cloth, -0.2))
  if (fine) s.pipe('dressed', Array.from({ length: 7 }, (_, i): At => [-x + i / 6 * 2 * x, y1 + 0.03, -0.42]), 0.07, '#b3402f', 5)
  if (turned) { // seen from its other side it has a ribbon to keep the page
    for (const flip of [false, true]) s.skin('dressed', 1, fine ? 9 : 4, (a, t) => [0.28 + (a - 0.5) * 0.2 + Math.sin(t * 4) * 0.07, y0 + 3.1 - t * 2.9, hollow(0.4) + 0.03 - Math.sin(t * 2.6) * 0.34], '#b3402f', { flip })
    return
  }
  const line = (at: number, tall: number, out: number, finish: string, colour: string) => s.skin(finish, steps, 1, (t, up) => on(curve(t), at + (up - 0.5) * tall, out), colour, { metres: (t, up) => [HIDE + t * wide * 1.1, at + up * tall] })
  for (const share of bands) {
    const y = high * share
    s.pipe('bound', Array.from({ length: steps - 1 }, (_, i) => on(curve((i + 1) / steps), y, -0.01)), 0.1, rubbed(cloth, 0.06), fine ? 7 : 5)
    for (const way of [-1, 1]) line(y + way * 0.2, 0.045, 0.012, 'gilt', GOLD)
  }
  for (const at of [0.2, high - 0.2]) line(at, 0.06, 0.012, 'gilt', GOLD)
  const press = (points: readonly (readonly [number, number])[], colour = GOLD, out = 0.02) => s.face('gilt', points.map(([a, b]) => on(a, b, out)), colour)
  const fields = [0.02, ...bands, 0.985]
  fields.slice(1).forEach((end, i) => {
    const [low, top] = [fields[i] * high + 0.32, end * high - 0.32]
    const [middle, tall] = [(low + top) / 2, top - low]
    if (tall < 0.35) return
    if (label && i === fields.length - 3) { // a field of another leather, framed in gold, with a star or a sun for those who cannot read yet
      line(middle, tall, 0.014, 'bound', label)
      for (const way of [-1, 1]) line(middle + way * (tall / 2 - 0.1), 0.04, 0.022, 'gilt', GOLD)
      const r = Math.min(tall * 0.3, wide * 0.24)
      for (let p = 0; p < (fine ? 8 : 4); p++) {
        const a = p / (fine ? 8 : 4) * 2 * Math.PI
        const ray = (turn: number, far: number) => [-Math.sin(a + turn) * far, middle + Math.cos(a + turn) * far] as const
        press([ray(0, r), ray(0.3, r * 0.42), ray(0, r * 0.3), ray(-0.3, r * 0.42)], GOLD, 0.03)
      }
      return
    }
    if (!fine) return
    // a small flower of four leaves in the middle of each field, and a dot in its corners
    const size = Math.min(tall * 0.32, wide * 0.15)
    for (let p = 0; p < 4; p++) {
      const a = p / 4 * 2 * Math.PI
      const leaf = (turn: number, far: number) => [-Math.sin(a + turn) * far, middle + Math.cos(a + turn) * far] as const
      press([leaf(0, size), leaf(0.42, size * 0.62), leaf(0, size * 0.18), leaf(-0.42, size * 0.62)])
    }
    if (tall > 0.8) for (const p of [-1, 1]) for (const q of [-1, 1]) {
      const [cx, cy, r] = [p * wide * 0.27, middle + q * (tall / 2 - 0.16), 0.07]
      press([[cx, cy + r], [cx - r, cy], [cx, cy - r], [cx + r, cy]])
    }
  })
}

/** A cover seen from in front, with a house and the sun on it, in flat shapes. */
function picture(s: Solid, wide: number, high: number) {
  const card = (points: readonly (readonly [number, number])[], out: number, colour: string) => s.face('bound', points.map(([x, y]): At => [x, y, out]), colour)
  const box = (x0: number, y0: number, x1: number, y1: number, out: number, colour: string) => card([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], out, colour)
  const disc = (x: number, y: number, r: number, out: number, colour: string) => card(Array.from({ length: 20 }, (_, i) => [x + Math.cos(i / 20 * 2 * Math.PI) * r, y + Math.sin(i / 20 * 2 * Math.PI) * r] as const), out, colour)
  const w = wide / 2
  box(-w + 0.4, 0.4, w - 0.4, high - 0.4, 0.01, GOLD)
  box(-w + 0.5, 0.5, w - 0.5, high - 0.5, 0.02, '#a9cfd6')
  card([[-w + 0.5, 0.5], [w - 0.5, 0.5], [w - 0.5, 1.9], [0.6, 2.35], [-w + 0.5, 1.7]], 0.03, '#7f9a75')
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI
    const at = (t: number, r: number) => [0.95 + Math.cos(t) * r, high - 1.75 + Math.sin(t) * r] as const
    card([at(a - 0.1, 0.78), at(a + 0.1, 0.78), at(a, 1.08)], 0.03, '#cf9a3b')
  }
  disc(0.95, high - 1.75, 0.66, 0.035, '#cf9a3b')
  box(-1.5, 1.5, 0.3, 3.1, 0.04, '#e8dcc0')
  card([[-1.8, 3.1], [0.6, 3.1], [-0.6, 4.2]], 0.05, '#b04a3a')
  box(-0.25, 3.5, 0.02, 4.25, 0.045, '#7a3f63')
  box(-0.88, 1.5, -0.38, 2.45, 0.05, '#31408a')
  for (const x of [-1.25, -0.08]) box(x - 0.17, 2.3, x + 0.17, 2.7, 0.05, '#cf9a3b')
}

export function books({ to, detail }: Work) {
  const s = new Solid(finely(detail) ? 10 : 6)
  let at = WING.books
  let door = 0
  ROW.forEach((each, i) => {
    if (i === AFTER) {
      door = at + DOOR / 2
      at += DOOR
    }
    const middle = at + each.wide / 2
    // one leans on its neighbour
    s.place = each.turned ? placed(WING.front - each.deep + 0.1, middle, { faces: TOWARDS + 180 }) : placed(WING.front, each.lean ? middle + 0.75 : middle, { lean: each.lean ? -each.lean : 0, y: each.lean ? 0.03 : 0 })
    book(s, each, finely(detail))
    at += each.wide + 0.06
  })
  // the last one shows its cover
  s.place = placed(WING.front - 1.9, at + 3.6, { faces: TOWARDS - 7 }).multiply(new Matrix4().makeRotationX(-0.1))
  s.box('bound', [-2.05, 0, -0.14], [2.05, 5.9, 0], '#cf9a3b')
  s.box('pages', [-1.95, 0.12, -0.9], [1.92, 5.78, -0.14], PAGES)
  s.box('bound', [-2.05, 0, -1.04], [2.05, 5.9, -0.9], '#cf9a3b')
  s.box('bound', [-2.12, 0, -1.04], [-1.95, 5.9, 0], '#b9832c')
  picture(s, 4.1, 5.9)

  // the way in, between two of them, under one that lies across
  s.place = placed(WING.front, door)
  const w = DOOR / 2 - 0.03
  s.box('bound', [-w - 0.2, 4.15, -6], [w + 0.2, 4.29, 0.35], '#cf9a3b', '')
  s.box('pages', [-w - 0.1, 4.29, -5.9], [w + 0.1, 5.05, 0.18], PAGES)
  s.box('bound', [-w - 0.2, 5.05, -6], [w + 0.2, 5.19, 0.35], '#cf9a3b', '')
  s.box('bound', [-w, 3, -0.9], [w, 4.15, -0.7], '#2b3350')
  for (const [x, y, r] of [[-1.15, 3.55, 0.15], [-0.6, 3.72, 0.1], [0, 3.56, 0.2], [0.62, 3.74, 0.1], [1.16, 3.52, 0.15]]) for (let i = 0; i < 4; i++) { // a few stars over it
    const ray = (turn: number, far: number): At => [x + Math.sin(i * Math.PI / 2 + turn) * far, y + Math.cos(i * Math.PI / 2 + turn) * far, -0.685]
    s.face('gilt', [ray(0, r * 1.4), ray(-0.6, r * 0.45), ray(0, 0), ray(0.6, r * 0.45)], GOLD)
  }
  for (const x of [-w, -0.05, w - 0.1]) s.box('steel', [x, 0, -0.9], [x + 0.1, 3, -0.76], '#5b4a38')
  s.sheet('shelves', [[-w, 0, -5], [w, 0, -5], [w, 4, -5], [-w, 4, -5]], [[3, 0], [6.3, 0], [6.3, 4], [3, 4]], '#8a6238')
  s.sheet('oak', [[-w, 0.05, 0.1], [w, 0.05, 0.1], [w, 0.05, -5], [-w, 0.05, -5]], [[0, 0], [3, 0], [3, 5], [0, 5]], '#b98a54')
  s.sheet('ceiling', [[-w, 3.1, -5], [w, 3.1, -5], [w, 3.1, -0.9], [-w, 3.1, -0.9]], [[0, 0], [3, 0], [3, 5], [0, 5]], '#e0d6c2')
  s.sheet('shelves', [[w, 0, -5], [w, 0, -0.9], [w, 4, -0.9], [w, 4, -5]].map(([x, y, z]): At => [x, y, z]), [[11, 0], [15, 0], [15, 4], [11, 4]], '#8a6238')
  s.sheet('shelves', [[-w, 0, -0.9], [-w, 0, -5], [-w, 4, -5], [-w, 4, -0.9]].map(([x, y, z]): At => [x, y, z]), [[20, 0], [24, 0], [24, 4], [20, 4]], '#8a6238')
  for (const z of [-2.2, -3.8]) s.ball('shining', [0, 2.6, z], [0.24, 0.22, 0.24], '#e8b878', 9)
  for (const x of [-0.25, 0.14]) s.box('gilt', [x, 1, -0.78], [x + 0.05, 1.5, -0.7], GOLD)

  // the room behind the backs: pale walls, and a roof with grass on it below the heads of the books
  const back0 = WING.back - 1.6
  const wall = (r0: number, s0: number, r1: number, s1: number, y0: number, y1: number, colour: string) => {
    const [[a, b], [c, d]] = [quay(r0, s0), quay(r1, s1)]
    const long = Math.hypot(c - a, d - b)
    s.sheet('concrete', [[a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b]], [[0, y0], [long, y0], [long, y1], [0, y1]], colour)
  }
  s.place = new Matrix4()
  const ends = at - 2.4
  wall(back0, WING.books, back0, ends, 0, 4.4, '#d8d2c4')
  wall(back0, ends, WING.front - 1.4, ends, 0, 4.4, '#d8d2c4')
  const roof = (y: number, r0: number, r1: number, finish: string, colour: string) => {
    const ring = [quay(r0, WING.books), quay(r1, WING.books), quay(r1, ends), quay(r0, ends)]
    const points = ring.map(([u, v]): At => [u, y, v])
    const up = new Vector3().crossVectors(new Vector3(...points[1]).sub(new Vector3(...points[0])), new Vector3(...points[3]).sub(new Vector3(...points[0]))).y > 0
    s.sheet(finish, up ? points : points.reverse(), up ? ring.map(([u, v]) => [u, v] as const) : ring.map(([u, v]) => [u, v] as const).reverse(), colour)
  }
  // round windows at the back, as if somebody had read holes into it
  for (let i = 0; i < 7; i++) {
    const [r, mid, y] = [0.55 + (i % 3) * 0.16, WING.books + 2 + i * (ends - WING.books - 4) / 6, 1.7 + (i % 2) * 0.7]
    for (const [out, size, finish, colour] of [[0.02, r + 0.13, 'bound', ROW[i].cloth], [0.035, r, 'warm', '#e2b978']] as const) {
      const disc = Array.from({ length: 16 }, (_, n): At => {
        const [u, v] = quay(back0 - out, mid + Math.cos(n / 16 * 2 * Math.PI) * size)
        return [u, y + Math.sin(n / 16 * 2 * Math.PI) * size, v]
      })
      s.face(finish, disc, colour)
    }
  }
  roof(4.4, back0, WING.front - 1, 'canvas', '#6f8448')
  s.raise(to, 'own books')
}
