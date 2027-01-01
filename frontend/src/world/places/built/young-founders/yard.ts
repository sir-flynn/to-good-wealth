import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { GATE, KERB, PAINT, PLOT, RING, SCHOOL, TALK } from './measures'
import { floor, type Light, lights, rod, setDown } from './parts'
import { crowd, type Somebody } from './people'

// The yard on a Friday after lessons: the trading ring before the doors, five stalls, somebody's lesson, and lamps on strings over all of it.

const { stone: STONE, iron: IRON, timber: TIMBER } = PAINT
const WARM = '#ffb56a'

/** A market stall, 4.6 m by 2.6, its counter towards the way v grows. */
function stall(k: Faces, kind: Goods, cloth: string, whole: boolean) {
  const [W, D, EAVE, TOP] = [2.2, 1.2, 2.72, 3.62]
  for (const x of [-W, W]) for (const z of [-D, D]) k.box('boards', [x - 0.045, 0, z - 0.045], [x + 0.045, EAVE + 0.12, z + 0.045], '#6b4a32')
  for (const z of [-D, D]) k.box('boards', [-W, EAVE, z - 0.04], [W, EAVE + 0.09, z + 0.04], '#6b4a32', '')
  k.box('boards', [-W, TOP - 0.12, -0.04], [W, TOP - 0.04, 0.04], '#6b4a32', '')
  const [n, reach, out] = [whole ? 11 : 7, W + 0.24, D + 0.32]
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-reach + i * reach * 2 / n, -reach + (i + 1) * reach * 2 / n]
    const colour = i % 2 ? '#e2dccd' : cloth
    for (const side of [1, -1]) {
      const at = (x: number, t: number): Point => [x, TOP - (TOP - EAVE) * t - Math.sin(t * Math.PI) * 0.06, side * out * t]
      const steps = whole ? 3 : 1
      for (let j = 0; j < steps; j++) {
        const [a, b] = [(j + 1) / steps, j / steps]
        if (side > 0) k.quad('awning', at(x0, a), at(x1, a), at(x1, b), at(x0, b), colour)
        else k.quad('awning', at(x1, a), at(x0, a), at(x0, b), at(x1, b), colour)
      }
      const z = side * (out + 0.01)
      const edge = Array.from({ length: whole ? 5 : 3 }, (_, j, all = whole ? 4 : 2): Point => [x0 + (x1 - x0) * j / all, EAVE - 0.24 - 0.13 * Math.sin(j / all * Math.PI), z])
      const [p, q]: Point[] = [[x0, EAVE, side * out], [x1, EAVE, side * out]]
      if (side > 0) k.quad('awning', edge[0], edge[edge.length - 1], q, p, colour)
      else k.quad('awning', edge[edge.length - 1], edge[0], p, q, colour)
      for (let j = 1; j + 1 < edge.length; j++) {
        if (side > 0) k.tri('awning', edge[0], edge[j], edge[j + 1], colour)
        else k.tri('awning', edge[0], edge[j + 1], edge[j], colour)
      }
    }
  }
  // the counter, its cloth, and two steps of boxes on it
  k.box('boards', [-W, 0.9, 0.2], [W, 0.97, D + 0.2], TIMBER, '')
  k.box('painted', [-W + 0.02, 0.06, D + 0.1], [W - 0.02, 0.9, D + 0.16], cloth)
  for (const x of [-W + 0.02, W - 0.06]) k.box('painted', [x, 0.06, 0.24], [x + 0.04, 0.9, D + 0.12], cloth)
  k.box('boards', [-W + 0.1, 0.97, 0.24], [W - 0.1, 1.2, 0.72], '#7a5538')
  if (whole) goods(k, kind)
  for (const x of [-1.1, 1.1]) k.box('boards', [x - 0.3, 0, -1], [x + 0.3, 0.42, -0.55], '#7a5538')
}

