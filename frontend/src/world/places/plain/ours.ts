import type { Point, Spot } from '../kit/building/Faces'
import { type Kit, offset } from '../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../kit/building/Walls'
import type { Lamp } from '../kit/lamps'
import type { Ground } from '../kit/land/survey'
import type { Random } from '../kit/random'
import type { OursKind } from './told'

const [HONEY, PALE, TIMBER, DARK, SLATE, THATCH, BRICK] = ['#cbb08a', '#e2d3b6', '#94694a', '#4d3a2c', '#5d5a59', '#8d7350', '#a5644c']
const rect = (u0: number, v0: number, u1: number, v1: number): Spot[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
const lamp = (u: number, y: number, v: number, round = true): Lamp => ({ u, y, v, round })

/** Four walls with windows in rows, `front` of them to the south. */
function block(k: Kit, [u0, v0, u1, v1]: readonly number[], y0: number, y1: number, colour: string, { finish = 'stone', bay = 3, storeys = 1, wide = 0.45, type = GLAZING.sashes as number, blind = false, foot = 2 } = {}) {
  const outline = rect(u0, v0, u1, v1)
  outline.forEach((a, i) => {
    const W = wall(a, outline[(i + 1) % 4])
    const bays = blind ? 0 : Math.max(1, Math.floor(W.length / bay))
    const up = (y1 - y0) / storeys
    const openings = Array.from({ length: bays * storeys }, (_, n): Opening => {
      const f = Math.floor(n / bays)
      return { s: (n % bays + 0.5) * W.length / bays, w: W.length / bays * wide, y0: y0 + f * up + up * (type === GLAZING.modern ? 0.08 : 0.3), y1: y0 + f * up + up * 0.84, nx: 2, ny: type === GLAZING.modern ? 1 : 2, type, floor: f, sill: type !== GLAZING.modern }
    })
    k.front(finish, W, y0 - foot, y1, openings, colour)
  })
  return outline
}

/** A roof with its ridge along u. */
function gable(k: Kit, [u0, v0, u1, v1]: readonly number[], y: number, top: number, colour: string, wallColour: string, { finish = 'slate', wallFinish = 'stone', over = 0.6 } = {}) {
  const m = (v0 + v1) / 2
  const low = y - over * (top - y) / ((v1 - v0) / 2)
  k.quad(finish, [u0 - over, low, v1 + over], [u1 + over, low, v1 + over], [u1 + over, top, m], [u0 - over, top, m], colour)
  k.quad(finish, [u1 + over, low, v0 - over], [u0 - over, low, v0 - over], [u0 - over, top, m], [u1 + over, top, m], colour)
  k.tri(wallFinish, [u1, y, v1], [u1, y, v0], [u1, top - 0.15, m], wallColour)
  k.tri(wallFinish, [u0, y, v0], [u0, y, v1], [u0, top - 0.15, m], wallColour)
}

/** The same with its ridge along v, for a wing that comes forward. */
function crossGable(k: Kit, [u0, v0, u1, v1]: readonly number[], y: number, top: number, colour: string, wallColour: string, finish = 'slate', wallFinish = 'stone') {
  const [m, over] = [(u0 + u1) / 2, 0.5]
  k.quad(finish, [u1 + over, y, v1 + over], [u1 + over, y, v0], [m, top, v0], [m, top, v1 + over], colour)
  k.quad(finish, [u0 - over, y, v0], [u0 - over, y, v1 + over], [m, top, v1 + over], [m, top, v0], colour)
  k.tri(wallFinish, [u0, y, v1], [u1, y, v1], [m, top - 0.15, v1], wallColour)
}

const chimney = (k: Kit, u: number, v: number, y0: number, y1: number) => k.box('stone', [u - 0.6, y0, v - 0.6], [u + 0.6, y1, v + 0.6], '#a5866a')

/** A long low house of stone and glass under wide roofs, by a lit pool. Its plan follows a number of its own, and no real house. */
function villa(k: Kit, random: Random): Lamp[] {
  const side = random() < 0.5 ? -1 : 1
  const put = (u0: number, v0: number, u1: number, v1: number) => (side > 0 ? [u0, v0, u1, v1] : [-u1, v0, -u0, v1])
  const slab = (at: readonly number[], y: number, over: number) => {
    const [u0, v0, u1, v1] = at
    k.box('white', [u0 - over, y, v0 - over], [u1 + over, y + 0.45, v1 + over], '#d8c9ac', '')
    k.box('lead', [u0 - over + 0.3, y + 0.45, v0 - over + 0.3], [u1 + over - 0.3, y + 0.5, v1 + over - 0.3], '#8a7f72')
  }
  const long = 11 + Math.round(random() * 3)
  const [low, wing, upper] = [put(-long, -5, long, 3), put(long - 7, -5, long, 13), put(-7, -4.4, 6, 2.2)]
  block(k, low, 0.3, 3.7, HONEY, { bay: 3.4, wide: 0.78, type: GLAZING.modern })
  block(k, wing, 0.3, 3.7, PALE, { bay: 3.4, wide: 0.66, type: GLAZING.modern })
  slab(low, 3.7, 1.5)
  slab(wing, 3.72, 1.3)
  block(k, upper, 4.2, 7.3, PALE, { bay: 3.2, wide: 0.7, type: GLAZING.modern, foot: 0.1 })
  slab(upper, 7.3, 1.2)
  chimney(k, side * -5, -3.4, 4, 9.2)
  // a terrace with a pool let into it
  const [t0, , t1] = put(-long - 2, 3, long - 8, 17)
  const pool = put(-long + 3, 8, long - 11, 13)
  k.box('stone', [t0, -2.2, 3], [t1, 0.12, 17], '#c7b595', '')
  k.box('white', [pool[0] - 0.35, 0.12, pool[1] - 0.35], [pool[2] + 0.35, 0.26, pool[3] + 0.35], '#e6dcc6', '')
  k.box('pool', [pool[0], 0.2, pool[1]], [pool[2], 0.3, pool[3]], '#6fd0d6')
  for (const [u, v] of rect(t0 + 0.8, 4, t1 - 0.8, 16.2)) k.lathe('iron', u, v, [[0.12, 0.1], [0.05, 0.3], [0.05, 1.4], [0.12, 1.5]], '#2e2a26', 6)
  for (let i = 0; i < 4; i++) k.box('white', [t0 + 3 + i * 2.6, 0.12, 14.4], [t0 + 3.8 + i * 2.6, 0.5, 16.2], '#efe6d6')
  return [...rect(t0 + 0.8, 4, t1 - 0.8, 16.2).map(([u, v]) => lamp(u, 1.7, v)), lamp(side * (long - 9), 2.6, 3.4), lamp(side * (long - 3.5), 2.4, 13.7)]
}

/** A country house with two wings, columns at its door and tall chimneys. It is no real one. */
function manor(k: Kit, walls: string, finish = 'stone'): Lamp[] {
  const house = [-13, -6, 13, 6]
  block(k, house, 0, 7.4, walls, { finish, bay: 3.2, storeys: 2, wide: 0.42 })
  k.cornice(rect(-13, -6, 13, 6), 7.4)
  gable(k, house, 7.6, 12.4, SLATE, walls, { wallFinish: finish })
  for (const u of [-13, 7]) {
    block(k, [u, 5, u + 6, 9.5], 0, 7.4, walls, { finish, bay: 3, storeys: 2 })
    crossGable(k, [u, 0, u + 6, 9.5], 7.5, 11.6, SLATE, walls, 'slate', finish)
  }
  for (const u of [-11, 0, 11]) chimney(k, u, 0, 9, 14.6)
  k.block('stone', wall([2, 6], [-2, 6]), 0, 4, 3.3, 3.7, 0, 2.2, '#cbb892')
  for (const u of [-1.7, 1.7]) k.lathe('stone', u, 7.9, [[0.3, -1], [0.22, 0.3], [0.2, 3.3]], '#cbb892', 8)
  return [lamp(-2.6, 2.6, 6.5), lamp(2.6, 2.6, 6.5)]
}

function estate(k: Kit, ground: Ground): Lamp[] {
  const lamps = manor(k, HONEY)
  // stables on either side of a yard, and paddocks with white rails
  for (const side of [-1, 1]) {
    const at = side < 0 ? [-40, -4, -20, 3] : [20, -4, 40, 3]
    block(k, at, 0, 3.4, HONEY, { bay: 3.3, wide: 0.4, type: GLAZING.timber })
    gable(k, at, 3.4, 6.6, SLATE, HONEY)
  }
  const rail = (from: Spot, to: Spot) => {
    const W = wall(from, to)
    const count = Math.ceil(W.length / 3)
    for (let i = 0; i < count; i++) {
      const [s0, s1] = [i * W.length / count, (i + 1) * W.length / count]
      const [a, b] = [ground(...W.spot(s0)), ground(...W.spot(s1))]
      const [p, q] = [W.spot(s0), W.spot(s1)]
      k.box('white', [p[0] - 0.07, a - 0.3, p[1] - 0.07], [p[0] + 0.07, a + 1.3, p[1] + 0.07], '#eee6d6')
      for (const h of [0.55, 1.1]) for (const back of [false, true]) {
        const [m, n, y0, y1] = back ? [q, p, b, a] : [p, q, a, b]
        k.quad('white', [m[0], y0 + h, m[1]], [n[0], y1 + h, n[1]], [n[0], y1 + h + 0.14, n[1]], [m[0], y0 + h + 0.14, m[1]], '#eee6d6')
      }
    }
  }
  for (const [u, v] of [[-44, 14], [6, 14]]) {
    const pts = rect(u, v, u + 38, v + 30)
    pts.forEach((a, i) => rail(a, pts[(i + 1) % 4]))
  }
  return [...lamps, lamp(-22, 2.6, 3.4), lamp(-32, 2.6, 3.4), lamp(22, 2.6, 3.4), lamp(32, 2.6, 3.4)]
}

function cabin(k: Kit): Lamp[] {
  const at = [-6, -4, 6, 3]
  block(k, at, 0.4, 3.3, TIMBER, { finish: 'rubble', bay: 3, wide: 0.42, type: GLAZING.timber })
  gable(k, at, 3.3, 7.2, '#6a5344', TIMBER, { wallFinish: 'rubble', over: 0.9 })
  const wing = [-5, 3, 0.5, 5.4]
  block(k, wing, 0.4, 3.3, TIMBER, { finish: 'rubble', bay: 2.7, wide: 0.6, type: GLAZING.timber })
  crossGable(k, [-5, -0.4, 0.5, 5.4], 3.3, 6.6, '#6a5344', TIMBER, 'slate', 'rubble')
  // a porch, its posts, and a stack of logs
  k.box('white', [0.5, -1, 3], [6.4, 0.4, 6.2], '#8d6a4c')
  k.quad('slate', [0.5, 2.9, 6.5], [6.8, 2.9, 6.5], [6.8, 3.7, 3], [0.5, 3.7, 3], '#6a5344')
  for (const u of [0.8, 3.4, 6]) k.box('white', [u - 0.1, 0.4, 5.8], [u + 0.1, 3, 6], DARK)
  chimney(k, 4.6, -1.2, 3, 8.4)
  k.box('rubble', [-8, -0.2, -2], [-6.6, 1.2, 1.4], '#a07b58')
  return [lamp(1.8, 2.4, 5.6), lamp(5, 2.4, 5.6)]
}

function barn(k: Kit): Lamp[] {
  const at = [-14, -8, 4, 2]
  block(k, at, 0, 4.4, '#a5563f', { finish: 'rubble', bay: 3.6, wide: 0.5, type: GLAZING.timber })
  gable(k, at, 4.4, 9.4, SLATE, '#a5563f', { wallFinish: 'rubble' })
  // a glasshouse, lit from within, and beds in rows
  const house = [7, -7, 13, 4]
  block(k, house, 0, 2.6, '#e8e2d2', { finish: 'white', bay: 1.6, wide: 0.86, type: GLAZING.modern, foot: 1 })
  crossGable(k, house, 2.6, 4.6, '#cfe0d8', '#e8e2d2', 'glassroof', 'glassroof')
  for (let row = 0; row < 6; row++) k.box('hedge', [-12 + row * 4.2, -0.4, 6], [-10.2 + row * 4.2, 0.35 + (row % 3) * 0.25, 18], ['#5d7a3b', '#6f8c43', '#4f6b35'][row % 3])
  return [lamp(-9, 3, 2.4), lamp(-1, 3, 2.4), lamp(10, 2, -2), lamp(10, 2, 2)]
}

/** A tall timber house on a stone foot, its gable to the valley and a balcony at each floor. */
function chalet(k: Kit): Lamp[] {
  const [at, LARCH, ROOF] = [[-10, -9, 10, 6], '#8a5f3e', '#6d655f']
  block(k, at, 0, 3.4, '#b5a58c', { finish: 'rubble', bay: 3.3, wide: 0.5, type: GLAZING.timber, foot: 5 })
  block(k, at, 3.4, 9.6, LARCH, { finish: 'white', bay: 3.3, storeys: 2, wide: 0.5, type: GLAZING.timber, foot: 0 })
  crossGable(k, [-12, -9, 12, 7.4], 8.9, 15.4, ROOF, LARCH, 'slate', 'white')
  k.tri('white', [12, 8.9, -9], [-12, 8.9, -9], [0, 15.3, -9], LARCH)
  for (const y of [3.4, 6.5]) {
    k.box('white', [-10.4, y - 0.2, 6], [10.4, y, 7.9], '#6f4c33', '')
    k.box('white', [-10.4, y + 0.95, 7.75], [10.4, y + 1.08, 7.9], DARK)
    for (let u = -10.3; u <= 10.3; u += 1.03) k.box('white', [u - 0.07, y, 7.78], [u + 0.07, y + 0.95, 7.87], DARK)
  }
  for (const u of [-10.2, 10.2]) k.box('white', [u - 0.16, 0, 7.5], [u + 0.16, 9.2, 7.82], DARK)
  chimney(k, 6, -4, 10, 16.6)
  k.box('rubble', [-15.5, -0.6, -4], [-11, 1.7, 2], '#a07b58')
  return [lamp(-3.2, 2.5, 6.4), lamp(3.2, 2.5, 6.4), lamp(-9.4, 5.6, 6.5), lamp(9.4, 5.6, 6.5)]
}

/** Long glazed laboratories either side of a lit hall, with a green court before them. */
function institute(k: Kit): Lamp[] {
  const slab = ([u0, v0, u1, v1]: readonly number[], y: number) => k.box('white', [u0 - 1, y, v0 - 1], [u1 + 1, y + 0.5, v1 + 1], '#d8c9ac', '')
  for (const side of [-1, 1]) {
    const long = side < 0 ? [-38, -16, -7, -2] : [7, -16, 38, -2]
    const wing = side < 0 ? [-38, -2, -25, 20] : [25, -2, 38, 20]
    block(k, long, 0, 15.6, HONEY, { bay: 3.1, storeys: 4, wide: 0.78, type: GLAZING.modern })
    block(k, wing, 0, 11.7, PALE, { bay: 3.1, storeys: 3, wide: 0.7, type: GLAZING.modern })
    slab(long, 15.6)
    slab(wing, 11.7)
    k.box('lead', [Math.min(side * 12, side * 32), 16.1, -13], [Math.max(side * 12, side * 32), 18.4, -6], '#8a7f72', '')
    k.box('hedge', [Math.min(side * 4, side * 22), -0.4, 2], [Math.max(side * 4, side * 22), 0.5, 18], '#6f8c43')
  }
  const hall = [-7, -13, 7, 1]
  block(k, hall, 0, 17.4, PALE, { bay: 2.4, storeys: 4, wide: 0.9, type: GLAZING.modern })
  slab(hall, 17.4)
  k.box('white', [-5, 3.6, 1], [5, 3.95, 5.4], '#e6dcc6', '')
  for (const u of [-4.5, 4.5]) k.lathe('iron', u, 5, [[0.1, 0], [0.1, 3.6]], '#2e2a26', 8)
  return [lamp(-4, 3, 2.4), lamp(4, 3, 2.4), ...[-22, -13, 13, 22].map((u) => lamp(u, 2.8, -1.5)), lamp(-3, 1, 17), lamp(3, 1, 17)]
}

/** A new park: gates, lawns with flowers along their walks, and a bandstand in the middle. */
function park(k: Kit): Lamp[] {
  const lamps: Lamp[] = []
  const path = (u0: number, v0: number, u1: number, v1: number) => k.box('stone', [u0, -1, v0], [u1, 0.06, v1], '#c7b595', '')
  path(-2.6, 6, 2.6, 34)
  path(-36, -2, -6, 2)
  path(6, -2, 36, 2)
  path(-2.6, -34, 2.6, -6)
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    // flowers along the walks, and a low hedge round each lawn
    for (let i = 0; i < 9; i++) k.box('hedge', [a * (9 + i * 2.9) - 1.2, -0.3, b * 3.6 - 0.7], [a * (9 + i * 2.9) + 1.2, 0.45, b * 3.6 + 0.7], ['#b5506a', '#d9a13f', '#8f6aa8'][i % 3])
    for (let i = 0; i < 7; i++) k.box('hedge', [a * 4.2 - 0.7, -0.3, b * (11 + i * 2.9) - 1.2], [a * 4.2 + 0.7, 0.45, b * (11 + i * 2.9) + 1.2], ['#d9a13f', '#b5506a', '#8f6aa8'][i % 3])
    k.box('hedge', [Math.min(a * 5, a * 36), -0.5, b * 34 - 0.5], [Math.max(a * 5, a * 36), 1, b * 34 + 0.5], '#4f6b35')
    k.box('hedge', [a * 36 - 0.5, -0.5, Math.min(b * 4, b * 34)], [a * 36 + 0.5, 1, Math.max(b * 4, b * 34)], '#4f6b35')
    k.box('white', [a * 16 - 1, 0.35, b * 5.6 - 0.3], [a * 16 + 1, 0.5, b * 5.6 + 0.3], TIMBER)
  }
  // the bandstand
  k.lathe('stone', 0, 0, [[6.4, -1], [6.4, 0.25], [5.4, 0.3], [5.4, 0.9], [0, 0.9]], '#cbb892', 16)
  for (let i = 0; i < 8; i++) {
    const [u, v] = [Math.cos((i + 0.5) / 8 * Math.PI * 2) * 4.6, Math.sin((i + 0.5) / 8 * Math.PI * 2) * 4.6]
    k.lathe('iron', u, v, [[0.16, 0.9], [0.08, 1.2], [0.08, 4], [0.2, 4.2]], '#2f4a3c', 8)
  }
  k.lathe('lead', 0, 0, [[4.4, 4.1], [5.5, 4.1], [5.6, 4.3], [3.4, 5.3], [1.1, 6.1], [0.3, 6.9], [0.3, 7.6], [0, 8]], '#4f7a68', 16)
  lamps.push(lamp(0, 3.7, 0), lamp(-3, 3.5, 3.4), lamp(3, 3.5, 3.4))
  // the gates, and lamps along the way from them
  for (const side of [-1, 1]) {
    k.box('stone', [side * 4 - 0.7, -0.5, 33.3], [side * 4 + 0.7, 3.6, 34.7], HONEY)
    k.box('stone', [side * 4 - 0.9, 3.6, 33.1], [side * 4 + 0.9, 3.9, 34.9], '#cbb892')
    lamps.push(lamp(side * 4, 4.4, 34))
    for (const v of [12, 22]) {
      k.lathe('iron', side * 3, v, [[0.14, 0], [0.06, 0.5], [0.05, 3], [0.14, 3.1]], '#2a2a2a', 6)
      lamps.push(lamp(side * 3, 3.3, v))
    }
  }
  return lamps
}

