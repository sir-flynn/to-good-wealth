import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { mix, Pencil, standing } from './draw'
import { jet, type Coat } from './jet'
import { ARCH, BENCH, DARK, DOORS, NEAREST, ROW_TWO, SILVER } from './measures'

/** One row of hangars: three arches under one skin. It runs from `from` the way u falls. */
interface Row { from: number; wide: number; deep: number; open: boolean; fine: boolean }

const { between: BETWEEN, spring: SPRING, crown: CROWN, out: OUT } = ARCH
const [BAYS, LEAVES, THICK, TRUSS] = [3, 9, 0.6, 3]
const PALE = '#9ba1a5'

/** How high the skin is, so far along a row: arches that run into one another over the offices, as one slow wave. */
export function roofAt(x: number, wide: number) {
  const pitch = wide + BETWEEN
  const i = Math.min(BAYS - 1, Math.max(0, Math.floor((x + BETWEEN / 2) / pitch)))
  const t = (x - i * pitch) / wide * 2 - 1
  const arch = (CROWN - SPRING) * (1 - t * t)
  return SPRING + 1.2 * Math.log1p(Math.exp(arch / 1.2))
}

function row(k: Kit, { from, wide, deep, open, fine }: Row) {
  const pitch = wide + BETWEEN
  const long = pitch * BAYS - BETWEEN
  const [front, back] = [DOORS, DOORS - deep]
  const u = (x: number) => from - x
  const roof = (x: number) => roofAt(x, wide)
  const pen = new Pencil(k)
  const steps = (fine ? 30 : 20) * BAYS
  const [x0, x1] = [-1.4, long + 1.4]
  const along = (a: number) => mix(x0, x1, a)
  const skin = (under: number, v0: number, v1: number) => (a: number, b: number): Point => [u(along(a)), roof(along(a)) - under, mix(v0, v1, b)]
  const metres = (a: number, b: number) => [along(a), b * deep] as const

  k.group = open ? 'own hangar roofs' : 'own far hangar roofs'
  pen.sheet('skin', steps, 1, skin(0, back - OUT, front + OUT), SILVER, { metres })
  pen.sheet('skin', steps, 1, skin(THICK, front - 0.6, front + OUT), '#8e9499', { metres, flip: true })
  for (const [v, flip] of [[front + OUT, true], [back - OUT, false]] as const) pen.sheet('steel', steps, 1, (a, b) => [u(along(a)), roof(along(a)) - THICK * (1 - b), v], '#d4d8da', { metres, flip })
  for (const [x, side] of [[x0, 1], [x1, -1]] as const) {
    const edge: Point[] = [[u(x), roof(x) - THICK, side > 0 ? front + OUT : back - OUT], [u(x), roof(x) - THICK, side > 0 ? back - OUT : front + OUT]]
    pen.quad('steel', edge[0], edge[1], [u(x), roof(x), edge[1][2]], [u(x), roof(x), edge[0][2]], '#d4d8da')
  }

  for (let bay = 0; bay < BAYS; bay++) { // long lights in the roof, and a row of cowls that let the warm air out
    const s = bay * pitch
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const c = s + wide * t
      const at = (dx: number, v: number, up: number): Point => [u(c + dx), roof(c + dx) + up, v]
      const [v0, v1] = [back + 7, front - 9]
      pen.quad('slot', at(-1.1, v1, 0.16), at(-1.1, v0, 0.16), at(1.1, v0, 0.16), at(1.1, v1, 0.16), '#e4eaea', [[0, 0], [v1 - v0, 0], [v1 - v0, 2.2], [0, 2.2]])
      for (const side of [-1.1, 1.1]) pen.quad('steel', ...(side < 0 ? [at(side, v1, 0), at(side, v0, 0), at(side, v0, 0.16), at(side, v1, 0.16)] : [at(side, v0, 0), at(side, v1, 0), at(side, v1, 0.16), at(side, v0, 0.16)]) as [Point, Point, Point, Point], '#d4d8da')
    }
    if (open && fine) for (let n = 0; n < 6; n++) {
      const v = mix(back + 6, front - 6, n / 5)
      pen.turned('steel', [u(s + wide / 2), roof(s + wide / 2) - 0.2, v], [u(s + wide / 2), 40, v], [[0.55, 0], [0.55, 0.7], [0.85, 0.75], [0.8, 1.05], [0, 1.25]], '#b9bec2', 14)
    }
  }

  k.group = open ? 'own hangar walls' : 'own far hangar walls'
  const ends = [[u(0), back, u(0), front], [u(long), front, u(long), back]] as const
  for (const [i, [a, b, c, d]] of ends.entries()) {
    const W = wall([a, b], [c, d])
    const top = roof(i ? long : 0) - THICK
    k.front('ribbed', W, 0, top, [], '#767d83')
    for (const y0 of [1.2, 4.7]) for (let n = 0; n < 4; n++) {
      const s = 1.9 + n * 11.4
      for (const [a, b, c, d] of [[s, s + 9.2, y0 - 0.12, y0], [s, s + 9.2, y0 + 1.8, y0 + 1.92]]) k.block('steel', W, a, b, c, d, 0, 0.14, '#d4d8da')
      for (const a of [s, s + 9.1]) k.block('steel', W, a, a + 0.1, y0, y0 + 1.8, 0, 0.14, '#d4d8da', 'bt')
      glazed(k, W, s + 0.1, s + 9.1, y0, y0 + 1.8, 0.04)
    }
    k.block('lead', W, 0, W.length, 0, 0.35, -0.1, 0.05, '#6d7175')
    k.block('steel', W, 0, W.length, 3.62, 3.86, -0.1, 0.07, '#d4d8da')
    if (!fine) continue
    for (const s of [0.5, 12.1, 23.5, 34.9, W.length - 0.5]) { // pipes that carry the rain down
      const [pu, pv] = W.spot(s, 0.14)
      k.lathe('steel', pu, pv, [[0.07, 0.3], [0.07, top]], '#9ea3a7', 6)
    }
  }
  const rear = wall([u(long), back], [u(0), back])
  k.front('ribbed', rear, 0, 7.6, [], '#aeb3b7')
  for (let n = 0; n < 24; n++) glazed(k, rear, (n + 0.1) * long / 24, (n + 0.9) * long / 24, 1.2, 2.9, 0.03)
  pen.sheet('ribbed', steps, 1, (a, b) => [u(mix(0, long, a)), mix(7.6, roof(mix(0, long, a)) - 0.3, b), back], '#aeb3b7', { metres: (a, b) => [a * long, b * 12] })

  const face = wall([u(0), front], [u(long), front])
  for (let bay = 0; bay < BAYS; bay++) {
    const s0 = bay * pitch
    const leaf = (wide - 7) / LEAVES
    const left = (n: number) => s0 + 3.5 + n * leaf
    /** How high the doors are that hang at one leaf's place: as high as the arch lets them, a step at a time. */
    const tops = Array.from({ length: LEAVES }, (_, n) => Math.min(16, Math.min(roof(left(n) + 0.4), roof(left(n + 1) - 0.4)) - TRUSS - 0.5))
    const top = (x: number) => tops[Math.min(LEAVES - 1, Math.max(0, Math.floor((x - left(0)) / leaf)))]
    const gone = open && !bay ? 5 : 0
    k.group = open ? 'own hangar front' : 'own far hangar front'
    for (let n = 0; n < LEAVES; n++) {
      const pieces = fine ? 5 : 3
      for (let i = 0; i < pieces; i++) { // the arch above the doors is filled with flat sheets
        const [a, b] = [left(n) + leaf * i / pieces, left(n) + leaf * (i + 1) / pieces]
        k.quad('skin', face.at(b, tops[n], -0.1), face.at(a, tops[n], -0.1), face.at(a, roof(a) - 0.5, -0.1), face.at(b, roof(b) - 0.5, -0.1), '#7e858a', [[b, tops[n]], [a, tops[n]], [a, roof(a)], [b, roof(b)]])
      }
      k.block('steel', face, left(n), left(n + 1), tops[n] - 0.3, tops[n] + 0.14, -0.9, 0.5, '#8a9096')
      if (n < gone) continue
      door(k, from, left(n) + 0.06, left(n + 1) - 0.06, tops[n] - 0.3, n % 2 ? 0.12 : 0.34)
    }
    // those that were pushed aside stand one behind another before the rest, each a little further out
    for (let n = 0; n < gone; n++) door(k, from, left(gone + 0.28 * (n + 1)) - 1.2, left(gone + 1 + 0.28 * (n + 1)) - 1.2, Math.min(tops[n], 15.7) - 0.3, 0.55 + 0.2 * (gone - n))
    for (const s of [s0, s0 + wide - 3.5]) k.front('ribbed', wall([u(s), front], [u(s + 3.5), front]), 0, Math.min(roof(s), roof(s + 3.5)) - 0.4, [], '#858c91')
    lattice(k, s0, wide, (x) => roof(x) - THICK, face, fine)
    if (bay < BAYS - 1) offices(k, u, s0 + wide, front, roof, fine)
    if (gone) hall(k, { u, s0, wide, deep, roof, front, fine, top })
  }
}