type Goods = 'bread' | 'honey' | 'prints' | 'plants' | 'candles'
const STALLS: { at: Spot; turn: number; kind: Goods; cloth: string; tone: number }[] = [
  { at: [-15.6, 5.4], turn: 1.15, kind: 'bread', cloth: '#7d2f48', tone: 11 }, { at: [-15.2, 12.2], turn: 1.45, kind: 'honey', cloth: '#c8902f', tone: 23 },
  { at: [14.8, 4.9], turn: -0.95, kind: 'prints', cloth: '#3d6488', tone: 37 }, { at: [18.2, 11], turn: -1.5, kind: 'plants', cloth: '#6d8a63', tone: 52 },
  { at: [-8.3, 14.6], turn: 0.5, kind: 'candles', cloth: '#b05638', tone: 41 },
]

function goods(k: Faces, kind: Goods) {
  const random = chance(kind.length * 7)
  for (const row of [0, 1]) for (let i = 0; i < 9; i++) {
    const [x, y, z] = [-1.85 + i * 0.46 + (random() - 0.5) * 0.06, row ? 0.97 : 1.2, row ? 1.08 : 0.5]
    if (kind === 'bread') {
      if (i % 3 === 2 && !row) for (let j = 0; j < 4; j++) rod(k, 'painted', [x - 0.12 + j * 0.08, y, z], [x - 0.15 + j * 0.1, y + 0.52, z - 0.06], 0.035, '#c08a4c', 5, 0.025)
      else k.lathe('painted', x, z, [[0.13, y], [0.18, y + 0.05], [0.15, y + 0.11], [0.07, y + 0.15], [0, y + 0.155]], ['#b9793a', '#9c5f2c', '#cc9450'][Math.floor(random() * 3)], 8)
    } else if (kind === 'honey') for (const dx of [-0.1, 0.1]) {
      k.lathe('gloss', x + dx, z, [[0.07, y], [0.075, y + 0.02], [0.075, y + 0.15], [0.055, y + 0.17]], ['#c9861c', '#a8620f', '#dba437'][(i + row) % 3], 8)
      k.lathe('painted', x + dx, z, [[0.06, y + 0.17], [0.06, y + 0.2], [0, y + 0.2]], '#e2dccd', 8)
    } else if (kind === 'prints') {
      const [w, h] = [0.17, 0.2 + random() * 0.16]
      k.box('boards', [x - w, y, z - 0.02], [x + w, y + h + 0.12, z + 0.01], '#e6dfcf')
      k.quad('painted', [x - w + 0.04, y + 0.04, z + 0.015], [x + w - 0.04, y + 0.04, z + 0.015], [x + w - 0.04, y + h + 0.08, z + 0.015], [x - w + 0.04, y + h + 0.08, z + 0.015], ['#37607d', '#b4553a', '#c9973f', '#5f7f58', '#7d2f48'][Math.floor(random() * 5)])
      k.tri('painted', [x - w + 0.05, y + 0.05, z + 0.02], [x + w - 0.05, y + 0.05, z + 0.02], [x + (random() - 0.5) * 0.14, y + h * 0.9, z + 0.02], '#e6dfcf')
    } else if (kind === 'plants') k.lathe('painted', x, z, [[0.07, y], [0.1, y + 0.15], [0.11, y + 0.15], [0.11, y + 0.18], [0, y + 0.17]], '#a8603f', 8)
    else {
      const h = 0.14 + random() * 0.2
      k.lathe('painted', x, z, [[0.06, y], [0.06, y + h], [0.01, y + h + 0.01]], ['#e6dfcf', '#8f6f8f', '#c8b27a'][(i + row) % 3], 8)
      if (i % 2) k.lathe('lit', x, z, [[0.008, y + h + 0.01], [0.02, y + h + 0.05], [0, y + h + 0.1]], '#ffcf8a', 5)
    }
  }
}

