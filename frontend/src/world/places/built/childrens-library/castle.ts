import { Matrix4 } from 'three'
import { placed } from './books'
import { TOWARDS } from './measures'
import { shade } from './people'
import { type At, Solid } from './Solid'

// An open book as large as a room, and the castle of cut and folded paper that stands up out of it when it is opened.

const [PAGE, EDGE] = ['#efe8d6', '#f4eedf']
/** Half as thick as its card. */
const THIN = 0.018
/** Where paper begins that has no stones printed on it. */
const PLAIN = 60
type Flat = readonly [x: number, z: number]
type Piece = readonly [x0: number, x1: number, y0: number, y1: number]

/** How high the leaves lie, from the fold out to their edge. */
const rise = (t: number) => 0.14 + 0.5 * Math.sin(Math.min(1, 0.1 + t * 0.95) * Math.PI) ** 0.7 * (1 - t * 0.25)

function openBook(s: Solid, fine: boolean) {
  s.box('bound', [-3.75, 0, -2.65], [3.75, 0.1, 2.65], '#6b3552')
  const n = fine ? 16 : 5
  for (const side of [-1, 1]) {
    const flip = side < 0
    const at = (t: number): number => side * t * 3.5
    s.skin('pages', n, 1, (t, up) => [at(t), rise(t), 2.45 - up * 4.9], PAGE, { flip, metres: (t) => [0.01, t * 3.5] })
    for (const z of [2.45, -2.45]) s.skin('pages', n, 1, (t, up) => [at(t), 0.1 + (rise(t) - 0.1) * up, z], PAGE, { flip: flip === z > 0, metres: (t, up) => [0.1 + (rise(t) - 0.1) * up, t] })
    s.skin('pages', 1, 1, (t, up) => [at(1), 0.1 + (rise(1) - 0.1) * up, 2.45 - t * 4.9], PAGE, { flip, metres: (t, up) => [up * 0.5, t] })
    // lines of a story nobody has to read, and a large first letter that is a small picture
    for (let i = 0; i < 6; i++) for (let j = 0; j < (fine ? 7 : 2); j++) {
      const [t0, t1] = [0.2 + j / (fine ? 7 : 2) * 0.66, 0.2 + (j + 0.62 + ((i * 3 + j * 5) % 4) * 0.08) / (fine ? 7 : 2) * 0.66]
      if (flip && i < 3 && t0 > 0.6) continue
      const z = 2.05 - i * 0.24
      const line: At[] = [[at(t0), rise(t0) + 0.02, z], [at(t1), rise(t1) + 0.02, z], [at(t1), rise(t1) + 0.02, z - 0.05], [at(t0), rise(t0) + 0.02, z - 0.05]]
      s.face('dressed', flip ? line.reverse() : line, '#6a6d80')
    }
  }
  const sun = Array.from({ length: 14 }, (_, i): At => {
    const x = -2.62 + Math.cos(-i / 14 * 2 * Math.PI) * 0.27
    return [x, rise(-x / 3.5) + 0.025, 1.85 + Math.sin(-i / 14 * 2 * Math.PI) * 0.27]
  })
  s.face('dressed', sun, '#c9912f')
}

/** One flat piece of card from a to b, made of oblongs, so that windows can be cut out of it. Cut edges show white. */
function card(s: Solid, a: Flat, b: Flat, pieces: readonly Piece[], colour: string, { low = 0, printed = true } = {}) {
  const was = s.place.clone()
  s.place = was.clone().multiply(new Matrix4().makeTranslation(a[0], low, a[1])).multiply(new Matrix4().makeRotationY(-Math.atan2(b[1] - a[1], b[0] - a[0])))
  const from = printed ? 0 : PLAIN
  for (const [x0, x1, y0, y1] of pieces) {
    for (const z of [THIN, -THIN]) {
      const face: At[] = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]
      const marks: [number, number][] = [[from + x0, y0], [from + x1, y0], [from + x1, y1], [from + x0, y1]]
      s.sheet('paper', z > 0 ? face : face.reverse(), z > 0 ? marks : marks.reverse(), colour)
    }
    const rim = (points: At[]) => s.sheet('paper', points, points.map(() => [PLAIN, 0] as const), EDGE)
    rim([[x0, y1, THIN], [x1, y1, THIN], [x1, y1, -THIN], [x0, y1, -THIN]])
    rim([[x1, y0, THIN], [x1, y0, -THIN], [x1, y1, -THIN], [x1, y1, THIN]])
    rim([[x0, y0, -THIN], [x0, y0, THIN], [x0, y1, THIN], [x0, y1, -THIN]])
  }
  s.place = was
}