/** A band of dark glass let into a wall, its mullions `bay` metres apart. */
function glazed(k: Kit, W: Wall, s0: number, s1: number, y0: number, y1: number, out: number, bay = 1.5) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)) * 1.5
  const from = Math.round(s0 * 7) * 1.5
  k.quad('slot', W.at(s1, y0, out), W.at(s0, y0, out), W.at(s0, y1, out), W.at(s1, y1, out), '#1a2026', [[from + n, 0], [from, 0], [from, 1.4], [from + n, 1.4]])
}

/** One leaf of the doors: fine ribs in a frame, with a row of small panes at the height of the eyes in a cockpit. */
function door(k: Kit, from: number, a: number, b: number, top: number, out: number) {
  const W = wall([from - a, DOORS], [from - b, DOORS])
  const shift = W.length
  k.block('ribbed', W, 0, shift, 0.06, top, out - 0.16, out, PALE, 'b')
  for (const [s0, s1, y0, y1] of [[0, 0.22, 0.06, top], [shift - 0.22, shift, 0.06, top], [0.22, shift - 0.22, 0.06, 0.5], [0.22, shift - 0.22, top - 0.3, top]]) k.face('steel', W, s0, s1, y0, y1, out + 0.02, '#aeb3b7')
  glazed(k, W, 0.7, shift - 0.7, 3.5, 4.45, out + 0.03, 1.1)
}

