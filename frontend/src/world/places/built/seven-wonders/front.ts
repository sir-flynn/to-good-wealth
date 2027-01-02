import type { Point, Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import type { Kit, Profile } from '../../kit/building/Kit'
import { capital, column, eagle, type Fine, GRIFFINS, type Lump, relief, RIDER, tongues, WINGED, WOMAN } from './carving'
import { BACK, BANDED, BEAM, CARVED, COLUMNS, CORNICE, DEEP, GABLE, HALF, LINTEL, NICHE, PALE, PAVILION, PEAKS, PORCH, SHADE, STEP, TEMPLE, UPPER, UPPER_BEAM, UPPER_CORNICE } from './measures'
import { noise, rough, smooth } from '../../kit/noise'
import { between, type Sheets, tone } from './sheets'

const STONE = 'carved'
/** The faces of the lower beam and of the upper pavilions, from the axis of the columns. */
const [LOWER, UPPER_FACE] = [0.62, 0.2]
/** Where a cornice keeps the sun off whatever is under it. */
const UNDER = '#a26956'

/** What lies on columns: a beam in two bands, a frieze, a row of teeth, and a cornice. Its line runs with the outside on its left. */
function entablature(k: Kit, line: readonly Spot[], y: number, [beam, frieze, top]: readonly [number, number, number], out: number, teeth = 0.5) {
  const [a, b, c] = [y + beam, y + beam + frieze, y + beam + frieze + top]
  const bands: [Profile, string][] = [
    [[[0, y], [0, y + beam * 0.44]], CARVED], [[[0.05, y + beam * 0.44], [0.05, y + beam * 0.86]], PALE], [[[0.05, y + beam * 0.86], [0.14, y + beam * 0.9], [0.14, a], [0.02, a]], PALE],
    [[[0.02, a], [0.02, a + frieze * 0.52]], CARVED], [[[0.02, a + frieze * 0.52], [0.02, b]], UNDER],
    [[[0.02, b], [0.12, b + top * 0.06], [0.12, b + top * 0.4]], SHADE], [[[0.12, b + top * 0.4], [out, b + top * 0.46]], SHADE], [[[out, b + top * 0.46], [out, b + top * 0.68], [out + 0.1, b + top * 0.9], [out + 0.1, c]], PALE], [[[out + 0.1, c], [-0.3, c + 0.02]], PALE],
  ]
  for (const [profile, colour] of bands) k.sweep(STONE, line, profile, colour, false)
  if (!k.fine) return
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    const [s, t] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    const count = Math.round(long / teeth)
    for (let n = 0; n < count; n++) tooth(k, [p[0] + s * (n + 0.5) * long / count, p[1] + t * (n + 0.5) * long / count], [s, t], teeth * 0.28, b + top * 0.08, b + top * 0.38, 0.12, 0.34)
  }
}
/** One tooth of a cornice, which stands out to the left of its way. */
function tooth(k: Kit, [u, v]: Spot, [s, t]: Spot, half: number, y0: number, y1: number, inner: number, outer: number) {
  const at = (along: number, y: number, out: number): Point => [u + s * along + t * out, y, v + t * along - s * out]
  k.quad(STONE, at(half, y0, outer), at(-half, y0, outer), at(-half, y1, outer), at(half, y1, outer), CARVED)
  k.quad(STONE, at(-half, y0, outer), at(-half, y0, inner), at(-half, y1, inner), at(-half, y1, outer), CARVED)
  k.quad(STONE, at(half, y0, inner), at(half, y0, outer), at(half, y1, outer), at(half, y1, inner), CARVED)
  k.quad(STONE, at(half, y0, inner), at(-half, y0, inner), at(-half, y0, outer), at(half, y0, outer), SHADE)
}