/** A boat's hull from its stern at -long/2 to its bow, its deck at `deck`. Returns how wide it is at a share of its length. */
function hull(k: Kit, long: number, beam: number, deck: number, colour: string, { v = 0, sheer = 0.25, waist = '#7a5236' } = {}) {
  const STEPS = 14
  const width = (share: number) => beam / 2 * (share < 0.55 ? 0.86 + 0.14 * Math.sin(share / 0.55 * Math.PI / 2) : Math.cos((share - 0.55) / 0.45 * Math.PI / 2) ** 0.8)
  const u = (share: number) => (share - 0.5) * long
  const top = (share: number) => deck * (1 + sheer * share ** 2)
  for (let i = 0; i < STEPS; i++) {
    const [s, t] = [i / STEPS, (i + 1) / STEPS]
    for (const side of [1, -1]) {
      const at = (share: number, y: number, k_: number): Point => [u(share) + (y < 0 ? 0 : 0.1 * y * share), y, v + side * width(share) * k_]
      const face = (y0: (share: number) => number, y1: (share: number) => number, k0: number, k1: number, tint: string) => {
        const [a, b, c, d] = [at(s, y0(s), k0), at(t, y0(t), k0), at(t, y1(t), k1), at(s, y1(s), k1)]
        if (side > 0) k.quad('paint', a, b, c, d, tint)
        else k.quad('paint', b, a, d, c, tint)
      }
      face(() => -1, (share) => top(share) * 0.82, 0.72, 0.97, colour)
      face((share) => top(share) * 0.82, top, 0.97, 1, waist)
    }
    k.quad('white', [u(s), top(s) - 0.05, v + width(s)], [u(t), top(t) - 0.05, v + width(t)], [u(t), top(t) - 0.05, v - width(t)], [u(s), top(s) - 0.05, v - width(s)], '#c39a6c')
  }
  k.quad('paint', [u(0), -1, v - width(0) * 0.72], [u(0), -1, v + width(0) * 0.72], [u(0), deck, v + width(0)], [u(0), deck, v - width(0)], colour)
  return { width, top }
}