function stalls({ to, flowers, whole }: Work, all: Light[], people: Somebody[]) {
  const random = chance(5)
  for (const { at: [u, v], turn, kind, cloth, tone } of STALLS) {
    setDown(to, `stall ${kind}`, (k) => stall(k, kind, cloth, whole), [{ at: [u, KERB, v], turn }])
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const spot = (x: number, z: number): Spot => [u + x * c + z * s, v - x * s + z * c]
    for (const x of whole ? [-1.2, 1.2] : [0]) {
      const [a, b] = spot(x, 0.1)
      all.push({ at: [a, 2.62 + KERB, b], colour: WARM, glow: 0.95, glass: 0.09 })
    }
    const [a, b] = spot(0, 1.9)
    all.push({ at: [a, 2.2, b], colour: WARM, glow: 0.01, reach: 4, ground: KERB, strength: 0.34 })
    people.push({ at: spot(-0.4, -0.35), y: KERB, turn, pose: 'serve', tone, tall: 1.66, apron: '#dfd8c8' })
    if (whole) people.push({ at: spot(0.5 + random() * 0.6, 2.15), y: KERB, turn: turn + Math.PI + (random() - 0.5) * 0.5, pose: random() < 0.5 ? 'stand' : 'point', tone: tone + 9, adult: kind === 'prints' || kind === 'honey', tall: 1.66 + random() * 0.1 })
    if (kind === 'plants') flowers(Array.from({ length: 27 }, (_, i) => {
      const [x, z] = [-1.85 + (i % 9) * 0.46, i < 9 ? 1.08 : 0.5]
      return { at: spot(x, z), y: KERB + (i < 9 ? 1.1 : 1.34) + (i % 3) * 0.06, size: 0.34 + random() * 0.16, colour: ['#6f9a4c', '#4f7f3c', '#8fae5c'][i % 3] }
    }), 'flower', true)
  }
}

/** Two round stone steps, a timber floor with a pale middle, and the rostrum with its bell. */
function ring({ k, whole, detail }: Work, people: Somebody[]) {
  const [u, v] = RING
  const y = KERB
  k.group = 'own ring'
  const sides = whole ? 48 : 24
  k.lathe('ashlar', u, v, [[4.5, y - 0.1], [4.5, y + 0.2], [4.44, y + 0.24], [3.95, y + 0.24]], '#b9ad94', sides)
  k.lathe('ashlar', u, v, [[3.95, y + 0.2], [3.95, y + 0.46], [3.88, y + 0.5], [3.5, y + 0.5]], '#c6ba9f', sides)
  k.lathe('boards', u, v, [[3.5, y + 0.5], [3.5, y + 0.53], [0.9, y + 0.53]], '#96683f', sides)
  k.lathe('painted', u, v, [[0.92, y + 0.53], [0.92, y + 0.545], [0, y + 0.545]], '#d8ccb0', whole ? 24 : 12)
  k.lathe('gilt', u, v, [[3.44, y + 0.535], [3.4, y + 0.55], [3.3, y + 0.55], [3.26, y + 0.535]], '#a5834c', sides)
  const top = y + 0.53
  k.box('boards', [u - 0.75, top, v - 3.25], [u + 0.75, top + 1.02, v - 2.65], '#6f4a30')
  k.box('boards', [u - 0.85, top + 1.02, v - 3.35], [u + 0.85, top + 1.1, v - 2.55], '#8a5f3c', '')
  for (const x of [-0.38, 0.38]) k.box('boards', [u + x - 0.28, top + 0.15, v - 2.66], [u + x + 0.28, top + 0.9, v - 2.63], '#8a5f3c', '')
  k.lathe('gilt', u + 0.5, v - 2.95, [[0.14, top + 1.1], [0.13, top + 1.13], [0.1, top + 1.24], [0.05, top + 1.3], [0.02, top + 1.34], [0.03, top + 1.38], [0, top + 1.4]], '#c79a4e', 10)
  people.push({ at: [u, v - 3.7], y: y + 0.24, turn: 0, pose: 'both', tone: 30, tall: 1.72 })
  const many = whole || detail.shadows ? 9 : 5
  for (let i = 0; i < many; i++) {
    const a = 0.62 + i / (many - 1) * (Math.PI * 2 - 1.24) + Math.PI
    const r = 2.75 + (i % 3) * 0.14
    people.push({ at: [u + Math.sin(a) * r, v + Math.cos(a) * r], y: top, turn: a + Math.PI + (i % 2 ? 0.22 : -0.18), pose: (['slip', 'slip', 'folded', 'slip', 'both'] as const)[i % 5], slip: i % 5 !== 2, tone: 3 + i * 8 })
  }
}

