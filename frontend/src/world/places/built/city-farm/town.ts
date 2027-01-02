import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import type { Work } from '../kind'
import { beam, framed, railed } from './make'
import { LOOSE, northRoadAt, SHEET, southRoadAt, TERRACE, TRIM } from './measures'

type Frame = (x: number, z: number) => Spot
/** The corners of a box in a frame, clockwise as seen from above. */
export const boxIn = (f: Frame, x0: number, z0: number, x1: number, z1: number): Spot[] => [f(x0, z0), f(x1, z0), f(x1, z1), f(x0, z1)]

/** A box of any turn, its sides and its top. */
export function block(k: Kit, finish: string, ring: readonly Spot[], low: number, top: number, colour: string, lid = colour) {
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % ring.length])
    k.face(finish, W, 0, W.length, low, top, 0, colour)
  })
  k.cap(finish, ring, top, lid)
}

/** Two slopes over a box along its x, their gables and undersides. */
function pitched(k: Kit, f: Frame, [x0, z0, x1, z1]: readonly [number, number, number, number], eaves: number, ridge: number, roof: string, colour: string, gable: string, tone: string, over = 0.35) {
  const middle = (z0 + z1) / 2
  const p = (x: number, y: number, z: number): Point => [f(x, z)[0], y, f(x, z)[1]]
  const drop = over * (ridge - eaves) / (middle - z0)
  const [a, b] = [x0 - over, x1 + over]
  const south = [p(a, eaves - drop, z1 + over), p(b, eaves - drop, z1 + over), p(b, ridge, middle), p(a, ridge, middle)] as const
  const north = [p(b, eaves - drop, z0 - over), p(a, eaves - drop, z0 - over), p(a, ridge, middle), p(b, ridge, middle)] as const
  for (const side of [south, north]) {
    k.quad(roof, ...side, colour)
    const [c, d, e, g] = side.map(([x, y, z]): Point => [x, y - 0.09, z])
    k.quad('wood', d, c, g, e, '#5a4a3c')
  }
  for (const x of [a, b]) for (const s of [-1, 1]) beam(k, 'painted', p(x, eaves - drop - 0.04, s > 0 ? z1 + over : z0 - over), p(x, ridge - 0.04, middle), 0.05, 0.18, TRIM, 'e')
  k.tri(gable, p(x1, eaves, z1), p(x1, eaves, z0), p(x1, ridge - 0.05, middle), tone)
  k.tri(gable, p(x0, eaves, z0), p(x0, eaves, z1), p(x0, ridge - 0.05, middle), tone)
}

const DOORS = ['#5f3048', '#39597c', '#9c4f38', '#7f9474', '#bb8a3c']
const [STOCK, PALE, SLATE] = ['#a08763', '#ded6c4', '#5b5d63']

