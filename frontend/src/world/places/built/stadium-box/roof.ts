import { PlaneGeometry } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Stand } from '../../kit/parts'
import { fromGeometry } from '../../kit/shape'
import { ARCH, behind, BLOCKS, LIP, OUTER, RING, TREAD, UPPER } from './measures'
import { bar, type Stage } from './stage'

const RAD = Math.PI / 180
const [UNDER, RIB, CREAMY, SHEET, WHITE] = ['#5a5f67', '#33363d', '#d8cda2', '#a9adb0', '#eceae4']

/** A point of the roof: 0 at its inner edge, 1 at the stadium's wall. */
function roofAt(block: number, t: number, y: number, along = 0): Point {
  const [a, b] = [behind(block, 0, y, along, LIP.ring, LIP.corner), behind(block, 0, y, along, OUTER.ring, OUTER.corner - 1.5)]
  return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]
}
const lower = (t: number) => LIP.y + (OUTER.y - 1 - LIP.y) * t
const upper = (t: number) => LIP.y + 1.9 + Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) * 2.4 - t * 1.2
/** The part of the roof that lets the light through. */
const CLEAR = 0.2

/** The ring of the roof: dark underneath with its ribs, cream where it lets the day through, and pale sheets above. */
function ring(k: Kit, fine: boolean, halves: boolean) {
  for (let block = 0; block < BLOCKS; block++) {
    const under = (t0: number, t1: number, finish: string, colour: string, drop = 0) => k.quad(finish, roofAt(block, t0, lower(t0) - drop), roofAt(block, t0, lower(t0) - drop, 1), roofAt(block, t1, lower(t1) - drop, 1), roofAt(block, t1, lower(t1) - drop), colour)
    const over = (t0: number, t1: number, finish: string, colour: string) => k.quad(finish, roofAt(block, t1, upper(t1)), roofAt(block, t1, upper(t1), 1), roofAt(block, t0, upper(t0), 1), roofAt(block, t0, upper(t0)), colour)
    under(0, CLEAR, 'skin', CREAMY)
    under(CLEAR, 1, 'skin', UNDER)
    over(0, CLEAR, 'sheets', '#cfc8ac')
    over(CLEAR, 0.6, 'sheets', SHEET)
    over(0.6, 1, 'sheets', SHEET)
    // the rim round the opening, a deep white box
    const [a, b] = [roofAt(block, 0, 0), roofAt(block, 0, 0, 1)]
    k.quad('skin', [b[0], lower(0), b[2]], [a[0], lower(0), a[2]], [a[0], upper(0), a[2]], [b[0], upper(0), b[2]], WHITE)
    // ribs from the rim out to the wall, and a lattice girder beside each
    const rib = (along: number, t0: number, t1: number, deep: number, wide: number, colour: string) => {
      const [p, q] = [roofAt(block, t0, lower(t0), along), roofAt(block, t1, lower(t1), along)]
      const long = Math.hypot(q[0] - p[0], q[2] - p[2])
      const [x, z] = [(q[2] - p[2]) / long * wide / 2, -(q[0] - p[0]) / long * wide / 2]
      const at = ([u, y, v]: Point, side: number, down: number): Point => [u + x * side, y - down, v + z * side]
      k.quad('skin', at(p, 1, deep), at(p, -1, deep), at(q, -1, deep), at(q, 1, deep), colour)
      k.quad('skin', at(p, -1, deep), at(p, -1, 0), at(q, -1, 0), at(q, -1, deep), colour)
      k.quad('skin', at(p, 1, 0), at(p, 1, deep), at(q, 1, deep), at(q, 1, 0), colour)
      k.quad('skin', at(p, 1, 0), at(p, -1, 0), at(p, -1, deep), at(p, 1, deep), colour)
    }
    rib(0, 0, 1, 1.1, 0.5, RIB)
    if (halves) rib(0.5, 0, CLEAR, 0.5, 0.25, '#8f8a78')
    if (fine) for (const t of [0.35, 0.62]) bar(k, 'skin', roofAt(block, t, lower(t) - 0.9), roofAt(block, t, lower(t) - 0.9, 1), 0.22, RIB)
  }
}

/** White struts in zigzag between the last row and the roof, with the sky behind them. */
function struts(k: Kit, sides: number) {
  const [deep, foot] = [UPPER.deep + UPPER.rows * TREAD + 0.9, UPPER.y + UPPER.rows * UPPER.rise + 1]
  for (let block = 0; block < BLOCKS; block++) for (let i = 0; i < 2; i++) {
    const [a, b, c] = [behind(block, deep, foot, i / 2), behind(block, deep + 1.2, LIP.y + 0.9, (i + 0.5) / 2), behind(block, deep, foot, (i + 1) / 2)]
    // round the ends they are seen one behind another: half of them, and grey ones, or they would be a scribble
    const end = Math.abs(RING[block].out[0]) > 0.45
    if (end && (i || Math.abs(RING[block].out[0]) > 0.97)) continue
    const colour = end ? '#5f636c' : WHITE
    bar(k, 'skin', a, b, 0.17, colour, sides)
    bar(k, 'skin', c, b, 0.17, colour, sides)
  }
}