/** Friday's talk: seven stools in half a ring, a flip chart with three bars that rise, a girl of fourteen who points at them, and the visitor whose business it is. */
function lesson({ to, detail }: Work, people: Somebody[]) {
  const [u, v] = TALK
  setDown(to, 'flip chart', (k) => {
    for (const [a, b] of [[[-0.5, 0, 0.22], [-0.3, 2.05, 0]], [[0.5, 0, 0.22], [0.3, 2.05, 0]], [[0, 0, -0.5], [0, 2.05, 0]]] as [Point, Point][]) rod(k, 'boards', a, b, 0.028, '#8a5f3c', 5)
    k.box('boards', [-0.56, 0.72, 0.06], [0.56, 0.78, 0.24], '#8a5f3c', '')
    k.box('painted', [-0.52, 0.8, 0.1], [0.52, 2.12, 0.13], '#e6e1d4', '')
    k.box('boards', [-0.54, 2.06, 0.08], [0.54, 2.16, 0.16], '#6f4a30', '')
    for (const [i, tall] of [0.3, 0.52, 0.86].entries()) k.box('painted', [-0.38 + i * 0.28, 0.98, 0.13], [-0.2 + i * 0.28, 0.98 + tall, 0.135], ['#2f5d73', '#c9973f', '#b4553a'][i])
    k.box('painted', [-0.43, 0.94, 0.13], [0.43, 0.96, 0.137], '#2b3040')
    rod(k, 'painted', [-0.36, 1.42, 0.14], [0.34, 1.96, 0.14], 0.012, '#8c2f3f', 3)
  }, [{ at: [u + 0.35, KERB, v - 1.9], turn: -0.22 }])
  const seats = Array.from({ length: detail.shadows ? 7 : 0 }, (_, i, n = 6) => {
    const a = (-0.42 + i / n * 0.84) * Math.PI
    return { at: [u + Math.sin(a) * 2.5, v + Math.cos(a) * 1.9] as Spot, turn: a + Math.PI }
  })
  setDown(to, 'stool', (k) => {
    k.lathe('boards', 0, 0, [[0.2, 0.42], [0.21, 0.44], [0.21, 0.47], [0, 0.475]], '#a5764b', 10)
    for (let i = 0; i < 3; i++) rod(k, 'boards', [Math.sin(i * 2.1) * 0.2, 0, Math.cos(i * 2.1) * 0.2], [Math.sin(i * 2.1) * 0.12, 0.43, Math.cos(i * 2.1) * 0.12], 0.02, '#6f4a30', 4)
  }, seats.map(({ at: [a, b], turn }) => ({ at: [a, KERB, b], turn })))
  seats.forEach(({ at, turn }, i) => people.push({ at, y: KERB, turn, pose: 'sit', tone: [5, 13, 27, 31, 44, 60, 72][i] }))
  people.push({ at: [u - 0.62, v - 1.75], y: KERB, turn: 0.16, pose: 'point', tone: 21, tall: 1.58 }, { at: [u + 2.1, v - 1.35], y: KERB, turn: -1, pose: 'folded', tone: 8, tall: 1.76, adult: true })
}

