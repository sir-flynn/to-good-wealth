import type { Point, Spot } from '../../kit/building/Faces'
import { column, soffit } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import { ball, facing } from './draw'
import { BLACK, FLOOR, IRON, LEAD, MIDDLE, PAINT, PORCH, RUBBED, STONE, UNDER } from './measures'

const OUT: Point = [0, 0, 1]
const [DOOR, CASE, HEAD] = [0.84, 0.98, PORCH.head - 0.2]
/** The hall's own lamplight falls on these. */
const HALL = { half: 2.6, deep: 5.2, high: 3.9, walls: '#a88458', far: '#c29a68', floor: '#7d6a50', ceiling: '#b79a70', wood: '#4a2c1a' }

/** The hall behind the open door: a floor of black and white, a stair that climbs along its far wall, a picture, and a table with flowers. */
function hall(k: Kit) {
  const { half, deep, high, walls, far, floor, ceiling, wood } = HALL
  const [v1, v0, top] = [MIDDLE.front - 0.16, MIDDLE.front - deep, FLOOR + high]
  const room = (a: Point, b: Point, c: Point, d: Point, colour: string, towards: Point) => facing(k, 'glow', [a, b, c, d], colour, towards)
  room([-half, FLOOR, v0], [half, FLOOR, v0], [half, top, v0], [-half, top, v0], far, OUT)
  for (const side of [-1, 1]) room([side * half, FLOOR, v0], [side * half, FLOOR, v1], [side * half, top, v1], [side * half, top, v0], walls, [-side, 0, 0])
  room([-half, top, v0], [half, top, v0], [half, top, v1], [-half, top, v1], ceiling, [0, -1, 0])
  room([-half, FLOOR, v0], [half, FLOOR, v0], [half, FLOOR, v1], [-half, FLOOR, v1], floor, [0, 1, 0])
  for (const side of [-1, 1]) room([side * CASE, top, v1], [side * half, top, v1], [side * half, FLOOR, v1], [side * CASE, FLOOR, v1], walls, [0, 0, -1])
  if (!k.fine) return
  const tile = half * 2 / 8
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) room([-half + i * tile, FLOOR + 0.005, v0 + j * tile], [-half + (i + 1) * tile, FLOOR + 0.005, v0 + j * tile], [-half + (i + 1) * tile, FLOOR + 0.005, v0 + (j + 1) * tile], [-half + i * tile, FLOOR + 0.005, v0 + (j + 1) * tile], '#2c241c', [0, 1, 0])
  const near = v0 + 1.1
  for (let i = 0; i < 12; i++) { // the stair
    const [u, y] = [-1.5 + i * 0.3, FLOOR + (i + 1) * 0.18]
    k.box('glow', [u, FLOOR, v0], [u + 0.3, y, near], i % 2 ? '#a9855a' : '#9c784f')
    k.box('glow', [u + 0.13, y, near - 0.06], [u + 0.17, y + 0.85, near - 0.03], '#e0cda6')
  }
  facing(k, 'glow', [[-1.5, FLOOR + 0.98, near], [2.1, FLOOR + 3.14, near], [2.1, FLOOR + 3.24, near], [-1.5, FLOOR + 1.08, near]], wood, OUT)
  k.box('glow', [-half + 0.02, FLOOR + 1.5, v1 - 2.6], [-half + 0.06, FLOOR + 2.7, v1 - 1.4], '#8a6a34')
  k.box('glow', [-half + 0.06, FLOOR + 1.6, v1 - 2.5], [-half + 0.08, FLOOR + 2.6, v1 - 1.5], '#40524a')
  k.box('glow', [-0.45, FLOOR, v1 - 3], [0.45, FLOOR + 0.8, v1 - 2.3], wood)
  k.lathe('glow', 0, v1 - 2.65, [[0.07, FLOOR + 0.8], [0.13, FLOOR + 1], [0.06, FLOOR + 1.12]], '#d8d2c2', 8)
  for (let i = 0; i < 7; i++) k.lathe('glow', Math.sin(i * 2.4) * 0.16, v1 - 2.65 + Math.cos(i * 2.4) * 0.12, [[0, FLOOR + 1.1 + i * 0.03], [0.11, FLOOR + 1.22 + i * 0.04], [0, FLOOR + 1.34 + i * 0.04]], i % 2 ? '#d9b2a2' : '#e8dcc0', 6)
}