/** A tower folded from one strip into six sides, with slots for windows, a collar cut into teeth, and a pointed roof. */
function tower(s: Solid, [x, z]: Flat, r: number, low: number, top: number, wall: string, roof: string, fine: boolean) {
  const corner = (i: number, out = 1): Flat => [x + Math.sin((i + 0.5) / 6 * 2 * Math.PI) * r * out, z + Math.cos((i + 0.5) / 6 * 2 * Math.PI) * r * out]
  const wide = r // a side of six is as long as its corner lies out
  for (let i = 0; i < 6; i++) {
    const [a, b] = [corner(i - 1), corner(i)]
    const seen = i !== 3 && fine
    const slot = wide * 0.15
    const [w0, w1] = [wide / 2 - slot, wide / 2 + slot]
    const rows = seen ? [top - 0.72, ...(top - low > 2 ? [top - 1.75] : [])].sort((p, q) => p - q) : []
    const pieces: Piece[] = rows.length ? [[0, w0, low, top], [w1, wide, low, top]] : [[0, wide, low, top]]
    let at = low
    for (const y of rows) {
      pieces.push([w0, w1, at, y])
      at = y + 0.36
    }
    if (rows.length) pieces.push([w0, w1, at, top])
    card(s, a, b, pieces, i % 2 ? wall : shade(wall, 0.94))
    // the collar stands out on a fold, and every other part of it is cut away
    const [c, d] = [corner(i - 1, 1.2), corner(i, 1.2)]
    s.sheet('paper', [[a[0], top - 0.16, a[1]], [b[0], top - 0.16, b[1]], [d[0], top + 0.04, d[1]], [c[0], top + 0.04, c[1]]], [[PLAIN, 0], [PLAIN + 1, 0], [PLAIN + 1, 0.2], [PLAIN, 0.2]], shade(wall, 0.86))
    const long = wide * 1.2
    card(s, c, d, fine ? [[0, long, top + 0.04, top + 0.16], [0, long * 0.24, top + 0.16, top + 0.3], [long * 0.44, long * 0.76, top + 0.16, top + 0.3]] : [[0, long, top + 0.04, top + 0.24]], wall)
  }
  // light from within, which shows through the slots
  s.lathe('warm', [x, z], [[r * 0.55, low + 0.2], [r * 0.55, top]], '#f0c67c', 6)
  const peak = top + 0.16 + r * 2.9
  for (let i = 0; i < 6; i++) {
    const [a, b] = [corner(i - 1, 1.08), corner(i, 1.08)]
    s.sheet('paper', [[a[0], top + 0.14, a[1]], [b[0], top + 0.14, b[1]], [x, peak, z]], [[PLAIN, 0], [PLAIN + 1, 0], [PLAIN + 0.5, 1]], i % 2 ? roof : shade(roof, 0.88))
    if (fine) s.pipe('paper', [[b[0], top + 0.14, b[1]], [x, peak, z]], 0.008, shade(roof, 1.25), 3) // the fold, where the colour has cracked
  }
  s.pipe('dressed', [[x, peak - 0.08, z], [x, peak + 0.5, z]], 0.014, '#8a7a5c', 4)
  s.sheet('paper', [[x, peak + 0.24, z], [x + 0.2, peak + 0.31, z + 0.05], [x + 0.2, peak + 0.43, z + 0.05], [x, peak + 0.5, z]], [[PLAIN, 0], [PLAIN + 0.2, 0], [PLAIN + 0.2, 0.2], [PLAIN, 0.2]], '#d2a03c')
  s.sheet('paper', [[x + 0.2, peak + 0.31, z + 0.05], [x + 0.44, peak + 0.37, z - 0.03], [x + 0.2, peak + 0.43, z + 0.05]], [[PLAIN, 0], [PLAIN + 0.2, 0], [PLAIN + 0.2, 0.2]], '#e0b85c')
}

/** A wall folded to and fro like a fan, with teeth along its head. */
function fan(s: Solid, x0: number, x1: number, z: number, y0: number, y1: number, n: number, colour: string, skip: readonly number[] = [], depth = 0.16) {
  const at = (i: number): Flat => [x0 + (x1 - x0) * i / n, z + (i % 2 ? depth : 0)]
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const low = skip.includes(i) ? y0 + 1.16 : y0
    card(s, a, b, [[0, long, low, y1], [long * 0.02, long * 0.3, y1, y1 + 0.2], [long * 0.54, long * 0.82, y1, y1 + 0.2]], i % 2 ? colour : shade(colour, 0.95))
  }
}

/** A flat shape cut out with scissors and stood up on a tab. */
function cut(s: Solid, points: readonly Flat[], z: number, colour: string) {
  const face = points.map(([x, y]): At => [x, y, z])
  const marks = points.map(([x, y]) => [PLAIN + x + 5, y] as const)
  s.sheet('paper', face, marks, colour)
  s.sheet('paper', points.map(([x, y]): At => [x * 1, y, z - THIN * 2]).reverse(), [...marks].reverse(), shade(colour, 0.9))
}