/** An upright face that looks towards v, in squares, so that it can be darker in its corners. */
function face(sheets: Sheets, u0: number, u1: number, y0: number, y1: number, v: number, colour: string, step = 1.2, dark: (u: number, y: number) => number = () => 1) {
  const [columns, rows] = [Math.max(1, Math.round((u1 - u0) / step)) + 1, Math.max(1, Math.round((y1 - y0) / step)) + 1]
  sheets.net(STONE, rows, columns, (i, j) => [u0 + (u1 - u0) * j / (columns - 1), y0 + (y1 - y0) * i / (rows - 1), v], (_, __, [u, y]) => tone(colour, dark(u, y)))
}
/** One that looks along u, towards more of it for a side of 1. */
function flank(sheets: Sheets, u: number, side: 1 | -1, v0: number, v1: number, y0: number, y1: number, colour: string, dark: (v: number, y: number) => number = () => 1) {
  const [columns, rows] = [Math.max(2, Math.round((v1 - v0) / 1.2) + 1), Math.max(2, Math.round((y1 - y0) / 1.2) + 1)]
  sheets.net(STONE, rows, columns, (i, j) => [u, y0 + (y1 - y0) * i / (rows - 1), side > 0 ? v1 + (v0 - v1) * j / (columns - 1) : v0 + (v1 - v0) * j / (columns - 1)], (_, __, [, y, v]) => tone(colour, dark(v, y)))
}

/** The slope of a gable from its low end to its high one, with a moulding that stands out, and its underside. The high end may be a sheer cut. */
function raking(k: Kit, [u0, y0]: Spot, [u1, y1]: Spot, front: number, out: number, thick: number, back: number) {
  const right = u1 > u0
  const quad = (a: Point, b: Point, c: Point, d: Point, colour: string) => (right ? k.quad(STONE, a, b, c, d, colour) : k.quad(STONE, b, a, d, c, colour))
  const [h, f] = [thick, front + out]
  quad([u0, y0, f], [u1, y1, f], [u1, y1 + h * 0.45, f], [u0, y0 + h * 0.45, f], CARVED)
  quad([u0, y0 + h * 0.45, f], [u1, y1 + h * 0.45, f], [u1, y1 + h, f + 0.12], [u0, y0 + h, f + 0.12], PALE)
  quad([u0, y0 + h, f + 0.12], [u1, y1 + h, f + 0.12], [u1, y1 + h, back], [u0, y0 + h, back], PALE)
  quad([u0, y0, front], [u1, y1, front], [u1, y1, f], [u0, y0, f], SHADE)
  if (!k.fine) return
  const count = Math.round(Math.hypot(u1 - u0, y1 - y0) / 0.55)
  for (let n = 0; n < count; n++) { // its teeth stand upright
    const t = (n + 0.5) / count
    const [u, y] = [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t]
    k.quad(STONE, [u - 0.14, y - 0.26, front + 0.22], [u + 0.14, y - 0.26, front + 0.22], [u + 0.14, y + 0.08, front + 0.22], [u - 0.14, y + 0.08, front + 0.22], CARVED)
    k.quad(STONE, [u - 0.14, y - 0.26, front], [u + 0.14, y - 0.26, front], [u + 0.14, y - 0.26, front + 0.22], [u - 0.14, y - 0.26, front + 0.22], SHADE)
  }
}

