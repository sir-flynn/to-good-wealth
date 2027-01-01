import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { arc } from '../../kit/building/Kit'
import { Faces } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { shapeOf, values } from '../../kit/shape'
import { rect } from '../curves'
import type { Work } from '../kind'
import { BROOK, CANTED, COLOURS, CORNER, DAVIES, DOOR, EAST, FLANK, MEWS, MIDDLE, NORTH, RAILS, REACH, ROAD, SOUTH, SUNK, WEST, WING } from './measures'
import { isClose, setDown } from './parts'

// The two streets and the mews: asphalt wet from a shower, kerbs of granite, slabs of York stone, and the black railings with gilt tips.

const { slabs, kerb, iron, gilt } = COLOURS
const ASPHALT = '#3a3b3f'

/** One of the four pavements that meet at the crossing: its kerb, which goes round the corner, and its slabs as far as `inner`, the line of the houses from the one end to the other. */
function pavement(k: Kit, across: 1 | -1, down: 1 | -1, inner: readonly Spot[]) {
  const [u, v] = [DAVIES.middle + across * DAVIES.half, BROOK.middle + down * BROOK.half]
  const middle: Spot = [u + across * CORNER, v + down * CORNER]
  // from the far end along Brook Street to the corner, and down Davies Street
  const turn = Array.from({ length: 11 }, (_, i): Spot => {
    const t = i / 10 * Math.PI / 2
    return [middle[0] - across * Math.sin(t) * CORNER, middle[1] - down * Math.cos(t) * CORNER]
  })
  const line: Spot[] = [[across * REACH, v], ...turn, [u, down * REACH]]
  const edge = across * down > 0 ? [...line].reverse() : line
  k.sweep('painted', edge, [[0.02, ROAD - 0.25], [0.02, -0.03], [0, 0]], '#77746d', false)
  k.sweep('painted', edge, [[0, 0], [-0.3, 0.004]], kerb, false)
  const shrunk = (spot: Spot, i: number): Spot => { // what lies within the kerb stones
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const way = across * down > 0 ? 1 : -1
    return [spot[0] - way * (b[1] - a[1]) / long * 0.3, spot[1] + way * (b[0] - a[0]) / long * 0.3]
  }
  k.cap('paving', [...line.map(shrunk), ...[...inner].reverse()], 0.004, slabs)
}

function roads(k: Kit) {
  k.group = 'own streets'
  const [b0, b1] = [BROOK.middle - BROOK.half - CORNER, BROOK.middle + BROOK.half + CORNER]
  const [d0, d1] = [DAVIES.middle - DAVIES.half - CORNER, DAVIES.middle + DAVIES.half + CORNER]
  for (const box of [[-REACH, b0 + CORNER, d0, b1 - CORNER], [d1, b0 + CORNER, REACH, b1 - CORNER], [d0 + CORNER, -REACH, d1 - CORNER, b0], [d0 + CORNER, b1, d1 - CORNER, REACH], [d0, b0, d1, b1]] as const) k.cap('asphalt', rect(box[0], box[1], box[2], box[3]), ROAD, ASPHALT)
  k.cap('asphalt', rect(WEST, MEWS.from, REACH, MEWS.to), -0.02, '#47464a')
  const front: Spot[] = [[REACH, NORTH], [WING, NORTH], [WING, RAILS.north], [MIDDLE.to, RAILS.north], [MIDDLE.to, NORTH], [MIDDLE.from, NORTH], [MIDDLE.from, RAILS.north], [RAILS.west, RAILS.north], [RAILS.west, SOUTH], [WEST, SOUTH], [WEST, REACH]]
  pavement(k, 1, 1, front)
  pavement(k, -1, 1, [[-REACH, NORTH], [DAVIES.far - 4.5, NORTH], ...arc([DAVIES.far - 4.5, NORTH + 4.5], 4.5, Math.PI, Math.PI / 2, 6), [DAVIES.far, REACH]])
  pavement(k, 1, -1, [[REACH, BROOK.far], [WEST, BROOK.far], [WEST, -REACH]])
  pavement(k, -1, -1, [[-REACH, BROOK.far], [DAVIES.far, BROOK.far], [DAVIES.far, -REACH]])
  // the floor of the sunk areas
  k.cap('lead', rect(RAILS.west, RAILS.north, WING, NORTH + 1), -SUNK + 0.08, '#4b4843')
  k.cap('lead', rect(RAILS.west, NORTH, WEST + 1, SOUTH), -SUNK + 0.08, '#4b4843')
}