/** The girder that carries the edge of the skin: two chords and the struts between. */
function lattice(k: Kit, s0: number, wide: number, high: (x: number) => number, face: Wall, fine: boolean) {
  const pen = new Pencil(k)
  const n = fine ? 28 : 18
  const sides = fine ? 5 : 3
  const x = (i: number) => s0 + 1.5 + (wide - 3) * i / n
  const low = (i: number) => Math.max(high(x(i)) - TRUSS, Math.min(8.4, high(x(i)) - 0.5))
  const at = (i: number, y: number) => face.at(x(i), y, 1.5)
  for (let i = 0; i < n; i++) {
    pen.bar('iron', at(i, high(x(i)) - 0.16), at(i + 1, high(x(i + 1)) - 0.16), 0.15, DARK, sides)
    pen.bar('iron', at(i, low(i)), at(i + 1, low(i + 1)), 0.17, DARK, sides)
    if (high(x(i)) - low(i) < 1 && high(x(i + 1)) - low(i + 1) < 1) continue
    pen.bar('iron', i % 2 ? at(i, low(i)) : at(i, high(x(i)) - 0.16), i % 2 ? at(i + 1, high(x(i + 1)) - 0.16) : at(i + 1, low(i + 1)), 0.1, DARK, sides)
    if (fine && i % 4 === 2) pen.bar('iron', at(i, low(i)), face.at(x(i), low(i) + 0.4, -0.1), 0.07, DARK, 4)
  }
}