/** A tall door with a frame and a cornice of its own, black within, in a wall that looks towards v, or along u. */
function door(k: Kit, at: (along: number, y: number, out: number) => Point, half: number, y0: number, y1: number, frame: number) {
  const block = (a: number, b: number, h0: number, h1: number, out: number, colour: string) => {
    k.quad(STONE, at(a, h0, out), at(b, h0, out), at(b, h1, out), at(a, h1, out), colour)
    k.quad(STONE, at(a, h0, 0), at(a, h0, out), at(a, h1, out), at(a, h1, 0), colour)
    k.quad(STONE, at(b, h0, out), at(b, h0, 0), at(b, h1, 0), at(b, h1, out), colour)
    k.quad(STONE, at(a, h1, out), at(b, h1, out), at(b, h1, 0), at(a, h1, 0), colour)
    k.quad(STONE, at(a, h0, 0), at(b, h0, 0), at(b, h0, out), at(a, h0, out), SHADE)
  }
  k.quad('dark', at(-half, y0, 0.02), at(half, y0, 0.02), at(half, y1, 0.02), at(-half, y1, 0.02), DEEP)
  for (const side of [-1, 1]) {
    const [a, b] = side < 0 ? [-half - frame, -half] : [half, half + frame]
    block(a, b, y0, y1 + frame, 0.22, BANDED)
    block(side < 0 ? a + frame * 0.55 : a, side < 0 ? b : b - frame * 0.55, y0, y1 + frame * 0.45, 0.3, CARVED)
  }
  block(-half, half, y1, y1 + frame, 0.22, BANDED)
  block(-half - frame * 1.1, half + frame * 1.1, y1 + frame * 1.25, y1 + frame * 2.1, 0.16, SHADE)
  block(-half - frame * 1.6, half + frame * 1.6, y1 + frame * 2.1, y1 + frame * 2.7, 0.55, CARVED)
}

function lower(k: Kit, sheets: Sheets, fine: Fine) {
  const { half, back } = PORCH
  const grain = [0.27, 0.24, 0.13, 0.1][fine]
  sheets.group = 'lower storey'
  for (const side of [-1, 1]) for (const [i, at] of COLUMNS.entries()) {
    const sunk = i === 2
    column(sheets, side * at, 0, STEP, BEAM, 0.68, 0.575, fine, sunk ? { from: -Math.PI / 2, to: Math.PI / 2 } : {})
  }
  // the step, worn hollow in the middle, and the floor of the porch
  const wide = HALF + 0.6
  sheets.net(STONE, 5, 27, (i, j) => {
    const u = -wide + wide * 2 * j / 26
    const worn = rough(u * 0.4, i, 3, 2) * 0.16 - 0.1 * smooth(4, 0, Math.abs(u))
    return [u, [-0.2, 0.34 + worn, STEP + worn * 0.3, STEP, STEP][i], [2.25, 2.1 + worn, 1.8, 0.4, back][i]]
  }, (i) => tone(i < 2 ? '#a86a58' : '#bb826f', i === 4 ? 0.62 : 1))
  // the wall on either side of the porch, with a rider who leads his horse between two columns
  const near = (u: number, y: number) => 1 - 0.24 * smooth(1.5, 0.5, Math.min(...COLUMNS.map((c) => Math.abs(Math.abs(u) - c)))) - 0.22 * smooth(1.6, 0, y - STEP) - 0.2 * smooth(10.8, 12.4, y)
  for (const side of [-1, 1] as const) {
    const [a, b] = [side * half, side * (HALF + 0.05)]
    face(sheets, Math.min(a, b), Math.max(a, b), STEP - 0.4, BEAM, 0, CARVED, 0.6, near)
    flank(sheets, side * half, -side as 1 | -1, back, 0, STEP, BEAM, BANDED, (v, y) => 0.42 + 0.58 * smooth(-4.5, 0, v) * (1 - 0.3 * smooth(9, 12.5, y)))
    k.group = 'lower storey'
    k.box(STONE, [side * 8.6 - 1.36, STEP, 0], [side * 8.6 + 1.36, STEP + 1.2, 0.55], BANDED)
    k.box(STONE, [side * 8.6 - 1.44, STEP + 1.2, 0], [side * 8.6 + 1.44, STEP + 1.42, 0.64], CARVED)
    relief(sheets, [side * 8.6, STEP + 1.4, 0.03], 2.7, 3.5, RIDER, grain, { flip: side > 0, wear: 0.12, seed: side })
    const into = (along: number, y: number, out: number): Point => [side * (half - out), y, -3.4 + along * side]
    door(k, into, 1, STEP, STEP + 4.2, 0.36)
  }
  // the porch: its back, its ceiling, and six worn steps to the door
  face(sheets, -half, half, STEP, BEAM, back, BANDED, 1.2, (u, y) => 0.46 - 0.16 * smooth(4, 7, Math.abs(u)) - 0.12 * smooth(8, 12.5, y))
  k.group = 'porch'
  soffit(k, STONE, [[-half, back], [half, back], [half, LOWER], [-half, LOWER]], BEAM, '#7a4a3e')
  for (const side of [-1, 1]) soffit(k, STONE, [[side * half, 0], [side * HALF, 0], [side * HALF, LOWER], [side * half, LOWER]], BEAM, '#8a5648')
  const SILL = STEP + 1.2
  for (let i = 0; i < 6; i++) k.box(STONE, [-2.3 - i * 0.02, STEP, back], [2.3 + i * 0.02, SILL - i * 0.2, back + 0.5 + i * 0.36], i % 2 ? '#8d5d4e' : '#966454')
  door(k, (along, y, out) => [along, y, back + out], 1.65, SILL, SILL + 7, 0.6)
  // the beam, its frieze of griffins and vases, and the cornice
  const line: Spot[] = [[HALF, -0.1], [HALF, LOWER], [-HALF, LOWER], [-HALF, -0.1]]
  k.group = 'lower beam'
  entablature(k, line, BEAM, [0.9, 1.2, 0.8], 0.72)
  for (let i = 0; i < 8; i++) relief(sheets, [-HALF + (i + 0.5) * HALF / 4, BEAM + 0.94, LOWER + 0.03], HALF / 4, 1.1, GRIFFINS, [0.22, 0.16, 0.09, 0.065][fine], { wear: 0.03, seed: i, colour: '#bd806c' })
}

