import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Kit, Profile } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import { PALE, SLATE, SOOT, STONE } from './measures'

// What the hotel has many of: round-headed windows, scrolled gables, ribbed domes, drum turrets, dormers and chimneys.

export const SAND = 'sandstone'
const TAU = Math.PI * 2

/** An upright prism of so many flat sides, each facing outwards squarely: the first towards v. Its radius is to the corners. */
export function prism(k: Faces, finish: string, [u, v]: Spot, sides: number, profile: Profile, colour: string, turn = 0) {
  const at = (r: number, y: number, i: number): Point => {
    const a = turn + (i - 0.5) / sides * TAU
    return [u + Math.sin(a) * r, y, v + Math.cos(a) * r]
  }
  for (let i = 0; i < sides; i++) for (let n = 1; n < profile.length; n++) {
    const [[r0, y0], [r1, y1]] = [profile[n - 1], profile[n]]
    if (r1 < 0.001) k.tri(finish, at(r0, y0, i), at(r0, y0, i + 1), [u, y1, v], colour)
    else if (r0 < 0.001) k.tri(finish, [u, y0, v], at(r1, y1, i + 1), at(r1, y1, i), colour)
    else k.quad(finish, at(r0, y0, i), at(r0, y0, i + 1), at(r1, y1, i + 1), at(r1, y1, i), colour)
  }
}

/** A limb between two points, round and closed at its ends, for figures of bronze and of flesh. */
export function limb(k: Faces, finish: string, a: Point, b: Point, r0: number, r1: number, colour: string, sides = 7) {
  const d: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...d)
  const w = d.map((n) => n / long) as unknown as Point
  const p: Point = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const turned = (m: Point, n: Point): Point => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]]
  const x = turned(p, w)
  const size = Math.hypot(...x)
  const s = x.map((n) => n / size) as unknown as Point
  const t = turned(w, s)
  /** A spot of its skin, and the way that faces. */
  const at = (i: number, along: number, r: number): [Point, Point] => {
    const [c, e] = [Math.cos(i / sides * TAU), Math.sin(i / sides * TAU)]
    const way: Point = [s[0] * c + t[0] * e, s[1] * c + t[1] * e, s[2] * c + t[2] * e]
    return [[a[0] + w[0] * along + way[0] * r, a[1] + w[1] * along + way[1] * r, a[2] + w[2] * along + way[2] * r], way]
  }
  const rings = [[-r0 * 0.55, r0 * 0.55], [0, r0], [long, r1], [long + r1 * 0.55, r1 * 0.55]] as const
  for (let n = 1; n < 4; n++) for (let i = 0; i < sides; i++) {
    const [[y0, q0], [y1, q1]] = [rings[n - 1], rings[n]]
    const corners = [at(i, y0, q0), at(i + 1, y0, q0), at(i + 1, y1, q1), at(i, y1, q1)]
    const [c0, c1, c2, c3] = corners.map(([spot]) => spot)
    const metres = [[0, 0], [1, 0], [1, 1], [0, 1]] as const
    k.quad(finish, c0, c1, c2, c3, colour, metres, corners.map(([, way]) => way))
  }
}

/** The stone that makes a square opening round at its head, and a moulding about it. `y1` is the top of the round. */
export function rounded(k: Kit, W: Wall, { s, w, y1, recess = 0.3 }: Opening, out: number, colour: string, moulded = k.fine) {
  const [r, N] = [w / 2, k.fine ? 8 : 5]
  const spring = y1 - r
  const at = (i: number, by: number, d: number): Point => {
    const t = i / N * Math.PI
    return W.at(s - Math.cos(t) * by, spring + Math.sin(t) * by, d)
  }
  for (let i = 0; i < N; i++) {
    const [a, b] = [-Math.cos(i / N * Math.PI) * r, -Math.cos((i + 1) / N * Math.PI) * r]
    k.quad(SAND, at(i + 1, r, out), at(i, r, out), W.at(s + a, y1, out), W.at(s + b, y1, out), colour)
    k.quad(SAND, at(i, r, out - recess), at(i, r, out), at(i + 1, r, out), at(i + 1, r, out - recess), SOOT)
    if (!moulded) continue
    k.quad(SAND, at(i + 1, r, out + 0.1), at(i, r, out + 0.1), at(i, r + 0.26, out + 0.1), at(i + 1, r + 0.26, out + 0.1), PALE)
    k.quad(SAND, at(i + 1, r + 0.26, out + 0.1), at(i, r + 0.26, out + 0.1), at(i, r + 0.26, out), at(i + 1, r + 0.26, out), PALE)
    k.quad(SAND, at(i, r, out), at(i, r, out + 0.1), at(i + 1, r, out + 0.1), at(i + 1, r, out), SOOT)
  }
  if (moulded) k.block(SAND, W, s - 0.17, s + 0.17, y1 - 0.06, y1 + 0.42, out, out + 0.2, PALE) // the keystone
}