/** Lamps in clusters under the rim, and the glare about each. */
function floodlights(stage: Stage, k: Kit) {
  const stands: Stand[] = []
  for (let block = 0; block < BLOCKS; block++) for (const along of [0.25, 0.75]) {
    const [p, q] = [roofAt(block, 0.03, LIP.y - 0.55, along - 0.14), roofAt(block, 0.03, LIP.y - 0.55, along + 0.14)]
    const inward = roofAt(block, -0.03, LIP.y - 1.05, along)
    const way = [inward[0] - (p[0] + q[0]) / 2, inward[2] - (p[2] + q[2]) / 2]
    const l = Math.hypot(...way)
    const [x, z] = [way[0] / l, way[1] / l]
    const at = ([u, y, v]: Point, out: number, up: number): Point => [u + x * out, y + up, v + z * out]
    k.quad('lit', at(q, 0.45, -0.25), at(p, 0.45, -0.25), at(p, 0.1, 0.55), at(q, 0.1, 0.55), '#f2f6ff')
    k.quad('skin', at(p, 0.45, -0.25), at(q, 0.45, -0.25), at(q, -0.3, 0.5), at(p, -0.3, 0.5), '#17181b')
    k.quad('skin', at(p, 0.43, -0.27), at(q, 0.43, -0.27), at(q, 0.08, 0.57), at(p, 0.08, 0.57), '#17181b')
    stands.push({ at: [(p[0] + q[0]) / 2 + x * 0.6, LIP.y - 0.4 + stage.floor, (p[2] + q[2]) / 2 + z * 0.6], size: 4.2 })
  }
  stage.to.crowd(stage.to.shape('glare', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), stands, { name: 'glare', frame: 'building', finish: 'glare' })
}

/** The two great screens, which hang at the ends and tell the score in bars and dots: no words, no crest. */
function screens(k: Kit) {
  for (const [block, way] of [[14, -1], [37, 1]] as const) {
    const u = behind(block, 13, 0, 1)[0] * 0.5 + behind(block, 13, 0)[0] * 0.5
    const v = (behind(block, 0, 0)[2] + behind(block + 1, 0, 0)[2]) / 2
    const [low, high, half] = [36, 45, 12.5]
    const quad = (s0: number, y0: number, s1: number, y1: number, out: number, finish: string, colour: string) => {
      const at = (s: number, y: number): Point => [u + way * out, y, v + way * -s]
      k.quad(finish, at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1), colour)
    }
    k.box('skin', [Math.min(u, u - way * 0.9), low - 0.3, v - half - 0.3], [Math.max(u, u - way * 0.9), high + 0.3, v + half + 0.3], '#17181b', '')
    quad(-half, low, half, high, 0.03, 'lit', '#15101f')
    quad(-half, low + 5.2, -0.4, high, 0.05, 'lit', '#4a2360')
    quad(0.4, low + 5.2, half, high, 0.05, 'lit', '#cdbf9c')
    for (let i = 0; i < 2; i++) quad(-10.4 + i * 2.6, low + 2, -8.6 + i * 2.6, low + 3.8, 0.05, 'lit', '#8a55b0')
    for (let i = 0; i < 2; i++) quad(2.2 + i * 2.6, low + 2, 4 + i * 2.6, low + 3.8, 0.05, 'lit', '#e9dfc8')
    quad(-half + 1, low + 0.6, half - 1, low + 0.9, 0.05, 'lit', '#3a3348')
    quad(-half + 1, low + 0.6, half - 4.5, low + 0.9, 0.06, 'lit', '#c8ccd8')
    for (const s of [-8, 8]) bar(k, 'skin', [u - way * 0.4, high, v + s], [u - way * 0.4, LIP.y + 1, v + s], 0.15, RIB)
  }
}

/** How high the arch stands at so much of its way across, 0 to 1: a hanging chain turned over, a little fuller at its shoulders. */
function curve(t: number) {
  const x = t * 2 - 1
  const a = 1.05
  const chain = (Math.cosh(a) - Math.cosh(a * x)) / (Math.cosh(a) - 1)
  return chain * 0.72 + (1 - x ** 4) * 0.28
}
const middleOf = (t: number): Point => {
  const up = ARCH.high * curve(t) - ARCH.thick * curve(t)
  return [ARCH.west + (ARCH.east - ARCH.west) * t, 12 + up * (1 - 12 / ARCH.high), ARCH.foot - up * Math.tan(ARCH.lean * RAD)]
}