function deckhouse(k: Kit, u0: number, u1: number, half: number, y: number, tall: number, colour = '#f0e9da', v = 0) {
  block(k, [u0, v - half, u1, v + half], y, y + tall, colour, { finish: 'white', bay: 2.2, wide: 0.86, type: GLAZING.modern, foot: 0.4 })
  k.box('white', [u0 - 0.9, y + tall, v - half - 0.6], [u1 + 0.5, y + tall + 0.25, v + half + 0.6], colour, '')
}

function yacht(k: Kit): Lamp[] {
  const [long, beam] = [84, 14]
  const { width, top } = hull(k, long, beam, 4.6, '#22303f', { waist: '#e8ddc8' })
  deckhouse(k, -30, 18, 5.4, 4.6, 3)
  deckhouse(k, -24, 13, 4.9, 7.8, 2.8)
  deckhouse(k, -16, 8, 4.1, 10.8, 2.6)
  k.lathe('white', -4, 0, [[1.1, 13.5], [0.8, 16], [0.25, 19], [0, 20]], '#f0e9da', 10)
  k.box('pool', [-39, 4.62, -2.4], [-33, 4.75, 2.4], '#6fd0d6')
  const lamps = [0.06, 0.2, 0.34, 0.48, 0.62, 0.76, 0.9].flatMap((share) => [-1, 1].map((side) => lamp((share - 0.5) * long, top(share) + 0.5, side * width(share) * 0.96)))
  return [...lamps, lamp(-4, 20.2, 0)]
}