/** Two storeys of dark glass where two arches meet, and the feet of the arches on either side. */
function offices(k: Kit, u: (x: number) => number, s: number, front: number, roof: (x: number) => number, fine: boolean) {
  const W = wall([u(s), front + 0.9], [u(s + BETWEEN), front + 0.9])
  k.front('steel', W, 0, roof(s + BETWEEN / 2) - 0.7, [], '#9fa5aa')
  for (const y0 of [0.35, 3.85]) glazed(k, W, 0.5, W.length - 0.5, y0, y0 + 3, 0.03, 1.2)
  for (const end of [0, BETWEEN]) {
    k.box('iron', [u(s + end) - 0.45, 0, front + 0.4], [u(s + end) + 0.45, SPRING - 0.4, front + 1.9], '#565c62')
    if (fine) k.box('concrete', [u(s + end) - 0.8, 0, front + 0.3], [u(s + end) + 0.8, 0.5, front + 2.2], '#a5a39c')
  }
  if (fine) k.block('glow', W, W.length / 2 - 0.9, W.length / 2 + 0.9, 3.45, 3.62, 0, 0.1, '#f6f2e6')
}

const COVER: Coat = { body: 'cover', white: '#b9a88c', fin: '#b9a88c', sweep: '#b9a88c', covered: true }