/** A brick wall with a stone cap and a railing on it, along a line. */
function fence(k: Kit, a: Spot, b: Spot, rails = true) {
  const W = wall(a, b)
  const along = (out: number, y0: number, y1: number, finish: string, colour: string, skip: string) => k.box(finish, [Math.min(a[0], b[0]) - (a[0] === b[0] ? out : 0), y0, Math.min(a[1], b[1]) - (a[1] === b[1] ? out : 0)], [Math.max(a[0], b[0]) + (a[0] === b[0] ? out : 0), y1, Math.max(a[1], b[1]) + (a[1] === b[1] ? out : 0)], colour, skip)
  along(0.17, -0.3, KERB + 0.84, 'bond', PAINT.brick, 'tb')
  along(0.23, KERB + 0.84, KERB + 0.98, 'ashlar', STONE, '')
  if (!rails) return
  k.quad('railing', W.at(W.length, KERB + 0.96, 0), W.at(0, KERB + 0.96, 0), W.at(0, KERB + 2, 0), W.at(W.length, KERB + 2, 0), IRON, [[W.length, 0], [0, 0], [0, 1], [W.length, 1]])
  const n = Math.round(W.length / 3.2)
  for (let i = 1; i < n; i++) {
    const [u, v] = W.spot(i * W.length / n)
    k.box('iron', [u - 0.035, KERB + 0.98, v - 0.035], [u + 0.035, KERB + 2.08, v + 0.035], IRON)
    if (k.fine) k.lathe('iron', u, v, [[0.03, KERB + 2.08], [0.07, KERB + 2.15], [0, KERB + 2.28]], IRON, 5)
  }
}

function pier(k: Kit, [u, v]: Spot, top: number, half = 0.34) {
  k.box('bond', [u - half, -0.3, v - half], [u + half, top, v + half], PAINT.brick)
  k.box('ashlar', [u - half - 0.06, -0.3, v - half - 0.06], [u + half + 0.06, KERB + 0.3, v + half + 0.06], PAINT.foot)
  k.box('ashlar', [u - half - 0.09, top, v - half - 0.09], [u + half + 0.09, top + 0.18, v + half + 0.09], STONE, '')
  const [a, b] = [half, top + 0.18]
  for (const [p, q] of [[[-a, a], [a, a]], [[a, a], [a, -a]], [[a, -a], [-a, -a]], [[-a, -a], [-a, a]]]) k.tri('ashlar', [u + p[0], b, v + p[1]], [u + q[0], b, v + q[1]], [u, b + 0.22, v], STONE)
}

/** A lantern of four panes on a short stem. */
export function lantern(k: Faces, [u, y, v]: Point, size = 1) {
  const at = (half: number, up: number): Point[] => [[u - half * size, y + up * size, v + half * size], [u + half * size, y + up * size, v + half * size], [u + half * size, y + up * size, v - half * size], [u - half * size, y + up * size, v - half * size]]
  const [low, high, eave, tip] = [at(0.11, 0.2), at(0.17, 0.6), at(0.22, 0.6), at(0.03, 0.84)]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    k.quad('lit', low[i], low[j], high[j], high[i], '#ffc98a')
    k.quad('iron', eave[i], eave[j], tip[j], tip[i], IRON)
    rod(k, 'iron', low[i], high[i], 0.012 * size, IRON, 3)
  }
  rod(k, 'iron', [u, y, v], [u, y + 0.2 * size, v], 0.03 * size, IRON, 5)
}