function motorboat(k: Kit): Lamp[] {
  const { width, top } = hull(k, 26, 6.4, 2, '#f2ebdc', { waist: '#8a5a38' })
  deckhouse(k, -6, 5, 2.2, 2, 2.2)
  deckhouse(k, -4, 2, 1.8, 4.4, 1.6)
  k.lathe('white', -3, 0, [[0.2, 6.2], [0.06, 9.4]], '#f0e9da', 6)
  return [...[0.1, 0.5, 0.86].flatMap((share) => [-1, 1].map((side) => lamp((share - 0.5) * 26, top(share) + 0.45, side * width(share) * 0.92))), lamp(-3, 9.5, 0)]
}

function sail(k: Kit, foot: Point, back: Point, head: Point, belly: number, colour: string) {
  const STEPS = 6
  const at = (s: number, t: number): Point => {
    const out = belly * Math.sin(s * Math.PI) * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7
    return [foot[0] + (back[0] - foot[0]) * s * (1 - t) + (head[0] - foot[0]) * t, foot[1] + (back[1] - foot[1]) * s * (1 - t) + (head[1] - foot[1]) * t, foot[2] + (back[2] - foot[2]) * s * (1 - t) + (head[2] - foot[2]) * t + out]
  }
  for (let i = 0; i < STEPS; i++) for (let j = 0; j < STEPS; j++) {
    const [a, b, c, d] = [at(i / STEPS, j / STEPS), at((i + 1) / STEPS, j / STEPS), at((i + 1) / STEPS, (j + 1) / STEPS), at(i / STEPS, (j + 1) / STEPS)]
    k.quad('white', a, b, c, d, colour)
    k.quad('white', b, a, d, c, colour)
  }
}

