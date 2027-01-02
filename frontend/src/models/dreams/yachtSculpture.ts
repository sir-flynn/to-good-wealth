import { Matrix4, SphereGeometry } from 'three'
import { BROW, COVER, half, LENGTH, MAIN, outline, PAD, raked, sheer, TOP, UPPER, WINDOW, type Half } from '../../world/places/built/aqualot/lines'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { aboard } from './yachtAboard'
import { onSide, stations, strake, yachtHull } from './yachtHull'
import { panes, storey } from './yachtRooms'
import { between, cap, type Fine, moved, pane, shell } from './yachtSkin'
import { pool, stern } from './yachtStern'

const soffit = finish('#cda88c', 0.9, { glow: 1.1 })
const edgeLight = finish('#ffe3c2', 0.6, { glow: 2.1 })
const shade = finish('#a795a6', 0.6)
const nonSlip = finish('#9d8ba0', 0.8)
const marking = finish('#efe4ea', 0.6, { glow: 0.5 })
/** Wood in the lounge: dark by day behind its glass. */
const wood = finish('#7a5447', 0.8, { glow: 1 })
const skylight = finish('#3a2a48', 0.12)
const rail = finish('#cfc4d2', 0.3, { metalness: 0.3 })

interface Roof { line: readonly Half[]; under: number; top: number; /** Teak lies on it from its after end to this station, with glass along the edge. */ teak?: number }

/** A deck that reaches out over the one below: warm underneath, thin at its edge, with a line of light all along it. From afar its edge is plain white, or line and deck would run into one. */
function roof(s: Sculptor, glass: Sculptor, fine: Fine, { line, under, top, teak }: Roof): void {
  const thick = top - under
  const [lip, lit] = [fine === 'far' ? under - 0.25 : under + thick * 0.45, 0.12]
  if (fine !== 'far') {
    shell(s, line, [[-3.2, under - 0.01], [-0.9, under, 0.8]], soffit)
    shell(s, line, [[-0.9, under], [-0.14, lip - lit]], shade)
    shell(s, line, [[-0.06, lip - lit], [-0.03, lip]], edgeLight)
  }
  shell(s, line, fine === 'high' ? [[0, lip], [0.03, top - 0.16], [-0.06, top - 0.04], [-0.24, top]] : [[0, lip], [0, top]], P.hullWhite, true)
  cap(s, moved(line, fine === 'high' ? -0.24 : 0), top, P.hullWhite)
  if (teak === undefined) return
  const planks = between(moved(line, -0.55), 0, teak)
  cap(s, planks, top + 0.03, P.teak)
  if (fine !== 'far') guard(s, glass, fine, between(moved(line, -0.3), 0, teak), top)
}

/** Glass as high as the hip, with a rail along it. On the lowest level there is only the rail. */
function guard(s: Sculptor, glass: Sculptor, fine: Fine, line: readonly Half[], y: number): void {
  if (fine !== 'high') return
  shell(glass, line, [[0, y], [0, y + 0.95]], panes)
  shell(s, line, [[-0.05, y + 0.95], [0.05, y + 0.95], [0.05, y + 1.05], [-0.05, y + 1.05]], rail)
}