/** Half the width of a scrolled gable at each height, from its foot to the top of its round head. */
const SCROLL: Profile = [[2.6, 0], [2.6, 0.7], [2.45, 1.15], [2.05, 1.5], [1.75, 2], [1.66, 2.6], [1.66, 3.3], [1.5, 3.42], [1.5, 3.75], [1.34, 4.25], [1, 4.75], [0.52, 5.08], [0.001, 5.2]]
/** A gable 5.2 wide and as high, with a window for its floor, a round one above, scrolled sides and a ball on top. It stands on nought and looks towards v. */
export function gable(k: Faces, fine: boolean) {
  const profile = fine ? SCROLL : SCROLL.filter((_, i) => ![2, 4, 7, 9, 11].includes(i))
  const D = 0.5
  profile.slice(1).forEach(([w1, y1], i) => {
    const [w0, y0] = profile[i]
    k.quad(SAND, [-w0, y0, 0], [w0, y0, 0], [w1, y1, 0], [-w1, y1, 0], STONE)
    k.quad(SAND, [w0, y0, -D], [-w0, y0, -D], [-w1, y1, -D], [w1, y1, -D], SOOT)
    for (const side of [1, -1]) {
      // the coping stands out a little in front and throws a line of shade
      const edge = (w: number, y: number, v: number): Point => [side * w, y, v]
      const face = (a: Point, b: Point, c: Point, d: Point, colour: string) => (side > 0 ? k.quad(SAND, a, b, c, d, colour) : k.quad(SAND, b, a, d, c, colour))
      face(edge(w0 + 0.06, y0 + 0.04, 0.16), edge(w0 + 0.06, y0 + 0.04, -D), edge(w1 + 0.06, y1 + 0.04, -D), edge(w1 + 0.06, y1 + 0.04, 0.16), PALE)
      face(edge(Math.max(0, w0 - 0.24), y0 - 0.1, 0.16), edge(w0 + 0.06, y0 + 0.04, 0.16), edge(w1 + 0.06, y1 + 0.04, 0.16), edge(Math.max(0, w1 - 0.24), y1 - 0.1, 0.16), PALE)
      if (fine) face(edge(Math.max(0, w0 - 0.24), y0 - 0.1, 0), edge(Math.max(0, w0 - 0.24), y0 - 0.1, 0.16), edge(Math.max(0, w1 - 0.24), y1 - 0.1, 0.16), edge(Math.max(0, w1 - 0.24), y1 - 0.1, 0), SOOT)
    }
  })
  k.box(SAND, [-1.8, 3.28, 0], [1.8, 3.46, 0.24], PALE, '')
  bull(k, 0, 4.15, 0.04, 0.36, fine)
  ball(k, [0, 5.15, -0.17], 0.27, fine)
  for (const u of [-2.3, 2.3]) ball(k, [u, 1.1, -0.17], 0.22, fine)
}

/** A small round window with its ring of stone, on a wall that looks towards v. */
function bull(k: Faces, u: number, y: number, v: number, r: number, fine: boolean) {
  const N = fine ? 10 : 6
  const at = (i: number, by: number, d: number): Point => [u + Math.sin(i / N * TAU) * by, y + Math.cos(i / N * TAU) * by, v + d]
  for (let i = 0; i < N; i++) {
    k.tri('lead', [u, y, v], at(i + 1, r, 0), at(i, r, 0), '#23262c')
    k.quad(SAND, at(i + 1, r, 0.1), at(i, r, 0.1), at(i, r + 0.2, 0.1), at(i + 1, r + 0.2, 0.1), PALE)
  }
}