function edges({ k }: Work, all: Light[]) {
  k.group = 'own yard walls'
  const { west, east, north, south } = PLOT
  const g = GATE + 0.34
  fence(k, [west, south], [-g, south])
  fence(k, [g, south], [east, south])
  for (const u of [west, east]) fence(k, [u, north], [u, south])
  fence(k, [west, north], [east, north], false)
  for (const u of [west, east]) for (const v of [north, south]) pier(k, [u, v], KERB + 2)
  for (const side of [-1, 1]) {
    pier(k, [side * g, south], KERB + 2.5, 0.38)
    lantern(k, [side * g, KERB + 2.85, south], 1.25)
    all.push({ at: [side * g, KERB + 3.4, south], colour: WARM, glow: 1.5, reach: 5, ground: KERB, strength: 0.3 })
    // an iron leaf of the gate, folded back into the yard
    const [a, b]: Spot[] = [[side * (GATE + 0.1), south - 0.45], [side * (GATE + 1.78), south - 0.32]]
    k.quad('railing', [b[0], KERB + 0.08, b[1]], [a[0], KERB + 0.08, a[1]], [a[0], KERB + 2.25, a[1]], [b[0], KERB + 1.9, b[1]], IRON, [[1.7, 0], [0, 0], [0, 1], [1.7, 1]])
    for (const [p, q] of [a, b]) rod(k, 'iron', [p, KERB, q], [p, KERB + 2.2, q], 0.04, IRON, 5)
  }
  for (const side of [-1, 1]) { // and lanterns on brackets beside the doors
    const [u, v] = [side * 6.35, SCHOOL.hall]
    rod(k, 'iron', [u, 4.3, v], [u, 4.3, v + 0.62], 0.03, IRON)
    rod(k, 'iron', [u, 3.8, v], [u, 4.28, v + 0.5], 0.02, IRON)
    lantern(k, [u, 3.3, v + 0.62], 1.2)
    all.push({ at: [u, 3.8, v + 0.66], colour: WARM, glow: 1.3, reach: 3.4, ground: KERB, strength: 0.26 })
  }
}

/** Round lamps on strings between posts 5 m high. */
function strings({ k, whole }: Work, all: Light[]) {
  k.group = 'own lamp strings'
  const [A, B, C, D, E, F]: Spot[] = [[-20.6, 3], [-20.6, 16.2], [-6.3, 16.2], [6.3, 16.2], [20.6, 16.2], [20.6, 3]]
  for (const [u, v] of [A, B, C, D, E, F]) {
    k.lathe('iron', u, v, [[0.13, KERB], [0.11, KERB + 0.3], [0.055, KERB + 0.4], [0.045, 5.3], [0.09, 5.34], [0, 5.44]], IRON, 7)
  }
  const [L, R]: Spot[] = [[-7.35, 3.75], [7.35, 3.75]]
  const spans: [Spot, Spot][] = [[A, B], [B, C], [C, D], [D, E], [E, F], [C, L], [D, R], [B, L], [E, R], [L, D], [R, C]]
  for (const [a, b] of whole ? spans : spans.slice(0, 9)) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.round(long / (whole ? 1.15 : 1.9))
    const at = (i: number): Point => {
      const t = i / n
      return [a[0] + (b[0] - a[0]) * t, 5.25 - long * 0.052 * (1 - (2 * t - 1) ** 2), a[1] + (b[1] - a[1]) * t]
    }
    for (let i = 0; i < n; i++) {
      rod(k, 'iron', at(i), at(i + 1), 0.014, '#1b1c20', 3)
      const [x, y, z] = at(i + 0.5)
      all.push({ at: [x, y - 0.14, z], colour: WARM, glow: whole ? 0.62 : 0.8, glass: 0.085, ...(i % 4 === 1 && { reach: 4.2, ground: KERB, strength: 0.17 }) })
    }
  }
}

/** Setts from wall to wall, with flags along the walls and a pale path from the gate to the steps. */
function paved({ k }: Work) {
  k.group = 'own yard floor'
  const { west, east, north, south } = PLOT
  const [front, E] = [SCHOOL.hall, 1.5]
  floor(k, 'flags', [west, south - E, -1.6, south], KERB, PAINT.flag)
  floor(k, 'flags', [1.6, south - E, east, south], KERB, PAINT.flag)
  floor(k, 'flags', [-1.6, front, 1.6, south], KERB, PAINT.path, true)
  for (const side of [-1, 1]) {
    const [a, b] = [side * 1.6, side * (east - E)]
    floor(k, 'setts', [Math.min(a, b), front + 1.6, Math.max(a, b), south - E], KERB, PAINT.sett)
    floor(k, 'flags', [Math.min(a, b), -1, Math.max(a, b), front + 1.6], KERB, PAINT.flag)
    floor(k, 'flags', [Math.min(b, side * east), north, Math.max(b, side * east), south - E], KERB, PAINT.flag, true)
  }
  floor(k, 'setts', [west + E, north, east - E, SCHOOL.back], KERB, PAINT.sett)
  // a court for ball games is marked out behind the school
  const [a, b, c, d, y] = [-11, north + 2, 11, SCHOOL.back - 2, KERB + 0.012]
  for (const line of [[a, b, c, b + 0.08], [a, d - 0.08, c, d], [a, b, a + 0.08, d], [c - 0.08, b, c, d], [-0.04, b, 0.04, d]] as const) floor(k, 'painted', line, y, '#c9c3b2')
}