/** The lounge in her bow: one window from her side up to the brow, all the way round her stem, with the lit room standing behind it. */
function bow(s: Sculptor, glass: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const count = high ? 16 : fine === 'low' ? 9 : 7
  const xs = stations(WINDOW, LENGTH, count)
  const [sill, head] = [(x: number) => sheer(x) - 0.04, BROW - 0.55]
  const rows = high ? 3 : 2
  const turned = <T,>([a, b, c, d]: readonly [T, T, T, T], side: number) => (side > 0 ? [a, b, c, d] : [b, a, d, c])
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) for (let j = 0; j < rows; j++) {
    const at = (x: number, r: number) => onSide(x, sill(x) + (head - sill(x)) * r / rows, side, -0.14).toArray()
    const four = turned([at(xs[i], j), at(xs[i + 1], j), at(xs[i + 1], j + 1), at(xs[i], j + 1)], side)
    if (high) pane(glass, four, panes)
    else pane(s, four, panes, [0.4 + 0.9 * j / rows, 0.4 + 0.9 * (j + 1) / rows])
  }
  // the white brow over it, which her side and the long roof run into
  strake(s, xs, () => head, () => BROW + 0.3, 1, P.hullWhite, 0.02)
  if (fine === 'far') return
  // raked bars, and a broad white one down her stem
  for (let i = 0; i <= count; i += high ? 2 : 3) for (const side of [-1, 1]) {
    const stem = i + (high ? 2 : 3) > count
    const t = stem ? 0.5 : high ? 0.06 : 0.09
    const x = stem ? LENGTH - t : xs[i]
    for (let j = 0; j < 2; j++) {
      const at = (r: number, along: number) => onSide(Math.min(LENGTH, x + along), sill(x) + (head - sill(x)) * r / 2, side, stem ? 0 : -0.12).toArray()
      pane(s, turned([at(j, -t), at(j, t), at(j + 1, t), at(j + 1, -t)], side), stem ? P.hullWhite : P.bronze)
    }
  }
  if (!high) return
  const floor = 7.2
  const inside = (y: number, from: number, to: number, by: number) => stations(from, to, 10).map((x): Half => [raked(x, y), Math.max(0, half(x, y) - by)])
  cap(s, inside(floor, WINDOW - 0.6, 109, 0.5), floor, { ...P.warmFloor, glow: 0.45 })
  cap(s, inside(head, WINDOW - 0.6, 110, 0.3), head + 0.02, soffit, { down: true, glow: 1.5 })
  // a round room clad in warm wood in the midst of it, a gallery half way up, and seats that look forward
  const core = outline(WINDOW - 3, 103, 7, { inset: 1.9, points: 18, round: 1, nose: 5, y: 9 })
  shell(s, core, [[0, floor, 0.35], [0, 9.8, 0.95]], wood)
  shell(s, core, [[0, 9.8, 0.5], [0, head, 1.55]], wood)
  const gallery = moved(core, 0.95)
  cap(s, gallery, 9.9, P.warmFloor, { inner: core })
  cap(s, gallery, 9.7, soffit, { inner: core, down: true, glow: 1.3 })
  shell(s, gallery, [[0, 9.7], [0, 9.92]], edgeLight)
  for (const [x, z] of [[105.2, 0.9], [105.2, -0.9], [107, 0]]) box(s, [x - 0.5, x + 0.5], [floor, floor + 0.7], [z - 0.6, z + 0.6], P.linen)
  for (const [x, z] of [[104.6, 0], [106.6, 0]]) box(s, [x - 0.16, x + 0.16], [head - 1.9, head - 1.55], [z - 0.16, z + 0.16], P.bulb)
}