/** The gable over the middle four columns, and the plain band behind it. */
function gable(k: Kit, sheets: Sheets, fine: Fine) {
  const [half, foot, front] = [7.25, CORNICE, LOWER + 0.02]
  k.group = 'lower gable'
  k.tri(STONE, [-half, foot, front], [half, foot, front], [0, GABLE - 0.35, front], '#b27562')
  const rise = GABLE - 0.5 - foot
  for (const side of [-1, 1]) raking(k, [side * (half + 0.35), foot - 0.05], [0, foot + rise + 0.05], front, 0.66, 0.5, -0.1)
  // scrolls of leaves about a round boss in the middle of it
  const curls = Array.from({ length: 4 }, (_, i) => [-1, 1].map((side): Lump => [side * (i + 1) * 0.98, 0.95 - i * 0.14, 0.42 - i * 0.05, 0.36 - i * 0.055, side * 0.5, 0.17])).flat()
  relief(sheets, [0, foot + 0.06, front + 0.02], 10.6, 1.9, [[0, 0.95, 0.5, 0.5, 0, 0.26], ...curls], [0.3, 0.2, 0.11, 0.09][fine], { wear: 0.02, colour: '#b27562' })
  sheets.group = 'lower gable'
  // a leaf on its peak and at either end
  for (const [u, y, size] of [[0, GABLE, 0.95], [-half - 0.1, foot + 0.42, 0.8], [half + 0.1, foot + 0.42, 0.8]]) {
    for (const [turn, high, wide] of [[0, 1.15, 0.28], [0.75, 0.85, 0.24], [-0.75, 0.85, 0.24], [1.4, 0.6, 0.2], [-1.4, 0.6, 0.2]]) sheets.lump(STONE, [u + Math.sin(turn) * 0.42 * size, y + high * 0.42 * size, 0.95], [wide * size * (1 + Math.abs(turn) * 0.5), high * 0.46 * size, 0.2], tone(CARVED, 0.95), fine > 1 ? 8 : 5)
  }
  k.group = 'attic'
  face(sheets, -HALF, HALF, CORNICE, UPPER - 0.5, -0.1, CARVED, 0.9, (u, y) => 0.95 - 0.34 * smooth(1.7, 0, y - CORNICE - Math.max(0, GABLE - CORNICE - Math.abs(u) * 0.38)))
  const line: Spot[] = [[HALF, -0.6], [HALF, -0.1], [-HALF, -0.1], [-HALF, -0.6]]
  k.sweep(STONE, line, [[0, UPPER - 0.62], [0.14, UPPER - 0.52], [0.14, UPPER - 0.4], [0.46, UPPER - 0.34]], SHADE, false)
  k.sweep(STONE, line, [[0.46, UPPER - 0.34], [0.46, UPPER - 0.16], [0.56, UPPER]], PALE, false)
  sheets.net(STONE, 4, 21, (i, j) => [-HALF + HALF * 2 * j / 20, UPPER, [0.46, -0.2, -1.6, BACK][i]], (i) => tone('#bd8571', [1, 0.95, 0.75, 0.6][i]))
}