/** A ball of stone on a short neck. */
export function ball(k: Faces, [u, y, v]: Point, r: number, fine: boolean) {
  k.lathe(SAND, u, v, fine ? [[r * 0.55, y - r * 0.2], [r * 0.5, y + r * 0.3], [r, y + r * 1.1], [r * 0.7, y + r * 1.85], [0, y + r * 2.15]] : [[r * 0.5, y], [r, y + r * 1.1], [0, y + r * 2.15]], PALE, fine ? 7 : 4)
}

/** A drum turret at a pavilion's corner, 1.8 across, on a tapering foot, under a cap of stone. It stands on nought, and its foot hangs 1.9 below. */
export function drum(k: Faces, fine: boolean) {
  const sides = fine ? 10 : 6
  k.lathe(SAND, 0, 0, [[0.16, -1.9], [0.5, -1.25], [0.62, -0.7], [0.94, -0.12], [0.94, 0.08]], SOOT, sides)
  k.lathe(SAND, 0, 0, [[0.86, 0.08], [0.86, 2.5]], STONE, sides)
  k.lathe(SAND, 0, 0, [[0.86, 2.5], [1.06, 2.66], [1.06, 2.86], [0.9, 2.95]], PALE, sides)
  k.lathe(SAND, 0, 0, fine ? [[0.9, 2.95], [0.84, 3.4], [0.62, 3.85], [0.3, 4.2], [0.16, 4.45]] : [[0.9, 2.95], [0.62, 3.85], [0.16, 4.45]], SOOT, sides)
  ball(k, [0, 4.4, 0], 0.24, fine)
  if (fine) for (let i = 0; i < 4; i++) { // dark slits
    const a = (i + 0.5) / 4 * TAU
    const [p, q] = [Math.sin(a), Math.cos(a)]
    const at = (s: number, y: number): Point => [p * 0.87 + q * s, y, q * 0.87 - p * s]
    k.quad('lead', at(-0.13, 0.75), at(0.13, 0.75), at(0.13, 1.95), at(-0.13, 1.95), '#24272c')
  }
}

/** The ribbed stone dome of a corner pavilion, on eight sides, 7 high with its lantern. It stands on nought. */
export function dome(k: Faces, fine: boolean) {
  const curve: Profile = fine ? [[4.75, 0.9], [4.62, 1.7], [4.2, 2.8], [3.5, 3.85], [2.5, 4.75], [1.35, 5.35], [0.95, 5.5]] : [[4.75, 0.9], [4.35, 2.5], [3.1, 4.3], [0.95, 5.5]]
  prism(k, SAND, [0, 0], 8, [[4.9, -0.6], [4.9, 0.35], [5.15, 0.45], [5.15, 0.8], [4.75, 0.9]], PALE)
  prism(k, SAND, [0, 0], 8, curve, STONE)
  for (let i = 0; i < 8; i++) { // ribs over the corners
    const a = (i + 0.5) / 8 * TAU
    const [p, q] = [Math.sin(a), Math.cos(a)]
    curve.slice(1).forEach(([r1, y1], n) => {
      const [r0, y0] = curve[n]
      const at = (r: number, y: number, s: number, lift: number): Point => [p * (r + lift) + q * s, y + lift * 0.6, q * (r + lift) - p * s]
      k.quad(SAND, at(r0, y0, -0.2, 0.17), at(r0, y0, 0.2, 0.17), at(r1, y1, 0.2, 0.17), at(r1, y1, -0.2, 0.17), PALE)
      if (!fine) return
      k.quad(SAND, at(r0, y0, 0.2, 0.17), at(r0, y0, 0.2, -0.1), at(r1, y1, 0.2, -0.1), at(r1, y1, 0.2, 0.17), SOOT)
      k.quad(SAND, at(r0, y0, -0.2, -0.1), at(r0, y0, -0.2, 0.17), at(r1, y1, -0.2, 0.17), at(r1, y1, -0.2, -0.1), SOOT)
    })
  }
  prism(k, SAND, [0, 0], 8, [[1.15, 5.4], [1.15, 5.65], [0.78, 5.7], [0.78, 6.6], [1, 6.7], [1, 6.85], [0.5, 7.25], [0.001, 7.5]], PALE)
  ball(k, [0, 7.4, 0], 0.26, fine)
}