/** The white lattice arch over the north stand: a round tube of slanted bars between rings, tapering to a point at either foot. */
function arch(k: Kit, fine: boolean, detail: Stage['detail']) {
  const PIECES = 41
  const SIDES = detail.shadows ? 8 : 6
  // stations so that every piece is as long as the next
  const fineLine = Array.from({ length: 401 }, (_, i) => middleOf(i / 400))
  const runs = [0]
  for (let i = 1; i <= 400; i++) runs.push(runs[i - 1] + Math.hypot(...[0, 1, 2].map((n) => fineLine[i][n] - fineLine[i - 1][n])))
  const long = runs[400]
  const at = (s: number) => {
    const i = Math.max(1, runs.findIndex((run) => run >= s - 1e-6))
    const t = (s - runs[i - 1]) / (runs[i] - runs[i - 1])
    return [0, 1, 2].map((n) => fineLine[i - 1][n] + (fineLine[i][n] - fineLine[i - 1][n]) * t) as unknown as Point
  }
  const lean: Point = [0, -Math.sin(ARCH.lean * RAD), -Math.cos(ARCH.lean * RAD)] // out of the plane it stands in
  const rings = Array.from({ length: PIECES + 1 }, (_, i) => {
    const s = long * i / PIECES
    const c = at(s)
    const [p, q] = [at(Math.max(0, s - 1)), at(Math.min(long, s + 1))]
    const w = [0, 1, 2].map((n) => q[n] - p[n])
    const l = Math.hypot(...w)
    const way = w.map((value) => value / l)
    const up = [way[1] * lean[2] - way[2] * lean[1], way[2] * lean[0] - way[0] * lean[2], way[0] * lean[1] - way[1] * lean[0]]
    const r = ARCH.thick * Math.min(1, 0.12 + Math.min(s, long - s) / 25)
    return Array.from({ length: SIDES }, (_, j): Point => {
      const t = (j + (i % 2) * 0.5) / SIDES * Math.PI * 2
      return [0, 1, 2].map((n) => c[n] + (up[n] * Math.cos(t) + lean[n] * Math.sin(t)) * r) as unknown as Point
    })
  })
  const shine = (y: number) => { const t = Math.min(1, Math.max(0, (y - 5) / 130)); return t < 0.35 ? '#fdf6ea' : t < 0.7 ? '#eef0f4' : '#dfe6f4' }
  const thick = fine ? 0.24 : 0.28
  const sides = fine ? 4 : 3
  rings.forEach((ring, i) => {
    for (let j = 0; j < SIDES; j++) {
      const next = (j + 1) % SIDES
      bar(k, 'arch', ring[j], ring[next], thick * 1.1, shine(ring[j][1]), sides)
      if (i === PIECES) continue
      const other = rings[i + 1]
      // each point runs on to the two beside it in the next ring, which is turned by half a step
      bar(k, 'arch', ring[j], other[i % 2 ? next : j], thick, shine(ring[j][1]), sides)
      bar(k, 'arch', ring[j], other[i % 2 ? j : (j + SIDES - 1) % SIDES], thick, shine(ring[j][1]), sides)
    }
  })
}

/** Cables in pairs from the arch to nine tripods on the edge of the north roof, and longer ones over to the south. */
function cables(k: Kit) {
  const CABLE = '#b4b9c4'
  for (let i = 0; i < 9; i++) {
    const t = 0.16 + i / 8 * 0.68
    const top = middleOf(t)
    const u = ARCH.west + (ARCH.east - ARCH.west) * (0.27 + i / 8 * 0.46)
    const [v, y] = [-36, LIP.y + 2]
    const head: Point = [u, y + 8, v]
    for (const [a, b] of [[-1.8, 1.6], [1.8, 1.6], [0, -2.4]]) bar(k, 'skin', [u + a, y, v + b], head, 0.16, WHITE, 4)
    for (const d of [-0.5, 0.5]) bar(k, 'arch', [head[0] + d, head[1], head[2]], [top[0] + d * 3, top[1], top[2]], 0.1, CABLE, 3)
    if (i % 2 === 0) for (const d of [-0.5, 0.5]) bar(k, 'arch', [3 + (u - 3) * 0.95 + d, LIP.y + 2, 64], [top[0] + d * 3, top[1], top[2]], 0.09, CABLE, 3)
  }
}

export function roof(stage: Stage) {
  const fine = stage.detail.mouldings
  const above = stage.kit('roof', { casts: true })
  ring(above.k, fine, Boolean(stage.detail.shadows))
  above.done()
  const under = stage.kit('under the roof')
  struts(under.k, fine ? 4 : 3)
  floodlights(stage, under.k)
  screens(under.k)
  cables(under.k)
  under.done()
  const over = stage.kit('arch')
  arch(over.k, fine, stage.detail)
  over.done()
}