/** The railings of the old house on their white kerb, with the box hedge behind them, along a line that has the street on its left. */
function railings({ k, to, flowers, whole, detail }: Work) {
  const lines: Spot[][] = [
    [[WEST, SOUTH], [RAILS.west, SOUTH], [RAILS.west, RAILS.north], [MIDDLE.from, RAILS.north], [MIDDLE.from, NORTH - MIDDLE.out]],
    [[MIDDLE.to, NORTH - MIDDLE.out], [MIDDLE.to, RAILS.north], [WING, RAILS.north], [WING, NORTH]],
  ]
  const posts: Stand[] = []
  const spears: Stand[] = []
  const tufts: Parameters<Work['flowers']>[0][number][] = []
  for (const line of lines) {
    k.group = 'own railings'
    k.sweep('ashlar', line, [[0, -SUNK], [0.12, -0.06], [0.12, 0.36], [0.06, 0.4], [-0.16, 0.4], [-0.16, 0.3], [-0.16, -SUNK]], '#d9d4c8', false)
    line.slice(1).forEach((b, i) => {
      const a = line[i]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const way: Spot = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const spot = (s: number, out: number): Spot => [a[0] + way[0] * s + way[1] * out, a[1] + way[1] * s - way[0] * out]
      const at = (s: number, y: number, out = -0.02): Point => [spot(s, out)[0], y, spot(s, out)[1]]
      const n = Math.max(1, Math.round(long / 1.1))
      const made = Array.from({ length: n }, (_, j) => detail.corners && isClose(...spot((j + 0.5) * long / n, 0)))
      for (let j = 0, from = 0; j < n; j++) { // drawn on a face as far as the next that is made bar by bar
        if (made[j]) for (let m = 1; m < 8; m++) spears.push({ at: at((j + m / 8) * long / n, 0.4), turn: Math.atan2(way[1], -way[0]) })
        if (j < n - 1 && made[j + 1] === made[j]) continue
        const [s0, s1] = [from * long / n, (j + 1) * long / n]
        if (made[j]) for (const y of [0.47, 1.33]) k.sweep('iron', [[at(s0, 0)[0], at(s0, 0)[2]], [at(s1, 0)[0], at(s1, 0)[2]]], [[-0.02, y - 0.02], [0.02, y - 0.02], [0.02, y + 0.02], [-0.02, y + 0.02], [-0.02, y - 0.02]], iron, false)
        else k.quad('fence', at(s1, 0.4), at(s0, 0.4), at(s0, 1.62), at(s1, 1.62), iron, [[s1, 0], [s0, 0], [s0, 1.22], [s1, 1.22]])
        from = j + 1
      }
      for (let j = 0; j <= n; j++) posts.push({ at: [at(j * long / n, 0)[0], 0.4, at(j * long / n, 0)[2]], turn: Math.atan2(way[1], -way[0]) })
      if (long < 3) return
      // the hedge: a clipped body, roughened with leaves where somebody stands near
      const [s0, s1] = [0.2, long - 0.2]
      const wallOf = (o: number, flip: boolean) => (flip ? k.quad('hedge', at(s0, 0.1, o), at(s1, 0.1, o), at(s1, 1.28, o), at(s0, 1.28, o), HEDGE) : k.quad('hedge', at(s1, 0.1, o), at(s0, 0.1, o), at(s0, 1.28, o), at(s1, 1.28, o), HEDGE))
      wallOf(-0.24, false)
      wallOf(-0.78, true)
      k.quad('hedge', at(s1, 1.28, -0.24), at(s0, 1.28, -0.24), at(s0, 1.28, -0.78), at(s1, 1.28, -0.78), HEDGE)
      if (whole) for (let s = s0; s < s1; s += 0.085) {
        const top = tufts.length % 5 > 2
        const [u, v] = spot(s, top ? -0.3 - 0.42 * ((tufts.length * 7 % 11) / 11) : -0.25)
        tufts.push({ at: [u, v], y: top ? 1.22 : 1.24 - 0.85 * ((tufts.length * 5 % 13) / 13), size: 0.17 + (tufts.length * 3 % 7) * 0.014, colour: ['#31552a', '#3d6332', '#284822', '#4a7038'][tufts.length % 4] })
      }
    })
  }
  if (tufts.length) flowers(tufts, 'hedge')
  setDown(to, 'railing posts', (f) => {
    f.box('iron', [-0.03, 0, -0.03], [0.03, 1.3, 0.03], iron)
    f.lathe('gilt', 0, 0, k.fine ? [[0.02, 1.28], [0.055, 1.34], [0.03, 1.4], [0.062, 1.47], [0, 1.62]] : [[0.055, 1.3], [0, 1.6]], gilt, k.fine ? 6 : 4)
  }, posts, { casts: false })
  setDown(to, 'spears', (f) => {
    f.lathe('iron', 0, 0, [[0.0105, 0], [0.0105, 1.02]], iron, 5)
    f.lathe('gilt', 0, 0, [[0.011, 1.0], [0.03, 1.08], [0, 1.22]], gilt, 5)
  }, spears, { casts: false })
}
const HEDGE = '#2f4a25'