/** The small window with a gable of its own in each face of a pavilion, over its eaves: 3 wide and 3.6 high. It looks towards v. */
export function lucarne(k: Faces, fine: boolean) {
  const [W, H, D] = [1.45, 2.5, 1.9]
  k.box(SAND, [-W, 0, -D], [W, H, 0], STONE)
  for (const u of [-1.28, 1.28]) k.box(SAND, [u - 0.2, 0, 0], [u + 0.2, H, 0.16], PALE)
  k.box(SAND, [-W - 0.15, H, -D], [W + 0.15, H + 0.24, 0.26], PALE, '')
  const [foot, top] = [H + 0.24, H + 1.35]
  k.tri(SAND, [-W - 0.15, foot, 0.1], [W + 0.15, foot, 0.1], [0, top, 0.1], STONE)
  for (const side of [-1, 1]) {
    const [a, b]: [Point, Point] = [[side * (W + 0.25), foot, 0.28], [0, top + 0.14, 0.28]]
    const back = (p: Point): Point => [p[0], p[1], -D]
    if (side > 0) k.quad(SAND, a, back(a), back(b), b, PALE)
    else k.quad(SAND, back(a), a, b, back(b), PALE)
  }
  bull(k, 0, 1.3, 0.02, 0.62, fine)
}

/** A dormer in the slates, 1.5 wide, looking towards v. Its back runs 1.6 into the roof. */
export function dormer(k: Kit, lit: boolean) {
  const [W, H, D] = [0.72, 1.55, 1.5]
  k.quad('white', [-W, 0, 0], [W, 0, 0], [W, H, 0], [-W, H, 0], '#cfc7b8')
  k.pane(wall([W, 0], [-W, 0]), 0.14, 2 * W - 0.14, 0.14, H - 0.14, 0.02, { nx: 2, ny: 2, floor: 4, dark: !lit })
  k.quad('lead', [W, 0, 0], [W, H - 1.5, -D * 0.1], [W, H, -D * 0.6], [W, H, 0], SLATE)
  k.quad('lead', [-W, H - 1.5, -D * 0.1], [-W, 0, 0], [-W, H, 0], [-W, H, -D * 0.6], SLATE)
  const peak: Point = [0, H + 0.62, 0.12]
  const back: Point = [0, H + 0.62, -D]
  k.tri('white', [-W - 0.1, H, 0.06], [W + 0.1, H, 0.06], [0, H + 0.58, 0.06], '#bdb4a4')
  k.quad('slate', [W + 0.16, H - 0.04, 0.12], [W + 0.16, H - 0.04, -D], back, peak, SLATE)
  k.quad('slate', [-W - 0.16, H - 0.04, -D], [-W - 0.16, H - 0.04, 0.12], peak, back, SLATE)
}

/** A chimney stack 1.5 by 3.5, with its ledges and a row of pots. It stands on nought and is 6.5 high. */
export function stack(k: Faces, fine: boolean) {
  const [u, v] = [0.75, 1.75]
  k.box(SAND, [-u, 0, -v], [u, 5.1, v], SOOT)
  k.box(SAND, [-u - 0.16, 0.9, -v - 0.16], [u + 0.16, 1.15, v + 0.16], PALE, '')
  k.box(SAND, [-u - 0.2, 4.5, -v - 0.2], [u + 0.2, 4.85, v + 0.2], PALE, '')
  for (let i = 0; i < 4; i++) k.lathe('pantile', 0, -1.25 + i * 0.84, fine ? [[0.24, 5.1], [0.18, 5.95], [0.24, 6.1], [0, 6.1]] : [[0.24, 5.1], [0.2, 6.1]], '#a5826a', fine ? 6 : 4)
}