/** Somewhere for a helicopter to come down, and the hangar behind it under the bridge. */
function pad(s: Sculptor, fine: Fine, front: number): void {
  const sides = fine === 'high' ? 32 : 18
  const ring = (r0: number, r1: number, y: number, skin: typeof marking, glow = skin.glow) => {
    for (let i = 0; i < sides; i++) {
      const at = (n: number, r: number) => [PAD.x + Math.cos(n / sides * Math.PI * 2) * r, y, Math.sin(n / sides * Math.PI * 2) * r] as const
      pane(s, [at(i + 1, r1), at(i, r1), at(i, r0), at(i + 1, r0)], skin, [glow, glow])
    }
  }
  ring(0.01, PAD.r, COVER + 0.03, nonSlip)
  if (fine !== 'far') {
    ring(PAD.r - 0.5, PAD.r - 0.25, COVER + 0.05, marking)
    for (const z of [-1, 1]) box(s, [PAD.x - 1.4, PAD.x + 1.4], [COVER, COVER + 0.05], [z - 0.16, z + 0.16], marking)
    box(s, [PAD.x - 0.16, PAD.x + 0.16], [COVER, COVER + 0.05], [-1, 1], marking)
  }
  if (fine === 'high') for (let i = 0; i < 12; i++) {
    const [x, z] = [PAD.x + Math.cos((i + 0.5) * Math.PI / 6) * (PAD.r + 0.1), Math.sin((i + 0.5) * Math.PI / 6) * (PAD.r + 0.1)]
    box(s, [x - 0.07, x + 0.07], [COVER, COVER + 0.12], [z - 0.07, z + 0.07], P.bulb)
  }
  // its door is open a little way from the floor, and the light is on
  box(s, [front - 3, front + 0.25], [COVER, COVER + 2.55], [-3.4, 3.4], P.hullWhite)
  const door = (y0: number, y1: number, skin: typeof marking, glow: readonly [number, number], out: number) => pane(s, [[front + out, y0, 2.9], [front + out, y0, -2.9], [front + out, y1, -2.9], [front + out, y1, 2.9]], skin, glow)
  door(COVER + 0.05, COVER + 2.3, panes, [1.1, 0.7], 0.27)
  if (fine !== 'far') for (let i = 0; i < 3; i++) door(COVER + 1.25 + i * 0.36, COVER + 1.55 + i * 0.36, shade, [0, 0], 0.3)
}

/** A thin sun roof on four raked blades, and above it a mast that leans aft, with what she sees and hears by. */
function mast(s: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const canopy = outline(54, 69, 3.9, { points: high ? 12 : 8, round: 4, nose: 4, y: 20 })
  shell(s, canopy, [[-0.5, 22.2], [0, 22.3], [0, 22.42], [-0.3, 22.52]], P.hullWhite)
  cap(s, canopy, 22.5, P.hullWhite)
  cap(s, moved(canopy, -0.4), 22.19, soffit, { down: true })
  /** A flat blade, upright across her, from one height to another. */
  const blade = (x0: number, x1: number, lean: number, y0: number, y1: number, z: number, thick: number, tip = 1) => {
    const at = (x: number, y: number, side: number) => [y === y0 ? x : x0 + (x - x0) * tip + lean, y, z + side * thick] as const
    for (const side of [-1, 1]) {
      const four = [at(x0, y0, side), at(x1, y0, side), at(x1, y1, side), at(x0, y1, side)]
      pane(s, side > 0 ? four : [four[1], four[0], four[3], four[2]], P.hullWhite)
    }
    pane(s, [at(x1, y0, 1), at(x1, y0, -1), at(x1, y1, -1), at(x1, y1, 1)], P.hullWhite)
    pane(s, [at(x0, y0, -1), at(x0, y0, 1), at(x0, y1, 1), at(x0, y1, -1)], P.hullWhite)
  }
  for (const z of [-2.9, 2.9]) for (const x of [57.5, 64.5]) blade(x, x + 1.5, -0.9, TOP, 22.25, z, 0.09)
  blade(61, 64.6, -2.2, 22.45, 24.5, 0, 0.28, 0.4)
  box(s, [60, 60.7], [23.75, 23.9], [-1.7, 1.7], P.hullWhite)
  const dome = (x: number, z: number, r: number) => s.add(new SphereGeometry(1, high ? 12 : 7, high ? 6 : 4, 0, Math.PI * 2, 0, Math.PI * 0.62), P.hullWhite, new Matrix4().makeScale(r, r * 1.1, r).setPosition(x, 22.5 + r * 0.45, z))
  for (const z of [-2, 2]) dome(66, z, 0.72)
  if (!high) return
  dome(57.6, 0, 0.5)
  box(s, [62, 62.25], [23.1, 23.25], [-1.1, 1.1], rail)
  for (const z of [-1.6, 1.6]) box(s, [60.3, 60.36], [23.9, 24.55], [z - 0.03, z + 0.03], rail)
}