/** Five houses of old London: stock brick over a white ground floor, a bay and a coloured door to each, and the roof hidden behind a parapet. */
function terrace({ k, at, whole }: Work) {
  const { front, north, wide, deep, houses } = TERRACE
  k.group = 'own terrace'
  k.trim = { finish: 'painted', colour: PALE, reveal: '#cfc7b6' }
  const y = at(front, north + 14)
  const [STEP, FIRST, EAVES, TOP] = [y + 0.35, y + 3.7, y + 6.9, y + 7.6]
  for (let i = 0; i < houses; i++) {
    const [v0, v1] = [north + i * wide, north + (i + 1) * wide]
    const W = wall([front, v1], [front, v0]) // it looks to the west
    const [door, bay] = [1.15, 3.55]
    const colour = ['#a08763', '#a68d6a', '#998060', '#a48862', '#9c8465'][i]
    k.front('stucco', W, y - 1, FIRST, [{ s: door, w: 1, y0: STEP, y1: STEP + 2.1, recess: 0.28, type: GLAZING.timber, sill: false }], '#e2dbca')
    k.block('painted', W, 0, W.length, FIRST - 0.12, FIRST + 0.1, 0, 0.1, PALE)
    const upper = [1.35, 4.05].map((s, n): Opening => ({ s, w: 1, y0: FIRST + 0.75, y1: FIRST + 2.55, nx: 2, ny: 4, floor: 1, head: true, dark: (i * 2 + n) % 3 === 0 }))
    k.front('brick', W, FIRST, TOP, upper, colour)
    k.block('painted', W, 0, W.length, EAVES, EAVES + 0.16, 0, 0.16, PALE)
    k.block('painted', W, -0.03, W.length + 0.03, TOP, TOP + 0.13, -0.3, 0.08, PALE)
    k.block('brick', W, 0, W.length, EAVES - 0.4, TOP, -0.3, -0.02, colour)
    // the door, its fanlight, its case and its steps
    k.block('gloss', W, door - 0.42, door + 0.42, STEP, STEP + 2.02, -0.24, -0.16, DOORS[i], 'b')
    for (const s of [door - 0.2, door + 0.2]) for (const up of [0.25, 1.1]) k.block('gloss', W, s - 0.13, s + 0.13, STEP + up, STEP + up + 0.66, -0.16, -0.135, DOORS[i], 'b')
    for (const s of [door - 0.64, door + 0.64]) k.block('painted', W, s - 0.13, s + 0.13, STEP, STEP + 2.55, 0, 0.14, PALE)
    k.pane(W, door - 0.46, door + 0.46, STEP + 2.1, STEP + 2.52, 0.02, { nx: 3, ny: 1, floor: 0 })
    k.block('painted', W, door - 0.9, door + 0.9, STEP + 2.55, STEP + 2.76, 0, 0.3, PALE)
    for (const [out, up] of [[1.1, 0], [0.75, 0.17]]) k.block('slabs', W, door - 0.75, door + 0.75, y - 0.5, y + 0.18 + up, 0, out, '#cfc8b8')
    // the bay: three sides of glass under a lead roof
    const plan: Spot[] = [[bay - 1.25, 0], [bay - 0.75, 0.75], [bay + 0.75, 0.75], [bay + 1.25, 0]]
    const spots = plan.map(([s, out]) => W.spot(s, out))
    for (let n = 0; n < 3; n++) {
      const S = wall(spots[n], spots[n + 1])
      k.front('stucco', S, y - 0.5, FIRST - 0.35, [{ s: S.length / 2, w: S.length - 0.32, y0: y + 1.05, y1: y + 2.95, nx: n === 1 ? 3 : 1, ny: 2, recess: 0.08, floor: 0 }], '#e6dfce')
    }
    k.cap('lead', spots, FIRST - 0.35, SLATE)
    // railings and a scrap of garden before it
    k.quad('railing', W.at(W.length, y, 2.2), W.at(1.9, y, 2.2), W.at(1.9, y + 1, 2.2), W.at(W.length, y + 1, 2.2), '#232326', [[W.length, 0], [1.9, 0], [1.9, 1], [W.length, 1]])
    // behind the parapet: two slopes that fall to a gutter in the middle, and the back
    const middle = (v0 + v1) / 2
    const back = front + deep
    for (const a of [v0, v1]) {
      const q: Point[] = [[front + 0.3, TOP - 0.35, a], [back, TOP - 0.35, a], [back, EAVES - 0.2, middle], [front + 0.3, EAVES - 0.2, middle]]
      if (a === v0) k.quad('slate', q[1], q[0], q[3], q[2], SLATE)
      else k.quad('slate', q[0], q[1], q[2], q[3], SLATE)
    }
    const B = wall([back, v0], [back, v1])
    k.front('brick', B, y - 1, EAVES, [[1.3, 1], [4.1, 1], [1.3, 4.4], [4.1, 4.4]].map(([s, up], n) => ({ s, w: 0.95, y0: y + up, y1: y + up + 1.5, nx: 2, ny: 2, floor: n > 1 ? 1 : 0 })), STOCK)
    k.tri('brick', B.at(wide / 2, EAVES - 0.2), B.at(0, EAVES - 0.2), B.at(0, TOP - 0.35), STOCK)
    k.tri('brick', B.at(wide, EAVES - 0.2), B.at(wide / 2, EAVES - 0.2), B.at(wide, TOP - 0.35), STOCK)
    // the stack on the wall it shares, with its pots
    for (const s of i ? [v1] : [v0 + 0.3, v1]) {
      const v = i === houses - 1 && s === v1 ? v1 - 0.3 : s
      k.box('brick', [front + 3.2, EAVES - 0.5, v - 0.3], [front + 5.4, y + 9.1, v + 0.3], '#96795a')
      k.box('painted', [front + 3.1, y + 9.1, v - 0.38], [front + 5.5, y + 9.28, v + 0.38], '#b8ab94', '')
      for (let p = 0; p < (whole ? 5 : 3); p++) k.lathe('plain', front + 3.5 + p * (whole ? 0.4 : 0.8), v, [[0.13, y + 9.28], [0.1, y + 9.8], [0.13, y + 9.82], [0, y + 9.8]], '#a8623f', whole ? 7 : 5)
    }
  }
  for (const [a, b] of [[[front, north], [front + deep, north]], [[front + deep, north + wide * houses], [front, north + wide * houses]]] as [Spot, Spot][]) {
    const W = wall(a, b)
    k.face('brick', W, 0, W.length, y - 1, TOP, 0, '#9a8262')
    k.block('painted', W, 0, W.length, TOP, TOP + 0.13, -0.3, 0.05, PALE)
  }
}