function sailing(k: Kit, random: Random): Lamp[] {
  const lamps: Lamp[] = []
  const boat = (u: number, v: number, colour: string, stripe: string) => {
    k.group = `own boat ${u}`
    const sub = { v }
    hull(k, 21, 5, 1.5, colour, { ...sub, sheer: 0.15, waist: '#e8ddc8' })
    k.box('white', [-3.4, 1.5, v - 1.3], [2.6, 2.3, v + 1.3], '#e8ddc8')
    k.lathe('white', 1.6, v, [[0.16, 1.5], [0.1, 27]], '#d9cfbd', 6)
    sail(k, [1.3, 3, v], [-8.6, 2.8, v + 1.4], [1.4, 26.4, v], 1.5, '#f4ead6')
    sail(k, [9.6, 2.2, v], [2.4, 2.6, v + 1.7], [2, 23, v], 1.3, stripe)
    lamps.push(lamp(1.6, 27.2, v), lamp(-9, 2, v), lamp(-1, 2.7, v + 1.4))
  }
  boat(0, 0, '#1f3a4d', '#d9693f')
  for (const [i, v] of [-34, 30].entries()) boat(i, v + random() * 4, ['#8f2f2b', '#e8ddc8'][i], ['#e9b14a', '#4f8f9a'][i])
  return lamps
}