/** A pavilion of the upper storey, and the half gable over it that ends in a sheer cut. */
function pavilion(k: Kit, sheets: Sheets, side: 1 | -1, fine: Fine) {
  const { columns, from, to } = PAVILION
  const [front, grain] = [-0.35, [0.27, 0.24, 0.13, 0.1][fine]]
  sheets.group = 'pavilions'
  k.group = 'pavilions'
  const order = (a: number, b: number): [number, number] => (side > 0 ? [a, b] : [-b, -a])
  const [u0, u1] = order(from, to)
  for (const u of columns) {
    k.box(STONE, [side * u - 0.72, UPPER - 0.1, front - 0.4], [side * u + 0.72, UPPER + 0.55, front + 0.74], CARVED)
    column(sheets, side * u, front, UPPER + 0.55, UPPER_BEAM, 0.5, 0.43, fine, { base: 0.45, head: 1.15, low: CARVED })
  }
  const dark = (u: number, y: number) => 0.92 - 0.3 * smooth(1, 0.3, Math.min(...columns.map((c) => Math.abs(Math.abs(u) - c)))) - 0.26 * smooth(25, 28, y)
  face(sheets, u0, u1, UPPER, UPPER_BEAM, front - 0.6, CARVED, 0.6, dark)
  flank(sheets, side * from, -side as 1 | -1, BACK, front - 0.6, UPPER, UPPER_BEAM, BANDED, (v) => 0.6 + 0.35 * smooth(BACK, -1, v))
  const middle = side * (columns[0] + columns[1]) / 2
  k.box(STONE, [middle - 0.95, UPPER, front - 0.6], [middle + 0.95, UPPER + 1.5, front + 0.34], BANDED)
  k.box(STONE, [middle - 1.05, UPPER + 1.5, front - 0.6], [middle + 1.05, UPPER + 1.72, front + 0.44], CARVED)
  relief(sheets, [middle, UPPER + 1.7, front - 0.56], 2.6, 4.2, WINGED, grain, { flip: side > 0, wear: 0.1, seed: 4 + side })
  // the beam goes round its inner corner to the wall behind
  const [a, b] = [side * (from - 0.1), side * (to + 0.3)]
  const line: Spot[] = side > 0 ? [[b, UPPER_FACE], [a, UPPER_FACE], [a, BACK]] : [[a, BACK], [a, UPPER_FACE], [b, UPPER_FACE]]
  entablature(k, line, UPPER_BEAM, [0.62, 0.72, 0.66], 0.55, 0.46)
  soffit(k, STONE, [[a, front - 0.6], [b, front - 0.6], [b, UPPER_FACE], [a, UPPER_FACE]], UPPER_BEAM, '#8a5648')
  if (fine) for (let i = 0; i < 2; i++) relief(sheets, [side * (from + 1.55 + i * 3.05), UPPER_BEAM + 0.63, UPPER_FACE + 0.03], 3, 0.7, GRIFFINS.map(([x, y, rx, ry, turn, out]) => [x * 0.9, y * 0.66, rx * 0.8, ry * 0.62, turn, out * 0.7] as const), [0, 0.16, 0.09, 0.07][fine], { wear: 0.02, seed: 20 + i, colour: '#bd806c' })
  // the half gable: it climbs towards the middle and stops
  const [low, high, face_] = [side * (to + 0.5), side * (from - 0.35), UPPER_FACE + 0.02]
  const foot = UPPER_CORNICE
  const peak = PEAKS - 0.5
  if (side > 0) k.tri(STONE, [high, foot, face_], [low, foot, face_], [high, peak, face_], '#b27562')
  else k.tri(STONE, [low, foot, face_], [high, foot, face_], [high, peak, face_], '#b27562')
  raking(k, [low, foot - 0.02], [high, peak], face_, 0.5, 0.5, BACK)
  const cut: Point[] = [[high, foot, BACK], [high, foot, face_ + 0.5], [high, peak + 0.5, face_ + 0.6], [high, peak + 0.5, BACK]]
  if (side > 0) k.quad(STONE, cut[0], cut[1], cut[2], cut[3], CARVED)
  else k.quad(STONE, cut[1], cut[0], cut[3], cut[2], CARVED)
  k.quad(STONE, [Math.min(low, high), foot + 0.02, face_ + 0.55], [Math.max(low, high), foot + 0.02, face_ + 0.55], [Math.max(low, high), foot + 0.02, face_], [Math.min(low, high), foot + 0.02, face_], PALE)
  eagle(sheets, [side * (from + 0.35), PEAKS - 0.1, -0.5], fine)
  eagle(sheets, [side * (to - 0.1), foot + 0.72, -0.45], fine)
  // a pillar that was begun above it and never cut free
  const [p0, p1] = order(8, 9.9)
  const rising = (t: number) => 31.3 + (LINTEL + 1.6 - 31.3) * t
  for (const [x0, x1, v0] of [[p0, p1, BACK + 1.25]]) {
    face(sheets, x0, x1, rising(0), rising(1), v0, '#bb7d69', 0.9, (_, y) => 1 - 0.45 * smooth(38, 45, y))
    flank(sheets, x0, -1, BACK - 0.3, v0, rising(0), rising(1), '#a96b58')
    flank(sheets, x1, 1, BACK - 0.3, v0, rising(0), rising(1), '#a96b58')
  }
}