/** A bracket cut like an S on its side, 0.9 high, that carries a balcony 1.1 deep. Its top is at nought, and it stands out towards v. */
export function bracket(k: Faces, fine: boolean) {
  const line = fine ? [[0.1, -0.95], [0.26, -0.86], [0.3, -0.68], [0.22, -0.52], [0.34, -0.36], [0.62, -0.28], [0.84, -0.24], [0.96, -0.12], [0.92, 0]] : [[0.1, -0.95], [0.3, -0.5], [0.92, -0.2], [0.92, 0]]
  const W = 0.15
  for (let i = 1; i < line.length; i++) {
    const [[v0, y0], [v1, y1]] = [line[i - 1], line[i]]
    k.quad(SAND, [-W, y0, v0], [W, y0, v0], [W, y1, v1], [-W, y1, v1], PALE)
    k.quad(SAND, [W, y0, v0], [W, y0, 0], [W, y1, 0], [W, y1, v1], STONE)
    k.quad(SAND, [-W, y0, 0], [-W, y0, v0], [-W, y1, v1], [-W, y1, 0], STONE)
  }
}

/** A carved shield between two scrolls and two sprays of leaves, 2 wide and 1.5 high, on a wall that looks towards v. Nobody's arms. */
export function shield(k: Faces) {
  const edge = [[0, -0.62], [0.3, -0.42], [0.46, -0.1], [0.46, 0.34], [0.3, 0.44], [0, 0.4]] as const
  for (let i = 1; i < edge.length; i++) for (const way of [1, -1]) {
    const [[u0, y0], [u1, y1]] = [edge[i - 1], edge[i]]
    const [a, b, c]: Point[] = [[way * u0, y0, 0.14], [way * u1, y1, 0.14], [0, 0, 0.26]]
    const [p, q]: Point[] = [[way * u0 * 1.12, y0 * 1.12, 0], [way * u1 * 1.12, y1 * 1.12, 0]]
    if (way > 0) {
      k.tri(SAND, a, b, c, PALE)
      k.quad(SAND, p, q, b, a, SOOT)
    } else {
      k.tri(SAND, b, a, c, PALE)
      k.quad(SAND, q, p, a, b, SOOT)
    }
  }
  for (const way of [1, -1]) {
    const curl = [[0.5, 0.46], [0.66, 0.34], [0.64, 0.1], [0.54, -0.1], [0.66, -0.32], [0.5, -0.5]] as const
    for (let i = 1; i < curl.length; i++) limb(k, SAND, [way * curl[i - 1][0], curl[i - 1][1], 0.1], [way * curl[i][0], curl[i][1], 0.1], 0.075, 0.075, PALE, 5)
    for (let i = 0; i < 5; i++) limb(k, SAND, [way * (0.7 + i * 0.1), -0.34 + i * 0.1, 0.06], [way * (0.84 + i * 0.1), -0.1 + i * 0.1, 0.1], 0.07, 0.03, PALE, 5)
  }
  limb(k, SAND, [-0.2, 0.56, 0.1], [0.2, 0.56, 0.1], 0.09, 0.09, PALE, 6)
  for (const u of [-0.16, 0, 0.16]) limb(k, SAND, [u, 0.6, 0.1], [u * 1.3, 0.78, 0.1], 0.05, 0.03, PALE, 5)
}

/** A garland of fruit and leaves that hangs between two knots, 2.6 wide. */
export function garland(k: Faces) {
  const at = (t: number): Point => [(t - 0.5) * 2.4, -0.62 * (1 - (t * 2 - 1) ** 2), 0.1]
  const n = 8
  for (let i = 0; i < n; i++) limb(k, SAND, at(i / n), at((i + 1) / n), 0.07 + 0.06 * Math.sin((i + 0.5) / n * Math.PI), 0.07 + 0.06 * Math.sin((i + 1) / n * Math.PI), PALE, 6)
  for (const u of [-1.2, 1.2]) {
    limb(k, SAND, [u, 0.02, 0.1], [u, 0.1, 0.1], 0.13, 0.11, PALE, 6)
    limb(k, SAND, [u, -0.06, 0.08], [u * 1.06, -0.62, 0.06], 0.07, 0.04, PALE, 5)
  }
}