/** Within the first bay: a white floor, lamps in rows, a second jet asleep under its cover, and the tools that look after them. */
function hall(k: Kit, { u, s0, wide, deep, roof, front, fine, top }: { u: (x: number) => number; s0: number; wide: number; deep: number; roof: (x: number) => number; front: number; fine: boolean; top: (x: number) => number }) {
  const pen = new Pencil(k)
  const [a, b, end] = [s0 + 0.5, s0 + wide - 0.5, front - deep + 0.5]
  k.group = 'own hangar hall'
  // the floor is painted slab by slab, and no two are quite alike
  const [across, along] = fine ? [20, 10] : [13, 6]
  const shades = ['#857f73', '#8a8478', '#7f796d', '#8f897c', '#878175']
  for (let i = 0; i < across; i++) for (let n = 0; n < along; n++) {
    const [x0, x1, v0, v1] = [mix(a, b, i / across), mix(a, b, (i + 1) / across), mix(end, front + 0.4, n / along), mix(end, front + 0.4, (n + 1) / along)]
    k.cap('inside', [[u(x1), v0], [u(x0) - 0.05, v0], [u(x0) - 0.05, v1 - 0.05], [u(x1), v1 - 0.05]], 0.02, shades[(i * 7 + n * 3 + i * n) % 5])
  }
  k.cap('inside', [[u(b), end], [u(a), end], [u(a), front + 0.4], [u(b), front + 0.4]], 0.01, '#4a463f') // what shows in the joints
  // the way for those on foot, from the bench out to the apron, between two yellow lines
  const way = standing(k, [-86.5, -21.5], 0, 1.07)
  for (const side of [-0.9, 0.9]) way.quad('inside', [side - 0.06, 0.03, 0], [side - 0.06, 0.03, 29], [side + 0.06, 0.03, 29], [side + 0.06, 0.03, 0], '#c79a2e')
  for (let z = 1; z < 28; z += 2.4) way.quad('inside', [-0.45, 0.03, z], [-0.45, 0.03, z + 0.9], [0.45, 0.03, z + 0.9], [0.45, 0.03, z], '#b9b3a4')
  const steps = fine ? 20 : 10
  pen.sheet('inside', steps, 1, (p, q) => [u(mix(a, b, p)), roof(mix(a, b, p)) - 0.9, mix(end, front - 0.3, q)], '#5b554d', { flip: true })
  pen.sheet('inside', steps, 6, (p, q) => [u(mix(a, b, p)), mix(0, roof(mix(a, b, p)) - 0.9, q), end], (_, q) => ['#a9a69d', '#bab7ad', '#c2beb3', '#b4b0a5', '#9a978f', '#7d7b76'][Math.min(5, Math.floor(q * 6))], { flip: true })
  for (const [x, v0, v1] of [[a, front, end], [b, end, front]] as const) k.front('inside', wall([u(x), v0], [u(x), v1]), 0, roof(x) - 0.8, [], '#a5a297')
  // a darker band along the foot of the walls, doors to the workshops, and a board with the day's work
  const W = wall([u(a), end + 0.05], [u(b), end + 0.05])
  k.face('inside', W, 0, W.length, 0, 1.2, 0, '#5c6469')
  for (const s of [14, 34, 58, 80]) k.block('inside', W, s, s + 3.4, 0, 3, 0, 0.05, '#5f6c78')
  for (const s of [22, 46, 69]) k.face('glow', W, s, s + 6, 4.4, 6, 0.04, '#dfeaf0')
  const X = fine ? 7 : 5
  for (let i = 0; i < X; i++) { // ribs under the skin, and long lamps between them
    const v = mix(end + 3, front - 3, i / (X - 1))
    for (let n = 0; n < steps; n++) {
      const [p, q] = [mix(a, b, n / steps), mix(a, b, (n + 1) / steps)]
      if (fine) pen.quad('inside', [u(q), roof(q) - 2.3, v], [u(p), roof(p) - 2.3, v], [u(p), roof(p) - 1, v], [u(q), roof(q) - 1, v], '#443f3a')
      if (n && n < steps - 1) pen.box('glow', [u(p) - 1.5, roof(p) - 2.9, v + 2.4], [u(p) + 1.5, roof(p) - 2.75, v + 2.9], '#ffdca4', '')
    }
  }
  // the near wall: a gallery of offices with lit windows, lockers under it, a door, and the sweep of the jet's tail painted large
  const side = wall([u(a) - 0.04, front], [u(a) - 0.04, end])
  for (const [s, e] of [[6, 20], [22, 36]] as const) {
    k.block('inside', side, s - 0.3, e + 0.3, 4.1, 4.3, 0, 1.3, '#5c6469')
    k.face('glow', side, s, e, 5, 6.7, 0.04, '#d9c49a')
    for (let x = s; x <= e; x += 2) k.face('inside', side, x - 0.05, x + 0.05, 5, 6.7, 0.07, '#4a5157')
    k.block('inside', side, s, e, 5.3, 5.36, 1.2, 1.26, '#8a9095')
    if (fine) for (let x = s; x <= e; x += 1.75) k.block('inside', side, x - 0.03, x + 0.03, 4.3, 5.3, 1.2, 1.26, '#8a9095')
  }
  for (let i = 0; i < (fine ? 14 : 5); i++) k.block('inside', side, 7 + i * (fine ? 0.8 : 2.2), 7 + (i + 0.94) * (fine ? 0.8 : 2.2), 0.1, 2.1, 0, 0.5, i % 5 === 3 ? '#5a3a6b' : '#6f7a84')
  k.block('inside', side, 20.5, 22.6, 0, 2.6, 0, 0.08, '#3f4a55')
  for (const [s, wide, tone] of [[27, 5.4, '#5a3a6b'], [33, 1.5, '#a48bb0']] as const) k.quad('inside', side.at(s + wide, 0.3, 0.03), side.at(s, 0.3, 0.03), side.at(s + 2.6, 3.9, 0.03), side.at(s + 2.6 + wide, 3.9, 0.03), tone)
  // behind the sheets over the doors
  const inner = wall([u(b), front - 0.3], [u(a), front - 0.3])
  for (let n = 0; n < 27; n++) {
    const [p, q] = [(b - a) * n / 27, (b - a) * (n + 1) / 27]
    k.face('inside', inner, p, q, top(b - (p + q) / 2), Math.min(roof(b - p), roof(b - q)) - 0.95, 0, '#5b554d')
  }
  jet(standing(k, [u(s0 + 48), front - 27], 0, 0.5), fine ? 1 : 0, COVER)
  for (const [x, v, turn] of [[66, -40, 0], [68.2, -40, 0], [70.4, -40, 0], [16, -42, 0.1], [84, -30, 1.57]] as const) { // chests of tools, in red
    const chest = standing(k, [u(s0 + x), front + v], 0, turn)
    chest.box('inside', [-0.95, 0.14, -0.4], [0.95, 1.25, 0.4], '#8d2f2b')
    for (let n = 0; n < 4; n++) chest.box('inside', [-0.88, 0.24 + n * 0.25, 0.4], [0.88, 0.44 + n * 0.25, 0.43], '#a83a33')
    chest.box('inside', [-0.98, 1.25, -0.43], [0.98, 1.32, 0.43], '#3d4044')
  }
  if (fine) workshop(k, u, s0, front, end)
  tug(standing(k, [u(s0 + 22), front - 12], 0, 0.9))
  bench(standing(k, BENCH, 0, 2.67), fine)
  for (const [x, v] of [[24, -6], [36, -6]] as const) stool(standing(k, [u(s0 + x), front + v - 30], 0, 0.4))
}