export function castle(s: Solid, fine: boolean) {
  s.place = placed(91.9, 30, { faces: TOWARDS - 4 })
  openBook(s, fine)
  const [ROSE, BLUE, SAND, SAGE, RED, PLUM] = ['#dba9a0', '#8fa5c9', '#e2c48d', '#a3b891', '#bf5340', '#7b4a72']
  // behind everything a hill and a wood, as a stage has them
  const hill = Array.from({ length: 13 }, (_, i): Flat => [-3 + i * 0.5, 0.95 + Math.sin(i * 0.52 + 0.5) * 0.35 + Math.sin(i / 12 * Math.PI) * 0.5])
  cut(s, [[-3, 0.4], [3, 0.4], ...hill.reverse()], -2.15, SAGE)
  for (const [x, y, r] of fine ? [[-2.6, 1.75, 0.42], [-1.95, 1.95, 0.36], [2.6, 1.7, 0.44], [2, 2.02, 0.34]] : []) {
    cut(s, [[x - 0.05, y - 1], [x + 0.05, y - 1], [x + 0.05, y], [x - 0.05, y]], -2, '#8a6a4c')
    cut(s, Array.from({ length: 12 }, (_, i): Flat => [x + Math.cos(i / 12 * 2 * Math.PI) * r * (i % 2 ? 1 : 0.84), y + Math.sin(i / 12 * 2 * Math.PI) * r * (i % 2 ? 1.15 : 0.95)]), -1.97, x < 0 ? '#7f9f72' : '#8fae7c')
  }
  fan(s, -1.5, 1.5, -1.35, 0.5, 2.3, 8, SAND, [])
  tower(s, [-0.85, -1.5], 0.36, 0.45, 3.1, SAND, '#3f5288', fine)
  tower(s, [0.72, -1.55], 0.42, 0.45, 3.7, '#a9c6c6', PLUM, fine)
  // the front wall leaves a gate open, whose two leaves are folded back, and lets a bridge down over the lines
  fan(s, -1.85, 1.85, -0.62, 0.55, 1.85, 10, BLUE, [4, 5])
  for (const side of [-1, 1]) {
    card(s, [side * 0.37, -0.6], [side * 0.62, -0.28], [[0, 0.4, 0.58, 1.68]], '#b98a4a', { printed: false })
    if (fine) for (let i = 1; i < 4; i++) card(s, [side * (0.37 + i * 0.062), -0.58 + i * 0.08], [side * (0.38 + i * 0.062), -0.565 + i * 0.08], [[0, 0.02, 0.6, 1.66]], '#8a6232', { printed: false })
    tower(s, [side * 2.05, -0.62], 0.46, 0.4, 2.65, ROSE, RED, fine)
  }
  s.box('paper', [-0.34, 0.5, -0.55], [0.34, 0.53, 0.55], '#c79a5c', 'b')
  s.sheet('warm', [[-0.4, 0.5, -0.9], [0.4, 0.5, -0.9], [0.4, 1.75, -0.9], [-0.4, 1.75, -0.9]], [[0, 0], [1, 0], [1, 1], [0, 1]], '#e9bd74')
  if (!fine) return
  // two paper clouds and a flight of folded birds, each on a wire too thin to mind
  for (const [x, y, z, r] of [[-1.7, 4.1, -1.9, 0.5], [2, 4.6, -1.7, 0.6]]) {
    cut(s, Array.from({ length: 18 }, (_, i): Flat => {
      const a = -i / 18 * 2 * Math.PI
      return [x - Math.cos(a) * r * 1.5 * (1 + 0.1 * Math.cos(a * 5)), y - Math.max(-0.35, Math.sin(a)) * r * 0.62 * (1 + 0.16 * Math.cos(a * 6))]
    }).reverse(), z, '#f1ede2')
    s.pipe('dressed', [[x, 0.6, z - 0.04], [x, y, z - 0.04]], 0.008, '#b9b2a2', 3)
  }
  for (const [x, y, z, turn] of [[-0.1, 4.6, -0.7, 0.5], [0.6, 5.1, -0.9, 0.8], [-0.9, 5, -1, 0.3], [-1.35, 3.7, -0.3, 1.2]]) {
    const [c, d] = [Math.cos(turn), Math.sin(turn)]
    const put = (a: number, h: number, b: number): At => [x + a * c - b * d, y + h, z + a * d + b * c]
    const marks = [[PLAIN, 0], [PLAIN + 1, 0], [PLAIN, 1]] as const
    for (const way of [-1, 1]) s.sheet('paper', [put(-0.2, 0, 0), put(0.2, 0, 0), put(0.03, 0.2, way * 0.36)], marks, way > 0 ? '#f4efe2' : '#dfe3e6')
    s.sheet('paper', [put(0.1, 0, 0), put(0.36, 0.16, 0), put(0.16, 0.02, 0)], marks, '#e9dfc8')
    s.sheet('paper', [put(-0.14, 0, 0), put(-0.38, 0.12, 0), put(-0.18, -0.03, 0)], marks, '#e9dfc8')
    s.pipe('dressed', [[x, 1, z], [x, y, z]], 0.005, '#b9b2a2', 3)
  }
}