/** What is left about: benches, crates, a board on two legs, bicycles against the wall. */
function bits({ to, whole, plant }: Work) {
  plant('broad', [{ at: [20.3, 14.9], high: 6, wide: 2.1 }, { at: [-17, -18], high: 8, wide: 2.8 }, { at: [15, -19], high: 9, wide: 3 }, { at: [2, -19.5], high: 7, wide: 2.4 }], 3)
  if (!whole) return
  setDown(to, 'bench', (k) => {
    for (let i = 0; i < 4; i++) k.box('boards', [-0.95, 0.42, -0.2 + i * 0.11], [0.95, 0.46, -0.11 + i * 0.11], '#8a5f3c', '')
    for (let i = 0; i < 3; i++) k.box('boards', [-0.95, 0.56 + i * 0.13, -0.27 - i * 0.03], [0.95, 0.66 + i * 0.13, -0.24 - i * 0.03], '#8a5f3c', '')
    for (const x of [-0.8, 0.8]) {
      rod(k, 'iron', [x, 0, 0.18], [x, 0.44, 0.16], 0.025, IRON)
      rod(k, 'iron', [x, 0, -0.2], [x, 0.92, -0.32], 0.025, IRON)
    }
  }, [[-16.7, 3.1], [16.7, 3.1]].map(([u, v]) => ({ at: [u, KERB, v] as const })))
  setDown(to, 'bicycle', bicycle, [0, 1, 2, 3, 4].map((i) => ({ at: [4.2 + i * 0.72, KERB, 18.1] as const, turn: 0.35 })))
}

export function bicycle(k: Faces) {
  const dark = '#1d1f23'
  for (const z of [-0.52, 0.52]) for (let i = 0; i < 12; i++) {
    const [a, b] = [i / 12 * Math.PI * 2, (i + 1) / 12 * Math.PI * 2]
    rod(k, 'iron', [0, 0.34 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32], [0, 0.34 + Math.sin(b) * 0.32, z + Math.cos(b) * 0.32], 0.018, dark, 3)
    if (i % 3 === 0) rod(k, 'iron', [0, 0.34, z], [0, 0.34 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32], 0.005, '#8d9294', 3)
  }
  const bars: [Point, Point][] = [[[0, 0.34, -0.52], [0, 0.3, -0.08]], [[0, 0.3, -0.08], [0, 0.82, -0.2]], [[0, 0.34, -0.52], [0, 0.74, -0.18]], [[0, 0.74, -0.18], [0, 0.78, 0.34]], [[0, 0.3, -0.08], [0, 0.7, 0.36]], [[0, 0.34, 0.52], [0, 0.94, 0.3]], [[-0.24, 0.96, 0.26], [0.24, 0.96, 0.26]]]
  for (const [a, b] of bars) rod(k, 'gloss', a, b, 0.018, '#2f5d73', 4)
  k.box('painted', [-0.07, 0.82, -0.34], [0.07, 0.88, -0.1], dark, '')
}

export function yard(work: Work) {
  const all: Light[] = []
  const people: Somebody[] = []
  paved(work)
  edges(work, all)
  ring(work, people)
  stalls(work, all, people)
  lesson(work, people)
  strings(work, all)
  bits(work)
  lights(work, all, 'own yard lamps')
  crowd(work, people)
}