/** The door in its white case: one black leaf closed, the other open into the hall, and a light over both. */
function door(k: Kit) {
  const v = MIDDLE.front
  const W = wall([CASE, v], [-CASE, v])
  const at = (u: number) => CASE - u
  for (const side of [-1, 1]) {
    const [a, b] = [at(side * CASE), at(side * DOOR)].sort((p, q) => p - q)
    k.block('painted', W, a, b, FLOOR, HEAD, -0.2, 0.05, PAINT)
  }
  k.block('painted', W, 0, CASE * 2, 2.84, 2.96, -0.12, 0.06, PAINT)
  k.face('glow', W, at(DOOR), at(-DOOR), 2.96, HEAD, -0.1, '#e8bd7c')
  k.block('painted', W, 0, CASE * 2, HEAD - 0.07, HEAD, -0.2, 0.06, PAINT)
  for (const u of [-0.5, -0.17, 0.17, 0.5]) k.block('painted', W, at(u) - 0.018, at(u) + 0.018, 2.96, HEAD - 0.07, -0.1, -0.05, PAINT, 'bt')
  k.block('gloss', W, at(0), at(-DOOR), FLOOR, 2.84, -0.14, -0.08, BLACK)
  // the open leaf stands at right angles to the wall, within
  k.box('gloss', [DOOR - 0.06, FLOOR, v - 1], [DOOR, 2.84, v - 0.16], BLACK, '')
  for (const [low, high] of [[0.2, 0.66], [0.82, 1.5], [1.64, 2.14]]) { // raised panels
    k.block('gloss', W, at(-0.13), at(-DOOR + 0.13), FLOOR + low, FLOOR + high, -0.08, -0.062, '#26282b')
    facing(k, 'gloss', [[DOOR - 0.065, FLOOR + low, v - 0.87], [DOOR - 0.065, FLOOR + low, v - 0.29], [DOOR - 0.065, FLOOR + high, v - 0.29], [DOOR - 0.065, FLOOR + high, v - 0.87]], '#26282b', [-1, 0, 0])
  }
  k.block('gloss', W, at(-0.07) - 0.02, at(-0.07) + 0.02, FLOOR + 0.98, FLOOR + 1.14, -0.08, -0.03, '#c99f4f')
  k.block('gloss', W, at(-0.42) - 0.05, at(-0.42) + 0.05, FLOOR + 1.56, FLOOR + 1.72, -0.08, -0.04, '#c99f4f')
  // the wall between the case and what lies within, to either side and over it
  for (const side of [-1, 1]) facing(k, 'glow', [[side * DOOR, FLOOR, v - 0.2], [side * DOOR, FLOOR, v], [side * DOOR, 2.84, v], [side * DOOR, 2.84, v - 0.2]], '#b3a07c', [-side, 0, 0])
}

/** A lantern of six panes in an iron frame, on a chain. */
function lantern(k: Kit, u: number, v: number, top: number) {
  const [low, high, r] = [top - 1.02, top - 0.42, 0.17]
  k.lathe('glow', u, v, [[r * 0.72, low], [r, high]], '#f9cd8c', 6)
  k.lathe('iron', u, v, [[0.01, low - 0.12], [r * 0.7, low - 0.03], [r * 0.82, low + 0.02]], IRON, 6)
  k.lathe('iron', u, v, [[r * 1.16, high - 0.02], [r * 1.16, high + 0.03], [r * 0.5, high + 0.16], [0.03, high + 0.22], [0.012, high + 0.24], [0.012, top]], IRON, 6)
  for (let i = 0; i < 6; i++) {
    const t = i / 6 * Math.PI * 2
    const [x, z] = [Math.sin(t), Math.cos(t)]
    const at = (by: number, y: number, aside: number): Point => [u + x * r * by + z * aside, y, v + z * r * by - x * aside]
    k.quad('iron', at(0.75, low, -0.012), at(0.75, low, 0.012), at(1.03, high, 0.012), at(1.03, high, -0.012), IRON)
  }
}