function ship(k: Kit): Lamp[] {
  const { width, top } = hull(k, 62, 12, 4.4, '#2c5160', { waist: '#d9693f' })
  deckhouse(k, -10, 12, 4.8, 4.8, 3)
  deckhouse(k, -4, 11, 4.4, 8, 2.8)
  deckhouse(k, 2, 10, 3.8, 11, 2.6)
  k.lathe('white', 3, 0, [[0.5, 13.6], [0.25, 20], [0.1, 22]], '#f0e9da', 6)
  k.lathe('paint', -8, 0, [[1.5, 7.8], [1.3, 12], [1.35, 12.2], [0, 12.2]], '#d9693f', 12)
  // the crane over the after deck, and a small submarine under it
  k.box('paint', [-27, 4.4, -1.2], [-25, 10, 1.2], '#e9b14a')
  k.quad('paint', [-25.6, 9, 0.5], [-14, 12.4, 0.5], [-14, 13, 0.5], [-25.6, 10, 0.5], '#e9b14a')
  k.quad('paint', [-14, 12.4, -0.5], [-25.6, 9, -0.5], [-25.6, 10, -0.5], [-14, 13, -0.5], '#e9b14a')
  k.lathe('paint', -18, 0, [[0, 4.6], [1.5, 5], [1.9, 6.2], [1.4, 7.4], [0.5, 7.9], [0, 8]], '#f2ebdc', 12)
  return [...[0.05, 0.2, 0.36, 0.72, 0.9].flatMap((share) => [-1, 1].map((side) => lamp((share - 0.5) * 62, top(share) + 0.5, side * width(share) * 0.95))), lamp(3, 22.3, 0)]
}

