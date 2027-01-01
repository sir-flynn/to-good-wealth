import type { Faces, Point, Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { BACK, DEANSGATE, KERB, LOWER, PAINT, PLOT, STREET, UPPER } from './measures'
import { floor, type Light, lights, rod, setDown } from './parts'
import { crowd, type Somebody } from './people'
import { bicycle } from './yard'

// The street in front, the lanes beside the school and the street behind it, all still wet, and who and what is about.

const { iron: IRON } = PAINT
const NEUTRAL = '#ffe9cf'

/** Asphalt, kerbs and flags. */
function ground({ k }: Work) {
  k.group = 'own street'
  const { west, east, kerb, over, fronts } = STREET
  const tar = '#47474a'
  const edge = '#a39c8e'
  floor(k, 'asphalt', [west, kerb, east, over], 0, tar)
  // pavements on both sides, broken by the lanes
  const lanes: Spot[] = [[LOWER.u1, PLOT.west], [PLOT.east, UPPER.u0]]
  const spans: Spot[] = [[west, lanes[0][0]], [lanes[0][1], lanes[1][0]], [lanes[1][1], east]]
  const kerbs = (u0: number, v0: number, u1: number, v1: number) => k.box('ashlar', [u0, -0.3, v0], [u1, KERB + 0.005, v1], edge)
  for (const [a, b] of spans) {
    floor(k, 'flags', [a, PLOT.south, b, kerb - 0.16], KERB, PAINT.flag)
    kerbs(a, kerb - 0.16, b, kerb)
  }
  floor(k, 'flags', [west, over + 0.16, east, fronts + 0.6], KERB, PAINT.flag)
  kerbs(west, over, east, over + 0.16)
  for (const [a, b] of lanes) { // setts, with a narrow pavement on either side
    floor(k, 'setts', [a + 1.9, BACK[1], b - 1.9, kerb], 0.005, '#6f6b65')
    for (const [u0, u1, line] of [[a, a + 1.74, a + 1.74], [b - 1.74, b, b - 1.9]]) {
      floor(k, 'flags', [u0, BACK[1], u1, kerb], KERB, PAINT.flag, true)
      kerbs(line, BACK[1], line + 0.16, kerb)
    }
  }
  floor(k, 'setts', [west, BACK[0], UPPER.u1 - 12, BACK[1]], 0, '#6f6b65')
  floor(k, 'flags', [LOWER.u0 - 14, BACK[1], LOWER.u0, kerb], KERB, PAINT.flag, true)
  floor(k, 'flags', [UPPER.u1, BACK[0], east, kerb], KERB, PAINT.flag, true)
  floor(k, 'flags', [UPPER.u0, BACK[1], UPPER.u1, UPPER.v0], KERB - 0.06, PAINT.flag)
  floor(k, 'asphalt', [DEANSGATE[0], -130, DEANSGATE[1], 175], 0.02, tar, true)
  // lines: two yellow ones along the kerbs, and a broken white one
  const line = (u0: number, u1: number, v: number, colour: string, wide = 0.1) => floor(k, 'painted', [u0, v - wide / 2, u1, v + wide / 2], 0.012, colour)
  for (const v of [kerb + 0.3, kerb + 0.52, over - 0.3, over - 0.52]) for (const [a, b] of v < 25 ? spans : [[west, east]]) line(a, b, v, '#b0924a', 0.085)
  for (let u = west; u < east - 4; u += 6) line(u, u + 2.2, (kerb + over) / 2, '#a9a79f')
  for (let i = 0; i < 2; i++) line(east - 2.4 + i * 0.5, east - 2.1 + i * 0.5, kerb + 2.4, '#a9a79f', 4)
}

/** A bus of two decks in the yellow of the region, its front towards v. No name on it and no number. */
function bus(k: Faces) {
  const [W, L, TOP] = [1.26, 5.3, 4.3]
  const [YELLOW, BLACK] = ['#dba520', '#1a1b1e']
  // its outline from the side, a little raked at the front, and round at its roof
  const sides: [z: number, y: number][] = [[-L, 0.34], [L, 0.34], [L + 0.08, 1.2], [L - 0.05, 2.3], [L - 0.3, TOP - 0.25], [L - 0.6, TOP], [-L + 0.25, TOP], [-L, TOP - 0.25]]
  for (let i = 0; i < sides.length; i++) {
    const [[z0, y0], [z1, y1]] = [sides[i], sides[(i + 1) % sides.length]]
    k.quad('gloss', [-W, y0, z0], [-W, y1, z1], [W, y1, z1], [W, y0, z0], i > 3 && i < 6 ? '#e6e1d4' : YELLOW)
  }
  for (const x of [-1, 1]) {
    for (let i = 1; i + 1 < sides.length; i++) {
      const [a, b, c] = [sides[0], sides[i], sides[i + 1]].map(([z, y]): Point => [x * W, y, z])
      if (x > 0) k.tri('gloss', a, c, b, YELLOW)
      else k.tri('gloss', a, b, c, YELLOW)
    }
    const pane = (z0: number, z1: number, y0: number, y1: number) => {
      const o = x * (W + 0.015)
      const pts: Point[] = [[o, y0, z1], [o, y0, z0], [o, y1, z0], [o, y1, z1]]
      const metres: Spot[] = [[z1, 0.9], [z0, 0.9], [z0, 2], [z1, 2]]
      if (x > 0) k.quad('shop', pts[0], pts[1], pts[2], pts[3], '#b9a98a', metres)
      else k.quad('shop', pts[1], pts[0], pts[3], pts[2], '#b9a98a', [metres[1], metres[0], metres[3], metres[2]])
    }
    for (let i = 0; i < 6; i++) {
      pane(-L + 0.35 + i * 1.62, -L + 1.85 + i * 1.62, 2.75, 3.75)
      if (i < 5) pane(-L + 0.35 + i * 1.62, -L + 1.85 + i * 1.62, 1.2, 2.2)
    }
    k.box('gloss', [x * W - 0.02, 2.36, -L + 0.1], [x * W + 0.02, 2.56, L - 0.15], '#3a3b40', '')
    for (const z of [-3.1, 3.2]) for (let i = 0; i < 12; i++) {
      const [a, b] = [i / 12 * 6.2832, (i + 1) / 12 * 6.2832]
      const at = (t: number, r: number): Point => [x * (W + 0.03), 0.5 + Math.sin(t) * r, z + Math.cos(t) * r]
      for (const [r0, r1, tone] of [[0, 0.24, '#8d9294'], [0.24, 0.52, BLACK]] as const) {
        if (x > 0) k.quad('painted', at(b, r0), at(a, r0), at(a, r1), at(b, r1), tone)
        else k.quad('painted', at(a, r0), at(b, r0), at(b, r1), at(a, r1), tone)
      }
    }
  }
  for (const end of [1, -1]) {
    const face = (x0: number, x1: number, y0: number, y1: number, finish: string, colour: string, lean = 0) => {
      const z = end > 0 ? L + 0.1 : -L - 0.02
      const pts: Point[] = [[x0, y0, z], [x1, y0, z], [x1, y1, z - lean], [x0, y1, z - lean]]
      const metres: Spot[] = [[x0 + 2, 0.9], [x1 + 2, 0.9], [x1 + 2, 2.1], [x0 + 2, 2.1]]
      if (end > 0) k.quad(finish, pts[0], pts[1], pts[2], pts[3], colour, metres)
      else k.quad(finish, pts[1], pts[0], pts[3], pts[2], colour, metres)
    }
    face(-1.12, 1.12, 1.25, 2.3, 'shop', '#7d7462', end > 0 ? 0.13 : 0)
    face(-1.12, 1.12, 2.85, 3.8, 'shop', '#a99a7c', end > 0 ? 0.34 : 0)
    face(-0.7, 0.7, 2.42, 2.7, 'lit', end > 0 ? '#3d2a12' : '#1b1b1e', end > 0 ? 0.14 : 0)
    for (const x of [-0.98, 0.98]) face(x - 0.16, x + 0.16, 0.7, 0.9, 'lit', end > 0 ? '#fff0d8' : '#a81408')
  }
}

/** A street lamp 8 m high, slim and plain. */
function post(k: Faces) {
  k.lathe('iron', 0, 0, [[0.14, 0], [0.13, 1.1], [0.07, 1.2], [0.045, 7.7], [0.05, 7.9]], IRON, 8)
  rod(k, 'iron', [0, 7.75, 0], [0, 8.02, 1.1], 0.035, IRON, 5)
  k.box('iron', [-0.16, 7.97, 0.8], [0.16, 8.07, 1.6], IRON, '')
  k.quad('lit', [-0.12, 7.96, 0.9], [0.12, 7.96, 0.9], [0.12, 7.96, 1.54], [-0.12, 7.96, 1.54], '#fff0d8')
}

function furniture(work: Work, all: Light[]) {
  const { to, whole } = work
  const stands: { at: Point; turn: number }[] = []
  for (const u of [-112, -86, -60, 46, 68, 85]) stands.push({ at: [u, KERB, STREET.kerb - 0.55], turn: 0 })
  for (const u of [-99, -73, -12, 20, 44, 70]) stands.push({ at: [u, KERB, STREET.over + 0.6], turn: Math.PI })
  for (const v of [-34, -4, 50, 80, 110]) stands.push({ at: [DEANSGATE[0] - 0.6, KERB, v], turn: Math.PI / 2 }, { at: [DEANSGATE[1] + 0.6, KERB, v + 14], turn: -Math.PI / 2 })
  for (const u of [-70, -10, 24]) stands.push({ at: [u, KERB, BACK[1] + 0.5], turn: Math.PI })
  setDown(to, 'street lamp', post, stands)
  for (const { at: [u, y, v], turn } of stands) {
    const [a, b] = [u + Math.sin(turn) * 1.2, v + Math.cos(turn) * 1.2]
    all.push({ at: [a, y + 7.9, b], colour: NEUTRAL, glow: 1.5, reach: 8, ground: Math.abs(a) < 130 ? KERB : 0, strength: 0.15 })
  }
  if (!whole) return
  setDown(to, 'bollard', (k) => k.lathe('iron', 0, 0, [[0.13, 0], [0.13, 0.12], [0.08, 0.2], [0.07, 0.8], [0.11, 0.86], [0.1, 0.96], [0, 1.02]], IRON, 8), [[-24.6, 20], [-24.6, 18], [24.6, 20], [24.6, 18], [33, 20], [-26, 32], [-21, 32]].map(([u, v]) => ({ at: [u, KERB, v] as const })))
  setDown(to, 'bicycle', bicycle, [[-29.8, 31.7, 1.2], [-28.9, 31.7, 1.25], [37.5, 18.6, 1.5], [40, 18.6, 1.62], [-44, 18.5, 1.4]].map(([u, v, turn]) => ({ at: [u, KERB, v] as const, turn })))
}

function traffic({ to, cars, whole }: Work, people: Somebody[]) {
  // they drive on the left here
  setDown(to, 'bus', bus, [{ at: [60, 0, 27.7], turn: -Math.PI / 2 }, { at: [104.6, 0, 62], turn: 0 }, ...(whole ? [{ at: [95.4, 0, -22] as const, turn: Math.PI }] : [])])
  const [east, west] = [Math.PI / 2, -Math.PI / 2]
  cars([{ at: [64, 23.2], turn: east, colour: '#39424f' }, { at: [72, 27.8], turn: west, colour: '#8d9096' }, { at: [-92, 23.2], turn: east, colour: '#6b2430' }, { at: [104.6, 20], turn: 0, colour: '#d5d2c8' }, { at: [95.4, -48], turn: Math.PI, colour: '#23405a' }])
  const random = chance(77)
  const walk = (u: number, v: number, turn: number, adult = true) => people.push({ at: [u, v], y: KERB, turn, pose: 'walk', adult, tall: 1.64 + random() * 0.18 })
  const East = Math.PI / 2
  walk(-17.5, 19.4, East, false)
  walk(-18.6, 18.9, East, false)
  walk(12.5, 19.4, -East)
  walk(27, 31.9, -East)
  walk(39, 19.2, East)
  walk(40, 19.7, East)
  walk(-3.4, 32, East)
  walk(52, 18.9, -East)
  // somebody cycling home
  if (whole) setDown(to, 'bicycle', bicycle, [{ at: [-9, 0, 23.6], turn: East }])
  people.push({ at: [-9.28, 23.6], y: 0.36, turn: East, pose: 'sit', tone: 17, tall: 1.68 })
}

export function street(work: Work) {
  const [all, people]: [Light[], Somebody[]] = [[], []]
  ground(work)
  furniture(work, all)
  traffic(work, people)
  lights(work, all, 'own street lamps')
  if (work.whole) crowd(work, people)
}