/** A block of council flats: brown brick, white bands of balconies with dark between them, and a stair tower. */
function flats({ k, at }: Work, walls: Mass, middle: Spot, turn: number, long: number, storeys: number, own: number, full: boolean) {
  const f = framed(middle, turn)
  const y = at(...middle)
  const [deep, storey] = [9.5, 2.85]
  const top = y + 0.5 + storeys * storey
  const tone = ['#82695a', '#8a7160', '#786358', '#8b7665'][own % 4]
  const ring = boxIn(f, -long / 2, -deep / 2, long / 2, deep / 2)
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4]
    const reach = Math.hypot(b[0] - a[0], b[1] - a[1])
    walls.wall(a, b, y - 1, y + 0.3, top + 0.5, tone, i % 2 ? [reach / 2, storey, storeys, own + i * 5] : [reach / Math.round(reach / 2.7), storey, storeys, own + i * 3.7])
  })
  k.cap('lead', ring, top + 0.1, '#77736c')
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    k.block('painted', W, -0.05, W.length + 0.05, top + 0.25, top + 0.55, -0.25, 0.06, '#d8d2c4')
  })
  for (const side of [0, 2]) {
    const W = wall(ring[side], ring[(side + 1) % 4])
    for (let n = 1; n <= storeys; n++) {
      const up = y + 0.3 + (n - 1) * storey
      for (let c = 0; c < 3; c++) {
        const [a, b] = [1.4 + c * (W.length - 1) / 3, 1.4 + c * (W.length - 1) / 3 + (W.length - 1) / 3 - 1.6]
        if (n === 1 || (!full && side === 0)) continue
        k.block('painted', W, a, b, up - 0.14, up, 0, 1.25, '#cfc9bb')
        k.block('stucco', W, a, b, up, up + 1.02, 1.13, 1.25, c === (own + n) % 3 ? '#c9c3b5' : '#e2dccd')
        if (full) for (const s of [a + 0.06, b - 0.06]) k.block('stucco', W, s - 0.06, s + 0.06, up - 0.14, up + 1.02, 0, 1.25, '#d3cdbf')
      }
    }
  }
  const tower = boxIn(f, long / 2 - 5.4, -deep / 2 - 1.5, long / 2 - 2.4, -deep / 2 + 2)
  block(k, 'brick', tower, y - 1, top + 2.4, '#775441', '#6f6c66')
}