/** The round temple in the middle, with its tent of a roof, its capital and its urn. */
function temple(k: Kit, sheets: Sheets, fine: Fine) {
  sheets.group = 'round temple'
  k.group = 'round temple'
  const sides = [16, 20, 36, 44][fine]
  const at = TEMPLE
  const turned = (profile: readonly (readonly [number, number])[], colour: string, by = 1) => sheets.turned(STONE, 0, at, profile, tone(colour, by), sides)
  turned([[3.5, UPPER - 0.1], [3.5, UPPER + 0.34], [3.36, UPPER + 0.42], [3.36, UPPER + 0.6], [2, UPPER + 0.62]], CARVED)
  sheets.turned(STONE, 0, at, Array.from({ length: 9 }, (_, i) => [2.3, UPPER + 0.5 + i * 1.07] as const), (_, __, [u, y]) => tone('#bd806c', 0.9 - 0.3 * smooth(25, 28, y) - 0.16 * smooth(1.2, 2.3, Math.abs(u))), sides)
  const spread = Math.asin(1.75 / 2.8)
  for (const turn of [-spread, spread, -spread * 2.75, spread * 2.75]) column(sheets, Math.sin(turn) * 2.8, at + Math.cos(turn) * 2.8, UPPER + 0.6, UPPER_BEAM, 0.48, 0.41, fine, { base: 0.42, head: 1.15, low: CARVED })
  // the woman between the columns
  k.box(STONE, [-0.95, UPPER + 0.5, 0], [0.95, UPPER + 2.1, 0.5], BANDED)
  k.box(STONE, [-1.05, UPPER + 2.1, 0], [1.05, UPPER + 2.34, 0.6], CARVED)
  relief(sheets, [0, UPPER + 2.3, 0], 2.1, 4.25, WOMAN, [0.3, 0.2, 0.11, 0.085][fine], { wear: 0.09, seed: 2 })
  // its beam is a ring
  const [y, r] = [UPPER_BEAM, 3.2]
  turned([[2.3, y], [r, y]], '#8a5648')
  turned([[r, y], [r, y + 0.3], [r + 0.05, y + 0.31], [r + 0.05, y + 0.56], [r + 0.14, y + 0.62], [r + 0.14, y + 0.7], [r + 0.02, y + 0.71]], CARVED, 1.05)
  turned([[r + 0.02, y + 0.71], [r + 0.02, y + 1.05]], CARVED, 0.95)
  turned([[r + 0.02, y + 1.05], [r + 0.02, y + 1.42]], UNDER)
  turned([[r + 0.02, y + 1.42], [r + 0.12, y + 1.46], [r + 0.12, y + 1.66], [r + 0.5, y + 1.72]], SHADE)
  turned([[r + 0.5, y + 1.72], [r + 0.5, y + 1.9], [r + 0.58, y + 2.06], [r + 0.58, y + 2.2], [r - 0.1, y + 2.24]], PALE)
  const ring = (count: number, radius: number, high: number) => Array.from({ length: count }, (_, i): readonly [Point, number] => {
    const turn = (i + 0.5) / count * Math.PI - Math.PI / 2
    return [[Math.sin(turn) * radius, high, at + Math.cos(turn) * radius], turn]
  })
  if (k.fine) for (const [[u, high, v], turn] of ring(22, r, 0)) tooth(k, [u, v], [-Math.cos(turn), Math.sin(turn)], 0.12, y + 1.48 + high, y + 1.66, 0.1, 0.34)
  if (fine) for (let i = 0; i < 9; i++) { // swags of fruit on its frieze
    const turn = (i - 4) * 0.36
    const spot = (t: number): Point => [Math.sin(turn + t * 0.16) * (r + 0.06), y + 1.3 - 0.34 * (1 - t * t), at + Math.cos(turn + t * 0.16) * (r + 0.06)]
    sheets.limb(STONE, [-1, -0.5, 0, 0.5, 1].map(spot), [0.05, 0.09, 0.12, 0.09, 0.05], tone(CARVED), 5)
  }
  tongues(sheets, ring(fine > 1 ? 26 : 14, r + 0.34, y + 2.2), fine > 1 ? 0.36 : 0.6, 0.5)
  // a tent of stone, a capital over it, and the urn that was shot at for the gold in it
  const tent = Array.from({ length: 9 }, (_, i): [number, number] => [0.78 + 2.62 * (1 - i / 8) ** 1.9, y + 2.25 + 2.35 * i / 8])
  sheets.turned(STONE, 0, at, tent, (i) => tone('#c58773', 0.86 + i * 0.03), sides)
  const neck = y + 4.5
  turned([[0.95, neck - 0.1], [0.95, neck + 0.12], [0.7, neck + 0.2], [0.66, neck + 0.9]], CARVED)
  capital(sheets, 0, at, neck + 0.8, 0.66, 1.75, fine)
  const urn = neck + 2.55
  turned([[0.75, urn], [0.75, urn + 0.16], [0.42, urn + 0.3], [0.34, urn + 0.5], [0.5, urn + 0.66], [0.86, urn + 1], [1.07, urn + 1.42], [1.1, urn + 1.8], [1, urn + 2.14], [0.76, urn + 2.4], [0.6, urn + 2.52], [0.64, urn + 2.62], [0.5, urn + 2.72], [0.3, urn + 2.95], [0.24, urn + 3.15], [0.32, urn + 3.28], [0.26, urn + 3.42], [0, urn + 3.5]], '#c98f7c', 1.04)
  if (fine > 1) for (let i = 0; i < 26; i++) { // the pits that the bullets left
    const [turn, h] = [noise(i, 1, 1) * 3 - 1.5, urn + 0.95 + noise(i, 5, 2) * 1.3]
    sheets.lump(STONE, [Math.sin(turn) * 1.05, h, at + Math.cos(turn) * 1.05], [0.06, 0.06, 0.03], tone(SHADE, 0.5), 5)
  }
}