/** What a hangar gathers along its walls: a stand to reach a tail from, benches, an engine on its trolley, hoses, and lines on the floor. */
function workshop(k: Kit, u: (x: number) => number, s0: number, front: number, end: number) {
  const pen = new Pencil(k)
  const [YELLOW, BLUE, GREY] = ['#c79a2e', '#47607a', '#7c8287']
  for (const [x0, v0, x1, v1, tone] of [[8, -44, 8.16, -2, YELLOW], [92, -44, 92.16, -2, YELLOW], [8, -44, 92, -43.84, YELLOW], [30, -40, 30.16, -4, '#a33a30'], [56, -40, 56.16, -4, '#a33a30']] as const) k.cap('inside', [[u(s0 + x0), front + v0], [u(s0 + x1), front + v0], [u(s0 + x1), front + v1], [u(s0 + x0), front + v1]], 0.03, tone)
  // the stand: three floors of planks in a frame of tubes
  const dock = standing(k, [u(s0 + 19), front - 33], 0, 0.2)
  for (const x of [-3, 0, 3]) for (const z of [-1.3, 1.3]) dock.bar('inside', [x, 0, z], [x, 7.4, z], 0.06, YELLOW, 5)
  for (const y of [2.2, 4.4, 6.4]) {
    dock.box('inside', [-3.1, y, -1.4], [3.1, y + 0.1, 1.4], GREY, '')
    for (const z of [-1.35, 1.35]) for (const up of [0.5, 1]) dock.bar('inside', [-3, y + up, z], [3, y + up, z], 0.035, YELLOW, 4)
  }
  for (const [a, b] of [[0, 2.2], [2.2, 4.4], [4.4, 6.4]]) dock.bar('inside', [-3, a, 1.3], [3, b, 1.3], 0.04, YELLOW, 4)
  // benches with cupboards over them, and a shadow where they meet the floor
  for (const x of [26, 41, 74]) {
    const bench = standing(k, [u(s0 + x), end + 0.6], 0, 0)
    bench.box('inside', [-3, 0.82, -0.45], [3, 0.92, 0.45], '#8a6a4a', '')
    bench.box('inside', [-2.9, 0.08, -0.4], [2.9, 0.82, 0.38], BLUE)
    for (let i = -2; i < 3; i++) bench.box('inside', [i * 1.15 - 0.02, 0.1, 0.38], [i * 1.15 + 0.02, 0.8, 0.4], '#2f4358', '')
    bench.box('inside', [-2.9, 1.7, -0.45], [2.9, 2.5, -0.1], BLUE, '')
  }
  const engine = standing(k, [u(s0 + 84), front - 15], 0, 0.9)
  engine.turned('steel', [0, 1.5, -1.5], [0, 1.5, 1.5], [[0, 0], [0.3, 0.1], [0.42, 0.5], [0.5, 0.6], [0.48, 1.6], [0.72, 1.75], [0.78, 2.7], [0.72, 2.75], [0.2, 2.7], [0, 2.95]], '#a9a294', 20)
  for (const z of [-1, 1]) for (const x of [-0.55, 0.55]) engine.bar('inside', [x, 0.2, z], [x * 0.8, 1.2, z], 0.06, '#a33a30', 5)
  engine.box('inside', [-0.7, 0.16, -1.5], [0.7, 0.26, 1.5], '#a33a30', '')
  for (const x of [12, 52, 90]) pen.turned('inside', [u(s0 + x), 1.9, end + 0.1], [u(s0 + x), 1.9, end + 1], [[0.45, 0], [0.45, 0.3], [0.1, 0.32], [0, 0.32]], '#a33a30', 16)
}