/** Thatched rooms on posts over the water, along a jetty. */
function pavilions(k: Kit, sea: number): Lamp[] {
  const lamps: Lamp[] = []
  const y = sea + 2.2
  const plank = (u0: number, v0: number, u1: number, v1: number) => k.box('white', [u0, y - 0.25, v0], [u1, y, v1], '#a5835e', '')
  plank(-1.1, -16, 1.1, 34)
  for (let v = -14; v < 34; v += 6) for (const u of [-0.9, 0.9]) k.box('white', [u - 0.12, sea - 3, v - 0.12], [u + 0.12, y - 0.2, v + 0.12], DARK)
  const room = (u: number, v: number, size: number) => {
    plank(u - size - 1.4, v - size - 1.4, u + size + 1.4, v + size + 1.4)
    for (const [a, b] of rect(u - size, v - size, u + size, v + size)) k.box('white', [a - 0.16, sea - 3, b - 0.16], [a + 0.16, y, b + 0.16], DARK)
    block(k, [u - size, v - size, u + size, v + size], y, y + 2.9, '#c9a274', { finish: 'white', bay: 2.8, wide: 0.72, type: GLAZING.timber, foot: 0 })
    const eaves = rect(u - size - 1.3, v - size - 1.3, u + size + 1.3, v + size + 1.3)
    k.sweep('hedge', eaves, [[0, y + 2.5], [-size * 0.55, y + 4.3], [-size - 1, y + 6.6]], THATCH)
    k.cap('hedge', offset(eaves, -size - 1), y + 6.6, THATCH)
    lamps.push(lamp(u - size - 0.9, y + 0.7, v + size + 0.9), lamp(u + size + 0.9, y + 0.7, v + size + 0.9))
  }
  room(0, -17, 4.6)
  for (const [i, v] of [-4, 10, 24].entries()) for (const side of [-1, 1]) {
    plank(Math.min(side, side * 9), v - 0.8, Math.max(side, side * 9), v + 0.8)
    room(side * 11.5, v, 3.2 + (i % 2) * 0.3)
  }
  for (let v = -10; v < 34; v += 8) lamps.push(lamp(1, y + 0.6, v))
  return lamps
}

/** Tents on platforms round a fire. */
function camp(k: Kit, ground: Ground): Lamp[] {
  const lamps: Lamp[] = []
  const tent = (u: number, v: number, size: number) => {
    const y = ground(u, v) + 0.6
    k.box('white', [u - size - 1, y - 1.6, v - size * 0.8 - 0.6], [u + size + 1, y, v + size * 0.8 + 2.4], '#8d6a4c', '')
    block(k, [u - size, v - size * 0.8, u + size, v + size * 0.8], y, y + 2.3, '#dcc9a3', { finish: 'white', bay: 2.6, wide: 0.7, type: GLAZING.timber, foot: 0 })
    gable(k, [u - size, v - size * 0.8, u + size, v + size * 0.8], y + 2.3, y + 4.6, '#cbb58a', '#dcc9a3', { finish: 'white', wallFinish: 'white', over: 1.3 })
    for (const side of [-1, 1]) lamps.push(lamp(u + side * (size + 0.5), y + 1.5, v + size * 0.8 + 2))
  }
  tent(0, -9, 5.4)
  for (const [u, v] of [[-15, -3], [15, -3], [-20, 10], [20, 10]]) tent(u, v, 3)
  const y = ground(0, 7)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2
    k.box('rubble', [Math.cos(a) * 1.3 - 0.25, y - 0.2, 7 + Math.sin(a) * 1.3 - 0.25], [Math.cos(a) * 1.3 + 0.25, y + 0.35, 7 + Math.sin(a) * 1.3 + 0.25], '#8a7a6a')
    if (i % 2) k.box('white', [Math.cos(a) * 4 - 0.4, y - 0.2, 7 + Math.sin(a) * 4 - 0.4], [Math.cos(a) * 4 + 0.4, y + 0.5, 7 + Math.sin(a) * 4 + 0.4], '#b99566')
  }
  return [...lamps, lamp(0, y + 0.4, 7), lamp(0.3, y + 0.8, 7.2)]
}