/** The long timber barn, the house with the café and the sheds that the farm has had for years. */
function sheds({ k, at, whole, detail }: Work) {
  k.group = 'own long barn'
  k.trim = { finish: 'painted', colour: TRIM, reveal: TRIM }
  const y = at(39.6, 5.6)
  {
    const f = framed([39.6, 5.6], 0)
    const ring = boxIn(f, -12, -4, 12, 4)
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % 4])
      k.face('brick', W, 0, W.length, y - 0.5, y + 0.5, 0.04, '#8a6a52')
      const open = i % 2 ? [] : [4, 8, 16, 20].map((s): Opening => ({ s, w: 1.3, y0: y + 1.3, y1: y + 2.5, nx: 3, ny: 2, recess: 0.08 }))
      k.front('planks', W, y + 0.5, y + 3.6, open, '#4a3d33')
      if (!(i % 2)) {
        k.block('planks', W, 10.6, 13.4, y + 0.05, y + 3.1, 0, 0.08, '#6b5a48')
        for (const s of [10.6, 13.4]) k.block('painted', W, s - 0.06, s + 0.06, y, y + 3.15, 0, 0.12, TRIM)
      } else k.pane(W, 3.1, 4.9, y + 1.2, y + 2.8, 0.02, { nx: 3, ny: 3 })
    })
    pitched(k, f, [-12, -4, 12, 4], y + 3.6, y + 7, 'pantile', '#80594a', 'planks', '#4a3d33')
  }
  k.group = 'own cafe house'
  {
    const f = framed([53.4, 22.7], 90)
    const g = at(53.4, 22.7)
    const ring = boxIn(f, -10.5, -4.6, 10.5, 4.6)
    ring.forEach((a, i) => {
      const W = wall(a, ring[(i + 1) % 4])
      const n = i % 2 ? 2 : 5
      const windows = Array.from({ length: n * 2 }, (_, j): Opening => ({ s: (j % n + 0.5) * W.length / n, w: 1.5, y0: g + (j < n ? 0.9 : 3.5), y1: g + (j < n ? 2.3 : 4.5), nx: 3, ny: 2, floor: j < n ? 0 : 1, recess: 0.12 }))
      k.front('brick', W, g - 0.5, g + 2.8, windows.slice(0, n), '#8f7a66')
      k.front('boards', W, g + 2.8, g + 4.9, windows.slice(n), '#8f8068')
    })
    pitched(k, f, [-10.5, -4.6, 10.5, 4.6], g + 4.9, g + 7.1, 'sheet', '#7f8a80', 'boards', '#8f8068', 0.5)
  }
  k.group = 'own sheds'
  for (const [row, v] of [37.5, 44.5].entries()) for (let i = 0; i < 3; i++) {
    const f = framed([-24 + i * 7 + row * 1.4, v], 4)
    const g = at(-20, v)
    const ring = boxIn(f, -2.9, -1.9, 2.9, 1.9)
    const tone = [['#6f7d68', '#7d6a54', '#5f6a70'], ['#8a5a44', '#6f7d68', '#7d6a54']][row][i]
    ring.forEach((a, n) => {
      const W = wall(a, ring[(n + 1) % 4])
      k.face('planks', W, 0, W.length, g - 0.3, g + 2.3, 0, tone)
      if (n === 0 || n === 2) k.block('planks', W, 2.2, 3.3, g, g + 1.95, 0, 0.05, '#4f463c')
    })
    pitched(k, f, [-2.9, -1.9, 2.9, 1.9], g + 2.3, g + 3.3, 'sheet', i % 2 ? SHEET : '#7f7468', 'planks', tone, 0.2)
  }
  // the fence with its back to the pavement, patched
  if (whole || detail.shadows) {
    k.group = 'own far fences'
    railed(k, [[-50, northRoadAt(-50) + 9.6], [-22, northRoadAt(-22) + 9.6]], at, { every: 3, high: 1.2, colour: '#85705a' })
    railed(k, [[-16, northRoadAt(-16) + 9.6], [52, northRoadAt(52) + 9.6]], at, { every: 3, high: 1.2, colour: '#85705a' })
  }
}

/** A long low school of brick beyond the road in the south: tall windows, three gables and a little bell. */
function school({ k, at }: Work, walls: Mass) {
  const f = framed([32, southRoadAt(32) + 21], 5)
  const y = at(32, 99)
  k.group = 'own school'
  const ring = boxIn(f, -45, -5.5, 45, 5.5)
  ring.forEach((a, i) => walls.wall(a, ring[(i + 1) % 4], y - 1, y + 0.4, y + 7, '#86685a', [i % 2 ? 3.6 : 3.75, 3.3, 2, 31 + i]))
  pitched(k, f, [-45, -5.5, 45, 5.5], y + 7, y + 9.4, 'slate', '#62615f', 'brick', '#86685a', 0.3)
  for (const x of [-32, 0, 32]) {
    const g = framed(f(x, 0), 95)
    const wing = boxIn(g, -7.5, -5, 7.5, 5)
    wing.forEach((a, i) => walls.wall(a, wing[(i + 1) % 4], y - 1, y + 0.4, y + 7.4, '#8b6c5c', [3.3, 3.4, 2, 47 + x + i]))
    pitched(k, g, [-7.5, -5, 7.5, 5], y + 7.4, y + 10.6, 'slate', '#5d5c5b', 'brick', '#8b6c5c', 0.3)
  }
  block(k, 'painted', boxIn(f, -0.9, -0.9, 0.9, 0.9), y + 9.6, y + 12.2, PALE)
  const peak: Point = [f(0, 0)[0], y + 14, f(0, 0)[1]]
  const cap = boxIn(f, -1.2, -1.2, 1.2, 1.2)
  cap.forEach(([u, v], i) => k.tri('lead', [cap[(i + 1) % 4][0], y + 12.2, cap[(i + 1) % 4][1]], [u, y + 12.2, v], peak, '#5f7a70'))
}