/** A bench that somebody has just left: a lamp on a bent arm, a vice, spanners in a row, a blade on its stand, and drawers below. */
function bench(pen: Pencil, fine: boolean) {
  const [WOOD, STEEL, RED, INK] = ['#9a6b42', '#a9adb0', '#9c2f28', '#22262b']
  pen.box('inside', [-1.5, 0.86, -0.4], [1.5, 0.93, 0.4], WOOD, '')
  for (const x of [-1.42, 1.34]) for (const z of [-0.34, 0.26]) pen.box('inside', [x, 0, z], [x + 0.08, 0.86, z + 0.08], INK, '')
  pen.box('inside', [-1.4, 0.2, -0.32], [1.4, 0.24, 0.32], '#6f4d31', '')
  pen.box('inside', [0.35, 0.24, -0.34], [1.3, 0.86, 0.34], RED, '')
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    pen.box('inside', [0.38, 0.28 + i * 0.145, side * 0.34 - 0.012], [1.27, 0.4 + i * 0.145, side * 0.34 + 0.012], '#b23a31', '')
    pen.box('steel', [0.62, 0.35 + i * 0.145, side * 0.36 - 0.012], [1.03, 0.37 + i * 0.145, side * 0.36 + 0.012], STEEL, '')
  }
  pen.box('inside', [-1.2, 0.24, -0.22], [-0.3, 0.52, 0.2], '#3e5670', '')
  // the vice, and a tray of spanners from small to large
  pen.soft('inside', [-1.34, 0.93, -0.1], [-1.06, 1.1, 0.14], '#3d5b78', 0.4, 6)
  for (const x of [-1.32, -1.14]) pen.box('steel', [x, 1.06, -0.1], [x + 0.06, 1.17, 0.14], STEEL, '')
  pen.bar('steel', [-1.5, 1.04, 0.02], [-1, 1.04, 0.02], 0.014, STEEL, 6)
  pen.box('inside', [-0.86, 0.93, -0.18], [-0.1, 0.945, 0.24], INK, '')
  for (let i = 0; i < 7; i++) {
    const [x, half] = [-0.8 + i * 0.105, 0.08 + i * 0.012]
    pen.bar('steel', [x, 0.958, 0.03 - half], [x, 0.958, 0.03 + half], 0.01, '#c4c8cb', 5)
    for (const end of [-half, half]) pen.turned('steel', [x, 0.948, 0.03 + end], [x, 0.97, 0.03 + end], [[0.022, 0], [0.022, 0.02], [0, 0.02]], '#c4c8cb', fine ? 8 : 6)
  }
  // a fan of an engine, laid flat
  const fan = pen.within(0.52, 0.94, 0.02)
  fan.turned('steel', [0, 0, 0], [0, 1, 0], [[0.3, 0], [0.3, 0.07], [0.275, 0.075], [0.27, 0.01]], '#b6babd', fine ? 28 : 14)
  fan.turned('steel', [0, 0, 0], [0, 1, 0], [[0.09, 0], [0.085, 0.07], [0, 0.11]], '#d0d3d5', 12)
  for (let i = 0; i < (fine ? 18 : 9); i++) {
    const t = i / (fine ? 18 : 9) * Math.PI * 2
    const at = (r: number, a: number, y: number): Point => [Math.cos(a) * r, y, Math.sin(a) * r]
    fan.quad('inside', at(0.08, t, 0.02), at(0.27, t + 0.05, 0.01), at(0.27, t + 0.3, 0.07), at(0.08, t + 0.28, 0.06), '#8d9398')
  }
  pen.turned('inside', [1.2, 0.93, -0.14], [1.2, 2, -0.14], [[0.045, 0], [0.045, 0.1], [0.04, 0.1]], '#e6dfd0', 12) // somebody's tea
  // the lamp
  pen.turned('inside', [-0.2, 0.93, -0.3], [-0.2, 2, -0.3], [[0.1, 0], [0.1, 0.03], [0, 0.035]], INK, 14)
  pen.tube('steel', [[-0.2, 0.95, -0.3], [-0.34, 1.4, -0.3], [-0.05, 1.74, -0.16]], [0.012, 0.012, 0.012], STEEL, 6, 4)
  pen.turned('inside', [-0.05, 1.77, -0.16], [0.03, 1.56, -0.08], [[0.03, 0], [0.055, 0.04], [0.12, 0.19]], RED, 16)
  pen.turned('glow', [0.02, 1.59, -0.09], [0.03, 1.56, -0.08], [[0.11, 0], [0, 0.01]], '#ffd79a', 14)
  pen.turned('glow', [0.03, 1.57, -0.08], [0.02, 1.6, -0.09], [[0.11, 0], [0, 0.01]], '#ffd79a', 14)
}