/** The curved top of the porch: a flat bow of white mouldings under lead. */
function crest(k: Kit, foot: number, front: number) {
  const { half, rise } = PORCH
  const N = k.fine ? 20 : 10
  const [THICK, back] = [0.27, MIDDLE.front]
  const top = (i: number): [number, number] => {
    const t = i / N * 2 - 1
    return [t * half, foot + (rise - THICK) * (1 - t * t)]
  }
  for (let i = 0; i < N; i++) {
    const [[u0, y0], [u1, y1]] = [top(i), top(i + 1)]
    const up: Point = [y0 - y1, u1 - u0, 0]
    const down: Point = [y1 - y0, u0 - u1, 0]
    const strip = (d0: number, d1: number, out: number, colour: string) => facing(k, 'painted', [[u0, y0 + d0, out], [u1, y1 + d0, out], [u1, y1 + d1, out], [u0, y0 + d1, out]], colour, OUT)
    const over = (d: number, out0: number, out1: number, colour: string, towards: Point, finish = 'painted') => facing(k, finish, [[u0, y0 + d, out0], [u1, y1 + d, out0], [u1, y1 + d, out1], [u0, y0 + d, out1]], colour, towards)
    facing(k, 'painted', [[u0, foot, front], [u1, foot, front], [u1, y1 + 0.02, front], [u0, y0 + 0.02, front]], '#d9d4c8', OUT)
    over(0, front, front + 0.14, UNDER, down)
    strip(0, 0.1, front + 0.14, PAINT)
    over(0.1, front + 0.14, front + 0.3, UNDER, down)
    strip(0.1, THICK, front + 0.3, PAINT)
    over(THICK, front + 0.33, back, LEAD, up, 'seamed')
    strip(THICK - 0.03, THICK, front + 0.33, LEAD)
  }
  for (const side of [-1, 1]) facing(k, 'painted', [[side * half, foot, back], [side * half, foot, front + 0.3], [side * half, foot + THICK, front + 0.3], [side * half, foot + THICK, back]], PAINT, [side, 0, 0])
}

/** The porch: three broad steps, two pairs of white columns, a curved top, and the lantern that hangs in it. */
export function porch(k: Kit) {
  const { columns, out, head, beam } = PORCH
  ;[FLOOR, 0.36, 0.18].forEach((top, i) => {
    const [half, v] = [3.12 + i * 0.1, out + 0.54 + i * 0.42]
    k.box('ashlar', [-half, -0.6, MIDDLE.front], [half, top - 0.04, v - 0.03], '#cfc9bb')
    k.box('slabs', [-half - 0.03, top - 0.05, MIDDLE.front], [half + 0.03, top, v], STONE, '') // each tread stands out a little over its riser
  })
  for (const side of [-1, 1]) {
    for (const u of columns) {
      const radius = 0.22
      column(k, 'white', [side * u, out], FLOOR, head - 0.24, radius, PAINT, k.fine ? 20 : 10)
      k.lathe('white', side * u, out, [[radius * 0.86, head - 0.3], [radius * 1.02, head - 0.28], [radius * 0.9, head - 0.25], [radius * 0.9, head - 0.16], [radius * 1.34, head - 0.08]], PAINT, k.fine ? 20 : 10)
      k.box('painted', [side * u - 0.31, head - 0.09, out - 0.31], [side * u + 0.31, head, out + 0.31], PAINT, 't')
      const W = wall([side * u + 0.5, MIDDLE.front], [side * u - 0.5, MIDDLE.front])
      k.block('painted', W, 0.27, 0.73, FLOOR, head, 0, 0.14, '#d5d0c4')
      k.block('painted', W, 0.2, 0.8, FLOOR, FLOOR + 0.24, 0, 0.2, '#d5d0c4')
      k.block('painted', W, 0.2, 0.8, head - 0.16, head, 0, 0.2, '#d5d0c4')
    }
    const u = side * 3.78 // brick posts with a stone ball, one at each side of the steps
    k.box('bricks', [u - 0.42, -0.6, out + 0.36], [u + 0.42, 0.92, out + 1.2], RUBBED)
    k.box('ashlar', [u - 0.47, -0.6, out + 0.31], [u + 0.47, 0.16, out + 1.25], STONE)
    k.box('ashlar', [u - 0.5, 0.92, out + 0.28], [u + 0.5, 1.09, out + 1.28], STONE, '')
    ball(k, u, out + 0.78, 1.09, 0.34, STONE, k.fine ? 16 : 9)
  }
  const [half, edge] = [columns[1] + 0.36, out + 0.35]
  const line: Spot[] = [[half, MIDDLE.front], [half, edge], [-half, edge], [-half, MIDDLE.front]]
  soffit(k, 'painted', rect(-half, MIDDLE.front, half, edge), head, '#cbc5b8')
  k.sweep('painted', line, [[0, head], [0, head + 0.17], [0.04, head + 0.18], [0.04, head + 0.4], [0.09, head + 0.43], [0.09, head + 0.47]], PAINT, false)
  k.sweep('painted', line, [[0.09, head + 0.47], [0.3, head + 0.49]], UNDER, false)
  k.sweep('painted', line, [[0.3, head + 0.49], [0.3, head + 0.57], [0.37, head + beam], [0, head + beam + 0.02]], PAINT, false)
  crest(k, head + beam, edge + 0.04)
  lantern(k, 0, out - 0.75, head)
  door(k)
  hall(k)
}