/** A black lamp post with a lantern of six panes. */
function lampPost(fine: boolean) {
  return (f: Faces) => {
    f.lathe('iron', 0, 0, fine ? [[0.24, 0], [0.24, 0.18], [0.17, 0.3], [0.15, 0.95], [0.18, 1.02], [0.09, 1.2], [0.07, 2.2], [0.1, 2.3], [0.06, 2.4], [0.05, 4.9], [0.1, 5], [0.05, 5.1], [0.14, 5.25]] : [[0.22, 0], [0.16, 0.9], [0.07, 1.2], [0.05, 5], [0.14, 5.25]], iron, fine ? 10 : 6)
    f.box('iron', [-0.42, 4.72, -0.02], [0.42, 4.77, 0.02], iron, '')
    f.lathe('iron', 0, 0, [[0.31, 5.83], [0.34, 5.87], [0.2, 6.02], [0.08, 6.1], [0.1, 6.16], [0, 6.3]], iron, 6)
    f.lathe('iron', 0, 0, [[0.14, 5.24], [0.2, 5.3], [0.19, 5.32]], iron, 6)
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2
      const [x, z] = [Math.sin(a), Math.cos(a)]
      f.quad('iron', [x * 0.2 + z * 0.015, 5.3, z * 0.2 - x * 0.015], [x * 0.2 - z * 0.015, 5.3, z * 0.2 + x * 0.015], [x * 0.31 - z * 0.015, 5.85, z * 0.31 + x * 0.015], [x * 0.31 + z * 0.015, 5.85, z * 0.31 - x * 0.015], iron)
    }
  }
}

const LAMP_EVERY = 28
function lampSpots(): Spot[] {
  const spots: Spot[] = []
  const out = 0.75
  for (let at = -2; at < REACH - 8; at += LAMP_EVERY) spots.push([at, BROOK.middle + BROOK.half + out], [at + 12, BROOK.middle - BROOK.half - out])
  for (const at of [-26.5, WEST + 5.4]) spots.push([at - (at > -30 ? 0 : 0), at > -30 ? BROOK.middle + BROOK.half + out : BROOK.middle - BROOK.half - out])
  for (let at = DAVIES.far - 12; at > -REACH; at -= LAMP_EVERY) spots.push([at, BROOK.middle + BROOK.half + out], [at - 12, BROOK.middle - BROOK.half - out])
  for (let at = -8; at < REACH - 8; at += LAMP_EVERY) spots.push([DAVIES.middle + DAVIES.half + out, at], [DAVIES.middle - DAVIES.half - out, at + 12])
  for (let at = BROOK.far - 16; at > -REACH; at -= LAMP_EVERY) spots.push([DAVIES.middle + DAVIES.half + out, at], [DAVIES.middle - DAVIES.half - out, at - 12])
  return spots
}