/** Sculpts the yacht in metres, with her glass apart from the rest. */
export function sculptYacht(s: Sculptor, glass: Sculptor, fine: Fine): void {
  const high = fine === 'high'
  const points = high ? 26 : fine === 'low' ? 16 : 13
  yachtHull(s, fine)
  stern(s, fine)

  // the pool deck, between her sides and on under the saloon
  const main = stations(21, WINDOW, high ? 14 : 8).map((x): Half => [x, half(x, MAIN) - 0.3])
  cap(s, main, MAIN, P.teak)
  pool(s, fine)
  storey(s, glass, fine, { line: between(outline(39.5, 66, 6, { inset: 1.5, points, round: 5, y: 8 }), 0, 62), from: MAIN, to: 9.2, lit: 1, open: 200, deep: 4 })

  // the upper deck reaches out over the saloon; forward of that it lies within her side
  roof(s, glass, fine, { line: between(outline(33.5, 80, 7.5, { inset: 0.12, points, round: 9, y: UPPER }), 0, 66), under: 9.2, top: UPPER, teak: 46.5 })
  const edge = stations(46, WINDOW, high ? 16 : 9)
  const inset = (by: number): Half[] => edge.map((x) => [x, half(x, sheer(x)) - by])
  cap(s, inset(0.2), (x) => sheer(x) - 0.02, P.hullWhite, { inner: inset(1.6) })
  storey(s, glass, fine, { line: between(outline(43, 106, 6.6, { inset: 0.95, points, round: 5, y: 11 }), 0, WINDOW + 1.2), from: UPPER - 0.4, to: BROW, lit: 0.55, open: 54, deep: 2.9 })
  bow(s, glass, fine)
  const cover = outline(34.8, LENGTH + 0.1, 7.9, { inset: -0.1, points: points + 6, round: 8, nose: 0.5, y: 13 })
  roof(s, glass, fine, { line: cover, under: BROW, top: COVER, teak: 52 })

  // two storeys more, each shorter than the last at both ends, and the sun deck on top
  storey(s, glass, fine, { line: outline(47, 84.2, 5.5, { inset: 1.5, points, round: 5, nose: 4, y: 15 }), from: COVER, to: 16.1, lit: 0.45, open: 56, deep: 2.5 })
  roof(s, glass, fine, { line: outline(40.2, 86.2, 6.7, { inset: 0.4, points, round: 8, nose: 5, y: 16 }), under: 16.1, top: 16.7, teak: 57 })
  pad(s, fine, 84.4)
  storey(s, glass, fine, { line: outline(53, 76.5, 4.3, { inset: 1, points, round: 4.5, nose: 6, y: 18 }), from: 16.7, to: 19.4, lit: 0.4, open: 61, deep: 2.2 })
  roof(s, glass, fine, { line: outline(46.5, 79, 5.5, { inset: 0.4, points, round: 7, nose: 7, y: 19 }), under: 19.4, top: 20, teak: 70 })
  // dark glass let into the white roofs, which lights the rooms under them
  const light = (x0: number, x1: number, z: number, wide: number, y: number) => box(s, [x0, x1], [y - 0.05, y + 0.06], [z - wide, z + wide], skylight)
  if (fine !== 'far') {
    for (const z of [-3.1, 3.1]) for (const x of [59, 63.5, 68]) light(x, x + 3.6, z * 1.62, 0.5, 16.7)
    for (const z of [-1.5, 0, 1.5]) light(77.8, 82.4, z * 1.5, 0.8, 16.7)
    for (const x of [99.6, 102.4]) light(x, x + 2, 0, 0.9 - (x - 99.6) * 0.1, COVER)
  }
  mast(s, fine)
  if (fine !== 'far') aboard(s, fine)
}