/** In the park: a low house for sports under a curved roof, and the tall fence of its pitch. */
function park({ k, at, whole }: Work) {
  k.group = 'own park'
  const f = framed([-112, 34], 12)
  const y = at(-112, 34)
  const ring = boxIn(f, -16, -8, 16, 8)
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    k.face('boards', W, 0, W.length, y - 0.5, y + 1.1, 0, '#9a7d5c')
    k.face(LOOSE.leaf, W, 0, W.length, y + 1.1, y + 3.4, 0, '#55656c')
  })
  const arcs = 10
  for (let i = 0; i < arcs; i++) {
    const [p, q] = [i, i + 1].map((n) => ({ z: -9 + n * 18 / arcs, up: y + 3.4 + Math.sin(n / arcs * Math.PI) * 2.5 }))
    const at3 = (x: number, { z, up }: { z: number; up: number }): Point => [f(x, z)[0], up, f(x, z)[1]]
    k.quad('seamed', at3(-17, q), at3(17, q), at3(17, p), at3(-17, p), '#8f9a9c')
    for (const x of [-16, 16]) k.quad('boards', ...(x > 0 ? [at3(x, q), at3(x, p)] as const : [at3(x, p), at3(x, q)] as const), ...(x > 0 ? [[f(x, p.z)[0], y + 3.4, f(x, p.z)[1]], [f(x, q.z)[0], y + 3.4, f(x, q.z)[1]]] as [Point, Point] : [[f(x, q.z)[0], y + 3.4, f(x, q.z)[1]], [f(x, p.z)[0], y + 3.4, f(x, p.z)[1]]] as [Point, Point]), '#a58a66')
  }
  const pitch = boxIn(framed([-104, -22], 8), -17, -10, 17, 10)
  pitch.forEach(([u, v], i) => {
    const [a, b] = pitch[(i + 1) % 4]
    const long = Math.hypot(a - u, b - v)
    for (const [low, high] of [[0, 1], [1, 2], [2, 3]]) for (const back of [false, true]) {
      const q: Point[] = [[u, at(u, v) + low, v], [a, at(a, b) + low, b], [a, at(a, b) + high, b], [u, at(u, v) + high, v]]
      if (whole || low === 0) if (!back) k.quad('railing', q[0], q[1], q[2], q[3], '#31463c', [[0, 0], [long, 0], [long, 1], [0, 1]])
    }
  })
}

/** A red bus of two floors on its way along the road in the north. Of no make, and with no number. */
function bus({ k, at }: Work) {
  k.group = 'own bus'
  const u = 24
  const f = framed([u, northRoadAt(u) + 2.6], -20)
  const y = at(u, northRoadAt(u)) + 0.35
  const ring = boxIn(f, -5.4, -1.25, 5.4, 1.25)
  block(k, 'gloss', ring, y, y + 4.05, '#a8231d', '#c9c3b6')
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    for (const [low, high] of [[0.95, 1.85], [2.65, 3.5]]) {
      k.face('gloss', W, 0.12, W.length - 0.12, y + low, y + high, 0.012, '#1a1e22')
      const n = i % 2 ? 1 : 7
      for (let p = 0; p < n; p++) k.face('lit', W, 0.2 + p * (W.length - 0.3) / n, 0.1 + (p + 1) * (W.length - 0.3) / n, y + low + 0.07, y + high - 0.07, 0.02, '#c9a06c')
    }
    if (!(i % 2)) for (const s of [1.9, W.length - 2.4]) for (let n = 0; n < 8; n++) {
      const p = (j: number): Point => W.at(s + Math.cos(j * 0.7854) * 0.48, y + 0.12 + Math.sin(j * 0.7854) * 0.48, 0.02)
      k.tri('plain', W.at(s, y + 0.12, 0.02), p(n + 1), p(n), '#1b1b1c')
    }
  })
}

/** What everybody in the street would know: the terrace, the flats across the road, the school and the farm's own sheds. */
export function town(work: Work) {
  const { k, to, whole } = work
  const walls = new Mass(true)
  terrace(work)
  sheds(work)
  school(work, walls)
  park(work)
  bus(work)
  k.group = 'own flats'
  const random = chance(1957)
  ;[-62, -22, 18, 56].forEach((u, i) => flats(work, walls, [u, northRoadAt(u) - 27 - (i % 2) * 3], 45, 33 + random() * 4, 4, i, whole))
  ;[[-44, -128], [0, -124], [44, -108], [98, -84]].forEach(([u, v], i) => flats(work, walls, [u, v], i === 3 ? -20 : 45, 30, i === 3 ? 5 : 4, i + 5, false))
  to.add(walls.shape()!, { name: 'own town walls', frame: 'building', finish: 'facade', casts: true, receives: true })
}