/** Light on the street, each a square of its own just over the slabs. */
function spills({ to }: Work, lamps: readonly Spot[]) {
  const [position, across, color]: number[][] = [[], [], []]
  const lay = (u: number, v: number, a: number, b: number, y: number, [r, g, c]: readonly [number, number, number]) => {
    for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
      position.push(u + s * a, y, v + t * b)
      across.push(s, t)
      color.push(r, g, c)
    }
  }
  const warm = (power: number) => [1 * power, 0.56 * power, 0.24 * power] as const
  for (const [u, v] of lamps) lay(u, v, 5, 5, 0.03, warm(0.3))
  for (const u of CANTED) lay(u, NORTH - 3.1, 2.8, 2.6, 0.03, warm(u > FLANK[0] + 3 && u < 4 ? 0.62 : 0.24))
  lay(DOOR, NORTH - 3.2, 7, 5.6, 0.035, warm(0.85))
  lay((WING + EAST) / 2, NORTH - 1.6, 3.6, 3, 0.03, warm(0.45))
  lay(WEST - 1.4, 11.9, 2.4, 2.4, 0.03, warm(0.4))
  for (let u = -28; u < 60; u += 7.5) lay(u, BROOK.far + 1.2, 3.6, 2.2, 0.03, warm(0.16))
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2), color: values(color, 3) }), { name: 'own light on the street', frame: 'building', finish: 'spill' })
}

/** Small islands in the mouth of Davies Street, each with a lit bollard. */
function islands(k: Kit) {
  k.group = 'own islands'
  for (const v of [BROOK.middle + BROOK.half + 6, BROOK.middle - BROOK.half - 6]) {
    const ring: Spot[] = [...arc([DAVIES.middle, v + 1.1], 0.6, Math.PI / 2, -Math.PI / 2, 6), ...arc([DAVIES.middle, v - 1.1], 0.6, -Math.PI / 2, -Math.PI * 1.5, 6)]
    k.sweep('painted', ring, [[0.02, ROAD - 0.1], [0.02, -0.03], [-0.02, 0], [-0.14, 0]], kerb)
    k.cap('paving', ring, -0.004, slabs)
    for (const d of [-1, 1]) {
      const at = v + d * 1.05
      k.lathe('gloss', DAVIES.middle, at, [[0.16, 0], [0.16, 0.5]], '#1c1c1e', 10)
      k.lathe('lit', DAVIES.middle, at, [[0.15, 0.5], [0.15, 0.86]], '#f4e6c4', 10)
      k.lathe('gloss', DAVIES.middle, at, [[0.17, 0.86], [0.17, 0.95], [0.1, 1.04], [0, 1.06]], '#1c1c1e', 10)
    }
  }
}

/** What stands on the corners of the crossing: a red pillar box, a row of black bollards, a bin. */
function corners(k: Kit) {
  k.group = 'own corners'
  const sides = k.fine ? 18 : 8
  const [u, v] = [DAVIES.middle - DAVIES.half - 1.15, BROOK.middle + BROOK.half + 5.2]
  k.lathe('gloss', u, v, [[0.27, 0], [0.27, 0.16], [0.235, 0.18], [0.235, 1.28], [0.28, 1.31], [0.29, 1.4], [0.24, 1.46], [0.12, 1.54], [0, 1.56]], '#a8161c', sides)
  k.lathe('gloss', u, v, [[0.272, 0], [0.272, 0.17]], '#17181a', sides)
  k.box('gloss', [u + 0.1, 1.08, v - 0.13], [u + 0.245, 1.13, v + 0.13], '#120c0c', '')
  for (const [across, down] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const turn of [0.2, 0.5, 0.8]) {
    const t = turn * Math.PI / 2
    const [x, y] = [DAVIES.middle + across * (DAVIES.half + CORNER - Math.sin(t) * (CORNER - 0.55)), BROOK.middle + down * (BROOK.half + CORNER - Math.cos(t) * (CORNER - 0.55))]
    k.lathe('gloss', x, y, k.fine ? [[0.11, 0], [0.11, 0.1], [0.075, 0.16], [0.07, 0.78], [0.1, 0.82], [0.1, 0.88], [0.06, 0.95], [0, 1.0]] : [[0.09, 0], [0.08, 0.9], [0, 1]], '#16171a', k.fine ? 10 : 5)
  }
}

export function street(work: Work) {
  const { k, to, lamps } = work
  roads(k)
  railings(work)
  islands(k)
  const spots = lampSpots().filter(([u, v]) => k.fine || Math.hypot(u + 20, v + 20) < 74)
  corners(k)
  setDown(to, 'lamp posts', lampPost(k.fine), spots.map(([u, v]) => ({ at: [u, 0, v], turn: Math.abs(u - DAVIES.middle) < 7 ? Math.PI / 2 : 0 })))
  for (const [u, v] of spots) lamps.push({ u, v, y: 5.56, round: false })
  spills(work, spots)
}