/** A low tug that pulls aircraft about. */
export function tug(pen: Pencil, finish = 'gloss') {
  pen.soft(finish, [-0.85, 0.32, -1.6], [0.85, 0.95, 1.6], '#e2dfd6', 0.25, 8)
  pen.soft(finish, [-0.7, 0.8, -1.5], [0.7, 1.16, -0.7], '#3a4046', 0.3, 6)
  pen.soft(finish, [-0.35, 0.9, -0.55], [0.35, 1.5, -0.35], '#26292d', 0.4, 6)
  pen.bar('steel', [0, 0.9, 0.75], [0, 1.3, 0.45], 0.03, '#33373b', 6)
  pen.turned('iron', [0, 1.3, 0.45], [0, 1.36, 0.4], [[0.1, 0], [0.19, 0], [0.19, 0.04], [0.1, 0.04]], '#1d1f22', 12)
  for (const z of [-1.02, 1.02]) for (const side of [-1, 1]) {
    pen.turned('lead', [side * 0.62, 0.36, z], [side * 0.9, 0.36, z], [[0, 0], [0.36, 0], [0.36, 0.22], [0.2, 0.25], [0, 0.25]], '#1b1b1d', 12)
  }
  pen.box('glow', [-0.66, 0.62, 1.56], [-0.42, 0.74, 1.61], '#fff1cf', '')
  pen.box('glow', [0.42, 0.62, 1.56], [0.66, 0.74, 1.61], '#fff1cf', '')
  pen.soft('glow', [-0.09, 1.16, -1.2], [0.09, 1.34, -1.02], '#f0a030', 1, 5)
}

/** A pair of steps on wheels, to reach an engine from. */
function stool(pen: Pencil) {
  for (let i = 0; i < 5; i++) pen.box('inside', [-0.45, 0.35 + i * 0.35, -i * 0.3 - 0.3], [0.45, 0.4 + i * 0.35, -i * 0.3], '#d0a93a', '')
  for (const side of [-0.45, 0.45]) {
    pen.bar('inside', [side, 0, 0.1], [side, 1.8, -1.45], 0.03, '#c09a30', 4)
    pen.bar('inside', [side, 0, -1.5], [side, 2.7, -1.5], 0.03, '#c09a30', 4)
  }
}

export function hangars({ k, whole }: Work) {
  row(k, { from: NEAREST, wide: ARCH.wide, deep: ARCH.deep, open: true, fine: whole })
  row(k, { from: ROW_TWO.from, wide: ROW_TWO.wide, deep: ROW_TWO.deep, open: false, fine: false })
}