/** A jet on the apron before its lit hangar. */
function jet(k: Kit): Lamp[] {
  const hangar = [-24, -34, 24, -12]
  block(k, hangar, 0, 9, '#cdbd9f', { finish: 'harl', bay: 5.4, storeys: 2, wide: 0.86, type: GLAZING.modern })
  gable(k, hangar, 9, 12.5, '#8a8078', '#cdbd9f', { finish: 'lead', wallFinish: 'harl' })
  const [y, SKIN, TRIM] = [2.5, '#f4eee1', '#b0762f']
  // the body, turned along u
  const profile: Spot[] = [[-12, 0.1], [-10, 0.75], [-6, 1.2], [6, 1.25], [9, 1], [10.8, 0.5], [11.6, 0.05]]
  const SIDES = 14
  for (let i = 1; i < profile.length; i++) for (let j = 0; j < SIDES; j++) {
    const [[u0, r0], [u1, r1]] = [profile[i - 1], profile[i]]
    const p = (u: number, r: number, a: number): Point => [u, y + Math.sin(a) * r + (u < -8 ? (-8 - u) * 0.2 : 0), Math.cos(a) * r]
    const [a, b] = [j / SIDES * Math.PI * 2, (j + 1) / SIDES * Math.PI * 2]
    k.quad('paint', p(u1, r1, a), p(u1, r1, b), p(u0, r0, b), p(u0, r0, a), Math.sin((a + b) / 2) < -0.35 ? TRIM : SKIN)
  }
  for (const side of [-1, 1]) {
    const W = side > 0 ? wall([6, 1.27], [-5, 1.27]) : wall([-5, -1.27], [6, -1.27])
    for (let s = 1; s < 10.5; s += 1.35) k.pane(W, s - 0.28, s + 0.28, y + 0.12, y + 0.7, 0, { nx: 1, ny: 1, type: GLAZING.modern })
    const wing = (a: Point, b: Point, c: Point, d: Point, tint: string) => { // seen from above and below
      k.quad('paint', a, b, c, d, tint)
      k.quad('paint', d, c, b, a, tint)
    }
    wing([2.6, y - 0.7, side], [-2.6, y - 0.7, side], [-5, y + 0.3, side * 10.6], [-3.4, y + 0.3, side * 10.6], SKIN)
    wing([-3.4, y + 0.3, side * 10.6], [-5, y + 0.3, side * 10.6], [-5.6, y + 1.9, side * 11], [-4.8, y + 1.9, side * 11], TRIM)
    wing([-9.6, y + 4.1, 0], [-11.6, y + 4.1, 0], [-12.6, y + 4.3, side * 4], [-11.6, y + 4.3, side * 4], SKIN)
    for (const [u0, u1, r0, r1] of [[-8.6, -5, 0.5, 0.68], [-5, -4.6, 0.68, 0.5]]) for (let j = 0; j < 10; j++) {
      const [a, b] = [j / 10 * Math.PI * 2, (j + 1) / 10 * Math.PI * 2]
      const p = (u: number, r: number, t: number): Point => [u, y + 0.75 + Math.sin(t) * r, side * 1.95 + Math.cos(t) * r]
      k.quad('paint', p(u1, r1, a), p(u1, r1, b), p(u0, r0, b), p(u0, r0, a), SKIN)
    }
    k.box('iron', [-1.2, 0, side * 1.6 - 0.15], [-0.6, 0.9, side * 1.6 + 0.15], '#2a2622')
  }
  for (const side of [1, -1]) {
    const pts: Point[] = [[-7.4, y + 1, side * 0.06], [-11.4, y + 1, side * 0.06], [-12, y + 4.3, side * 0.06], [-9.8, y + 4.3, side * 0.06]]
    const [a, b, c, d] = side > 0 ? [...pts].reverse() : pts
    k.quad('paint', a, b, c, d, TRIM)
  }
  k.box('iron', [8, 0, -0.12], [8.5, 1.7, 0.12], '#2a2622')
  k.box('white', [5.2, 0, 1.5], [6.2, 1.2, 3.4], '#cbb892')
  return [...[-20, -10, 0, 10, 20].map((u) => lamp(u, 7, -11.6)), lamp(5.7, 1.5, 3), ...[-26, -13, 0, 13, 26].map((u) => lamp(u, 0.3, 16))]
}

/** Builds it facing south about the spot, and says where its lamps are. `ground` is the land in its own axes, and `sea` the water's height. */
export function buildOurs(kind: OursKind, k: Kit, ground: Ground, sea: number, random: Random): Lamp[] {
  k.group = 'own'
  switch (kind) {
    case 'villa': return villa(k, random)
    case 'manor': return manor(k, BRICK, 'harl') // blocks of stone would be far too large for bricks
    case 'estate': return estate(k, ground)
    case 'cabin': return cabin(k)
    case 'barn': return barn(k)
    case 'yacht': return yacht(k)
    case 'motorboat': return motorboat(k)
    case 'sailing': return sailing(k, random)
    case 'ship': return ship(k)
    case 'pavilions': return pavilions(k, sea)
    case 'camp': return camp(k, ground)
    case 'jet': return jet(k)
    case 'chalet': return chalet(k)
    case 'institute': return institute(k)
    case 'park': return park(k)
  }
}