/** The wall behind the upper storey, up to the raw rock, and the strips on either side where the masons climbed. */
function behind(k: Kit, sheets: Sheets, fine: Fine) {
  sheets.group = 'back wall'
  k.group = 'back wall'
  const shaded = (u: number, y: number) => (0.94 - 0.5 * smooth(34, 45, y)) * (1 - 0.3 * smooth(3.6, 2.2, Math.abs(u)) * smooth(40, 36, y)) - 0.1 * smooth(23, 19, y)
  const [columns, rows] = [25, 26]
  sheets.net('tooled', rows, columns, (i, j) => {
    const [u, y] = [-HALF + HALF * 2 * j / (columns - 1), UPPER + (LINTEL + 3 - UPPER) * i / (rows - 1)]
    return [u, y, BACK + rough(u * 0.3, y * 0.3, 5, 3) * 0.9 * smooth(33, 42, y)]
  }, (_, __, [u, y]) => between(tone('#bb7d69', shaded(u, y)), tone('#a86655', shaded(u, y)), smooth(34, 42, y)))
  for (const side of [-1, 1] as const) {
    // thin half columns and a winged figure between the round temple and the pavilion
    column(sheets, side * 5.55, BACK, UPPER, UPPER_BEAM, 0.42, 0.37, fine ? (fine - 1) as Fine : 0, { base: 0.4, head: 1.1, low: CARVED, from: -Math.PI / 2, to: Math.PI / 2 })
    k.box(STONE, [side * 4.05 - 0.75, UPPER, BACK], [side * 4.05 + 0.75, UPPER + 1.9, BACK + 0.5], BANDED)
    relief(sheets, [side * 4.05, UPPER + 1.88, BACK + 0.02], 2.1, 4, WINGED, [0.34, 0.24, 0.14, 0.11][fine], { flip: side < 0, seed: 8 + side })
    const beam: Spot[] = side > 0 ? [[6.1, BACK], [2, BACK]] : [[-2, BACK], [-6.1, BACK]]
    entablature(k, beam, UPPER_BEAM, [0.62, 0.72, 0.66], 0.4, 0.46)
    // the strip of dressed rock beside the front, and its two ladders of footholds
    const [a, b] = side > 0 ? [HALF, NICHE] : [-NICHE, -HALF]
    const top = LINTEL + 2.5
    sheets.net('tooled', 31, 4, (i, j) => [a + (b - a) * j / 3, -0.3 + (top + 0.3) * i / 30, -0.2 + rough(i * 0.4, j, side, 2) * 0.12 * (j === 1 || j === 2 ? 1 : 0)], (i, j) => tone('#b47765', 0.86 + 0.14 * noise(i * 0.5, j, side) - 0.22 * smooth(25, 30, i)))
    flank(sheets, side * HALF, -side as 1 | -1, BACK, -0.2, UPPER, top, '#a96b58', (v) => 0.7 + 0.25 * smooth(BACK, -0.5, v))
    for (let y = 3.2; y < 37; y += 0.82) for (const along of [0.62, 1.38]) {
      if (noise(y * 3, along * 7, side) > 0.78) continue // worn away
      const u = side * (HALF + along) + noise(y * 2, along, 3) * 0.1
      k.quad('dark', [u - 0.13, y, -0.1], [u + 0.13, y, -0.1], [u + 0.13, y + 0.22, -0.1], [u - 0.13, y + 0.22, -0.1], '#59372d')
      k.quad(STONE, [u - 0.17, y - 0.05, -0.02], [u + 0.17, y - 0.05, -0.02], [u + 0.15, y + 0.02, -0.1], [u - 0.15, y + 0.02, -0.1], PALE)
    }
  }
}

/** The front of the Treasury, cut into its niche. */
export function front(k: Kit, sheets: Sheets, fine: Fine) {
  lower(k, sheets, fine)
  gable(k, sheets, fine)
  behind(k, sheets, fine)
  for (const side of [-1, 1] as const) pavilion(k, sheets, side, fine)
  temple(k, sheets, fine)
}
