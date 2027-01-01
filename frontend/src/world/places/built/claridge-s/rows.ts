import type { Point, Spot } from '../../kit/building/Faces'
import { arc, type Kit, offset } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Work } from '../kind'
import { BROOK, COLOURS, DAVIES, EAST, MEWS, NORTH, REACH, SUNK, WEST } from './measures'
import { dormer, pot, stack } from './roof'
import { setDown } from './parts'

// The houses round about, each with a width, a colour and a roof of its own: merchants' houses of brown brick and white stucco with shops
// below, a great house with a round stone corner across Davies Street, and mansions of red brick beyond it.

type Side = 'n' | 'e' | 's' | 'w'
interface Look { finish: 'brick' | 'stucco' | 'ashlar'; colour: string; trim: string; storeys: number; shop?: string; roof: 'mansard' | 'parapet' | 'gable'; arched?: boolean; balcony?: boolean }

const BROWNS = ['#8b6a50', '#7d5b45', '#94735a', '#80634f']
const WHITES = ['#dcd7cb', '#d3cdbf', '#dad2c0']
const STONES = ['#c9bfab', '#bdb29c']
const REDS = ['#9f5240', '#a65b45', '#94493a']
const SHOPS = ['#2b4438', '#2c3454', '#5a2a30', '#26272b', '#b9ad94', '#4a6272', '#7c8a78', '#cfc8b8']
const BLINDS = ['#3c5a4a', '#8e3b38', '#e0d8c4', '#2f3d5c']
const HEIGHTS = [3.9, 3.9, 3.4, 3, 2.6]

const random = chance(1735)
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]

function some(red = 0): Look {
  const r = random()
  const roof = pick(['mansard', 'mansard', 'parapet'] as const)
  const storeys = 3 + Math.floor(random() * 1.99)
  const shop = random() < 0.72 ? pick(SHOPS) : undefined
  if (r < red) return { finish: 'brick', colour: pick(REDS), trim: '#d6cbb6', storeys: 4, shop, roof: random() < 0.7 ? 'gable' : 'mansard', arched: true }
  if (r < red + (1 - red) * 0.5) return { finish: 'brick', colour: pick(BROWNS), trim: '#d5cebf', storeys, shop, roof, balcony: random() < 0.4 }
  if (r < red + (1 - red) * 0.8) return { finish: 'stucco', colour: pick(WHITES), trim: '#e6e1d5', storeys, shop, roof, balcony: random() < 0.6 }
  return { finish: 'ashlar', colour: pick(STONES), trim: '#d5ccb9', storeys: 4, shop, roof, arched: random() < 0.5 }
}

const levels = (storeys: number) => HEIGHTS.slice(0, storeys).reduce<number[]>((all, h) => [...all, all[all.length - 1] + h], [0])

/** One front of a house, from the pavement to its eaves. */
function front(k: Kit, W: Wall, { finish, colour, trim, storeys, shop, arched, balcony }: Look, near: boolean, corner: boolean) {
  const ys = levels(storeys)
  const top = ys[storeys]
  const n = Math.max(1, Math.round(W.length / 2.7))
  const step = W.length / n
  const openings: Opening[] = []
  for (let f = shop ? 1 : 0; f < storeys; f++) for (let i = 0; i < n; i++) {
    const high = HEIGHTS[f]
    if (!f && i === n - 1) continue // the door
    openings.push({ s: (i + 0.5) * step, w: Math.min(1.2, step * 0.46), y0: ys[f] + (f === 1 ? 0.5 : 0.85), y1: ys[f] + high - (f > 2 ? 0.45 : 0.6), nx: 2, ny: f === 1 ? 4 : 3, floor: f, recess: 0.14 })
  }
  const real = near && k.fine
  if (real) k.front(finish, W, shop ? HEIGHTS[0] : 0, top, openings, colour)
  else {
    k.face(finish, W, 0, W.length, shop ? HEIGHTS[0] : 0, top, 0, colour)
    for (const { s, w, y0, y1, nx, ny, floor: f } of openings) k.pane(W, s - w / 2, s + w / 2, y0, y1, 0.02, { nx, ny, floor: f })
  }
  const turn = corner ? 0.38 : 0 // where a house has two fronts, their cornices meet
  const line: Spot[] = [W.spot(-turn), W.spot(W.length + turn)]
  if (real) for (const { s, w, y0, y1, floor: f } of openings) { // what frames each window
    if (finish === 'brick' && !arched) k.face('painted', W, s - w / 2 - 0.12, s + w / 2 + 0.12, y1, y1 + 0.3, 0.012, '#a87258')
    else {
      for (const side of [-1, 1]) k.block('painted', W, s + side * (w / 2 + 0.09) - 0.09, s + side * (w / 2 + 0.09) + 0.09, y0, y1 + 0.16, 0, 0.07, trim)
      k.block('painted', W, s - w / 2, s + w / 2, y1, y1 + 0.16, 0, 0.07, trim)
      if (f === 1) k.block('painted', W, s - w / 2 - 0.26, s + w / 2 + 0.26, y1 + 0.3, y1 + 0.44, 0, 0.24, trim)
    }
  }
  if (balcony) {
    k.block('painted', W, 0.3, W.length - 0.3, ys[1] + 0.1, ys[1] + 0.24, 0, 0.6, trim)
    k.quad('scrolls', W.at(W.length - 0.35, ys[1] + 0.24, 0.55), W.at(0.35, ys[1] + 0.24, 0.55), W.at(0.35, ys[1] + 1.15, 0.55), W.at(W.length - 0.35, ys[1] + 1.15, 0.55), COLOURS.iron, [[W.length, 0], [0, 0], [0, 1], [W.length, 1]])
    // it turns back to the wall at either end
    if (near) for (const s of [0.35, W.length - 0.35]) k.quad('scrolls', W.at(s, ys[1] + 0.24, 0), W.at(s, ys[1] + 0.24, 0.55), W.at(s, ys[1] + 1.15, 0.55), W.at(s, ys[1] + 1.15, 0), COLOURS.iron, [[0, 0], [0.6, 0], [0.6, 1], [0, 1]])
  }
  k.sweep('painted', line, k.fine ? [[0, top - 0.5], [0.1, top - 0.42], [0.12, top - 0.2], [0.36, top - 0.06], [0.38, top + 0.08], [0, top + 0.14]] : [[0, top - 0.5], [0.12, top - 0.2], [0.38, top + 0.08], [0, top + 0.14]], trim, false)
  for (const [s, way] of [[-turn, 1], [W.length + turn, -1]]) { // the ends of it
    const ends: Point[] = [[0, -0.5], [0.12, -0.2], [0.38, 0.08], [0, 0.14]].map(([out, y]) => W.at(s, top + y, out))
    if (way > 0) k.quad('painted', ends[1], ends[0], ends[3], ends[2], trim)
    else k.quad('painted', ends[0], ends[1], ends[2], ends[3], trim)
  }
  if (!shop && near) k.sweep('painted', line, [[0, ys[1] - 0.14], [0.08, ys[1] - 0.08], [0.08, ys[1] + 0.08], [0, ys[1] + 0.12]], trim, false)
  if (shop) shopWindow(k, W, shop, near)
  else entrance(k, W, (n - 0.5) * step, trim)
  return top
}

/** A shop: its board, its thin posts, a low wall under the glass, and a door at one end. */
function shopWindow(k: Kit, W: Wall, colour: string, near: boolean) {
  const [L, top] = [W.length, HEIGHTS[0]]
  k.block('painted', W, 0, L, 0, 0.55, -0.1, 0.08, colour)
  k.block('painted', W, 0, L, 2.95, top - 0.12, -0.1, 0.12, colour)
  k.block('painted', W, 0, L, top - 0.12, top + 0.06, -0.1, 0.3, colour)
  const n = Math.max(2, Math.round(L / 1.9))
  for (let i = 0; i < n; i++) k.pane(W, i * L / n + 0.1, (i + 1) * L / n - 0.1, i === n - 1 ? 0.1 : 0.55, 2.95, -0.06, { nx: i === n - 1 ? 1 : 2, ny: 1, floor: 0 })
  if (near || k.fine) for (let i = 0; i <= n; i++) {
    const s = Math.min(L - 0.11, Math.max(0.11, i * L / n))
    k.block('painted', W, s - 0.11, s + 0.11, 0, 2.95, -0.08, near ? 0.14 : 0.1, colour, 'bt')
  }
  if (!near || random() < 0.55) return
  // a blind is let down over the glass
  const [blind, a, b] = [pick(BLINDS), 0.3, L - 0.3]
  k.quad('awning', W.at(b, 2.5, 1.15), W.at(a, 2.5, 1.15), W.at(a, 3.15, 0.14), W.at(b, 3.15, 0.14), blind)
  k.quad('awning', W.at(b, 2.28, 1.15), W.at(a, 2.28, 1.15), W.at(a, 2.5, 1.15), W.at(b, 2.5, 1.15), blind)
  k.tri('awning', W.at(a, 2.5, 0.14), W.at(a, 2.5, 1.15), W.at(a, 3.15, 0.14), blind)
  k.tri('awning', W.at(b, 2.5, 1.15), W.at(b, 2.5, 0.14), W.at(b, 3.15, 0.14), blind)
}

/** A door in the shade of a pair of columns, with a half round light over it. */
function entrance(k: Kit, W: Wall, s: number, trim: string) {
  k.block('painted', W, s - 0.95, s + 0.95, 3, 3.35, 0, 0.5, trim)
  for (const side of [-1, 1]) {
    if (!k.fine) k.block('painted', W, s + side * 0.78 - 0.15, s + side * 0.78 + 0.15, 0, 3, 0, 0.4, trim)
    else k.lathe('painted', ...W.spot(s + side * 0.78, 0.3), [[0.21, 0], [0.21, 0.14], [0.15, 0.22], [0.13, 2.74], [0.2, 2.84], [0.2, 3]], trim, 9)
  }
  k.face('gloss', W, s - 0.55, s + 0.55, 0.1, 2.35, 0.03, pick(SHOPS))
  k.face('lit', W, s - 0.5, s + 0.5, 2.45, 2.9, 0.03, '#b98a50')
}

interface To { k: Kit; pots: Stand[]; fill: Mass; lids: Mass }

/** A house on its box: fronts on the streets, plain walls on its other sides, and its roof. */
function house({ k, pots }: To, box: readonly [number, number, number, number], fronts: string, look: Look, near: boolean) {
  const ring = rect(...box)
  const names: Side[] = ['n', 'e', 's', 'w']
  const top = levels(look.storeys)[look.storeys]
  const Ws = ring.map((a, i) => wall(a, ring[(i + 1) % 4]))
  const party = look.finish === 'brick' ? look.colour : BROWNS[1]
  Ws.forEach((W, i) => {
    if (fronts.includes(names[i])) {
      k.face('ashlar', W, 0, W.length, -SUNK - 0.2, 0.02, -0.04, '#7d776c')
      front(k, W, look, near, fronts.length > 1)
    } else k.face('brick', W, 0, W.length, -SUNK, top + (look.roof === 'parapet' ? 0.9 : 0.1), 0, party)
  })
  const [wide, deep] = [box[2] - box[0], box[3] - box[1]]
  const across = fronts.includes('n') || fronts.includes('s')
  if (look.roof === 'mansard') {
    const [lean, high] = [0.42, 2.9]
    const inner = offset(ring, -0.35 - high * lean)
    const foot = offset(ring, -0.35)
    k.cap('lead', ring, top + 0.1, '#77787a')
    ring.forEach((_, i) => {
      const j = (i + 1) % 4
      const street = fronts.includes(names[i])
      const at = ([u, v]: Spot, y: number): Point => [u, y, v]
      if (street) {
        k.quad('slate', at(foot[j], top + 0.1), at(foot[i], top + 0.1), at(inner[i], top + high), at(inner[j], top + high), COLOURS.slate)
        const F = wall(foot[i], foot[j])
        const n = Math.max(1, Math.round(F.length / 2.9))
        for (let m = 0; m < n; m++) if (near ? k.fine || m % 2 === 0 : k.fine && m % 2 === 0) dormer(k, F, (m + 0.5) * F.length / n, top + 0.25, lean, { w: 1.1, h: 1.45, colour: '#d5d0c4' })
      } else k.quad('slate', at(ring[j], top), at(ring[i], top), at(inner[i], top + high), at(inner[j], top + high), COLOURS.slate)
    })
    k.cap('lead', inner, top + high, '#63656a')
  } else if (look.roof === 'gable') {
    k.cap('lead', ring, top + 0.1, '#63656a')
    const at = names.findIndex((side) => fronts.includes(side))
    const W = Ws[at]
    const n = Math.max(1, Math.round(W.length / 7))
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [(i + 0.12) * W.length / n, (i + 0.88) * W.length / n]
      const [m, high] = [(s0 + s1) / 2, (s1 - s0) * 0.72]
      const depth = across ? deep : wide
      k.face('brick', W, s0, s1, top, top + 0.8, 0.02, look.colour)
      k.tri('brick', W.at(s1, top + 0.8, 0.02), W.at(s0, top + 0.8, 0.02), W.at(m, top + 0.8 + high, 0.02), look.colour)
      for (const [a, b] of [[s0, m], [m, s1]]) {
        const y = (s: number) => top + 0.8 + high * (1 - Math.abs(s - m) / (m - s0))
        k.quad('painted', W.at(b, y(b) - 0.1, 0.1), W.at(a, y(a) - 0.1, 0.1), W.at(a, y(a) + 0.18, 0.1), W.at(b, y(b) + 0.18, 0.1), look.trim)
        k.quad('slate', W.at(b, y(b) + 0.18, 0.1), W.at(a, y(a) + 0.18, 0.1), W.at(a, y(a) + 0.18, -depth), W.at(b, y(b) + 0.18, -depth), COLOURS.slate)
      }
      k.pane(W, m - 0.55, m + 0.55, top + 0.7, top + 2.4, 0.05, { nx: 2, ny: 3, floor: 5 })
      k.tri('brick', W.at(s0, top, -depth), W.at(s1, top, -depth), W.at(m, top + 0.8 + high, -depth), party)
    }
  } else {
    k.sweep(look.finish, ring, [[0, top], [0, top + 0.95], [0.07, top + 0.98], [0.07, top + 1.1], [-0.3, top + 1.1], [-0.3, top + 0.2]], look.colour)
    k.cap('lead', ring, top + 0.3, '#7a7b7d')
  }
  // a stack on the party wall, as broad as the house has rooms
  const roof = top + (look.roof === 'parapet' ? 0.3 : 2.4)
  const end: Spot = across ? [box[2] - 0.65, (box[1] + box[3]) / 2] : [(box[0] + box[2]) / 2, box[3] - 0.65]
  stack(k, pots, end, roof - 2.3, roof + 2.2, across ? [0.95, 2.6] : [2.6, 0.95], near && k.fine ? 5 : 3, pick(BROWNS))
}

/** A row of houses between two spots of a street, one beside another. */
function row(to: To, side: Side, from: number, until: number, line: number, { deep = 14, red = 0, near = () => true, corner = '' }: { deep?: number; red?: number; near?: (at: number) => boolean; corner?: string } = {}) {
  const along = side === 'n' || side === 's'
  const back = side === 'n' || side === 'w' ? line + deep : line - deep
  const way = Math.sign(until - from)
  let at = from
  for (let i = 0; (until - at) * way > 1; i++) {
    const wide = (until - at) * way < 11.5 ? Math.abs(until - at) : 5.4 + random() * 3.6 + (red ? 3 : 0) + (i ? 0 : 3)
    const next = at + way * wide
    const [a, b, c, d] = [Math.min(at, next), Math.max(at, next), Math.min(line, back), Math.max(line, back)]
    house(to, along ? [a, c, b, d] : [c, a, d, b], side + (i ? '' : corner), some(red), near((at + next) / 2))
    at = next
  }
}

/** The great house on the far corner of Davies Street: pale stone, rounded where the streets meet. */
function rounded({ k, pots }: To) {
  const [u1, v0] = [DAVIES.far, NORTH]
  const [u0, v1, R] = [u1 - 30, v0 + 30, 4.5]
  const outline: Spot[] = [[u0, v0], ...arc([u1 - R, v0 + R], R, Math.PI, Math.PI / 2, k.fine ? 8 : 6), [u1, v1], [u0, v1]]
  const ys = [0, 4.6, 8.9, 12.8, 16.2]
  const top = ys[4]
  outline.forEach((a, i) => {
    const W = wall(a, outline[(i + 1) % outline.length])
    if (i >= outline.length - 2) return k.face('brick', W, 0, W.length, -SUNK, top + 1, 0, BROWNS[2])
    const curved = W.length < 3
    const n = curved ? 1 : Math.round(W.length / 3.3)
    const step = W.length / n
    const openings: Opening[] = []
    for (let f = 0; f < 4; f++) for (let j = 0; j < n; j++) openings.push({ s: (j + 0.5) * step, w: curved ? W.length - 0.34 : 1.35, y0: ys[f] + (f ? 0.7 : 0.9), y1: ys[f + 1] - (f ? 0.75 : 0.95), nx: curved ? 1 : 2, ny: 4, floor: f, recess: 0.22, sill: !curved })
    k.face('ashlar', W, 0, W.length, -SUNK, 0, 0, '#8f887b')
    k.front('rusticated', W, 0, ys[1], openings.filter(({ floor: f }) => !f), '#c6bba6')
    k.front('ashlar', W, ys[1], top, openings.filter(({ floor: f }) => f), '#cdc2ad')
    if (!curved && k.fine) for (const { s, w, y0, y1, floor: f } of openings) if (f) {
      for (const side of [-1, 1]) k.block('painted', W, s + side * (w / 2 + 0.1) - 0.1, s + side * (w / 2 + 0.1) + 0.1, y0, y1, 0, 0.08, '#d9d0be')
      k.block('painted', W, s - w / 2 - 0.3, s + w / 2 + 0.3, y1, y1 + 0.2, 0, f === 1 ? 0.3 : 0.1, '#d9d0be')
    }
  })
  const street = outline.slice(0, -1)
  for (const [y, out] of [[ys[1], 0.24], [ys[3] - 0.3, 0.14]]) k.sweep('painted', street, [[0, y - 0.3], [out * 0.5, y - 0.2], [out, y], [out, y + 0.14], [0, y + 0.2]], '#d3c9b6', false)
  k.sweep('painted', street, [[0, top - 0.8], [0.14, top - 0.7], [0.16, top - 0.4], [0.6, top - 0.15], [0.66, top + 0.1], [0, top + 0.16]], '#d3c9b6', false)
  k.parapet(street, top + 0.1, { style: k.fine ? 'turned' : null, colour: '#cdc2ad', finish: 'painted', piers: false, h: 1 })
  k.cap('lead', outline, top + 0.12, '#75777a')
  const inner = offset(outline, -2.4)
  k.sweep('slate', inner, [[0, top], [-1.3, top + 3.1]], COLOURS.slate)
  k.cap('lead', offset(outline, -3.7), top + 3.1, '#63656a')
  for (const [u, v] of [[u1 - 12, v0 + 4.5], [u1 - 22, v0 + 4.5], [u1 - 4.5, v0 + 14], [u1 - 4.5, v0 + 24]] as Spot[]) stack(k, pots, [u, v], top, top + 5.2, Math.abs(v - v0) < 5 ? [2.4, 1.1] : [1.1, 2.4], 5, BROWNS[2])
}

/** What stands on a flat roof: a skylight with a light under it, a head of stairs, a tank or a row of ducts. */
function furnish(k: Kit, [u, v]: Spot, room: number, y: number) {
  if (room < 7) return
  const [a, b] = [1.1 + random() * 1.2, 1.8 + random() * 1.4]
  const [p, q] = [u + (random() - 0.5) * (room - 6), v + (random() - 0.5) * (room - 6)]
  const at = (x: number, h: number, z: number): Point => [p + x, y + h, q + z]
  k.sweep('painted', rect(p - a, q - b, p + a, q + b), [[0.08, 0], [0.08, 0.35], [-0.04, 0.38]], '#b9b6ae')
  for (const side of [-1, 1]) { // two slopes of glass and their ends
    const pane: [Point, Point, Point, Point] = side > 0 ? [at(a, 0.36, b), at(a, 0.36, -b), at(0, 1.05, -b), at(0, 1.05, b)] : [at(-a, 0.36, -b), at(-a, 0.36, b), at(0, 1.05, b), at(0, 1.05, -b)]
    k.quad('lit', ...pane, '#8a7350')
    if (side > 0) k.tri('painted', at(-a, 0.36, b), at(a, 0.36, b), at(0, 1.05, b), '#b9b6ae')
    else k.tri('painted', at(a, 0.36, -b), at(-a, 0.36, -b), at(0, 1.05, -b), '#b9b6ae')
  }
  const s = random() < 0.5 ? -1 : 1
  const [x, z] = [u + s * room * 0.28, v - s * room * 0.26]
  if (Math.hypot(x - p, z - q) < 4) return
  k.box('painted', [x - 1.2, y, z - 1.5], [x + 1.2, y + 2.3, z + 1.5], pick(['#9a958b', '#8b6a50', '#a8a49a']))
  k.box('lead', [x - 1.35, y + 2.3, z - 1.65], [x + 1.35, y + 2.45, z + 1.65], '#6a6c70', '')
}

/** What fills the middle of a block: workshops, back rooms and light wells under flat roofs. */
function behind({ k, fill, lids }: To, [u0, v0, u1, v1]: readonly [number, number, number, number]) {
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / 17)), Math.max(1, Math.round((v1 - v0) / 17))]
  lids.cap(rect(u0, v0, u1, v1), -0.05, '#67645f')
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [w, d] = [(u1 - u0) / n, (v1 - v0) / m]
    const box = rect(u0 + i * w + random() * 2, v0 + j * d + random() * 2, u0 + (i + 1) * w - random() * 4, v0 + (j + 1) * d - random() * 4)
    const storeys = 3 + Math.floor(random() * 3)
    const top = storeys * 3.3 + 0.6
    const colour = pick([...BROWNS, ...WHITES, ...STONES])
    box.forEach((a, q) => {
      const b = box[(q + 1) % 4]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      fill.wall(a, b, -SUNK, 0, top, colour, [long / Math.max(1, Math.round(long / 3)), 3.3, storeys, random() * 90 + 2])
    })
    lids.cap(box, top - 0.4, pick(['#77787a', '#85817a', '#6a6c70']))
    if (k.fine) furnish(k, [(box[0][0] + box[2][0]) / 2, (box[0][1] + box[2][1]) / 2], Math.min(box[2][0] - box[0][0], box[2][1] - box[0][1]), top - 0.4)
  }
}

export function rows(work: Work) {
  const { k, to } = work
  const all: To = { k, pots: [], fill: new Mass(true), lids: new Mass() }
  const was = k.trim
  k.trim = { finish: 'painted', colour: '#d5cebf', reveal: '#a89a86' }
  /** Houses further along than this are seen from afar or from the side alone. */
  const close = (at: number) => at > -95 && at < 62
  const [north, west, east, south] = [BROOK.far, DAVIES.far, WEST, MEWS.to]
  const DEEP = 14
  k.group = 'own houses north'
  row(all, 's', east, REACH, north, { near: close, corner: 'w' })
  row(all, 's', west, -REACH, north, { near: close, corner: 'e' })
  row(all, 'w', north - DEEP, -REACH, east, { near: (v) => v > -80, red: 0.3 })
  row(all, 'e', north - DEEP, -REACH, west, { near: (v) => v > -80, red: 0.3 })
  k.group = 'own houses south'
  rounded(all)
  row(all, 'n', west - 30, -REACH, NORTH, { near: close })
  row(all, 'n', EAST, REACH, NORTH, { near: close })
  row(all, 'e', NORTH + 30, REACH, west, { red: 1, near: (v) => v < 75 })
  house(all, [east, south, east + 24, south + 22], 'nw', { finish: 'brick', colour: REDS[1], trim: '#d6cbb6', storeys: 5, roof: 'mansard', arched: true, shop: SHOPS[0] }, true)
  row(all, 'w', south + 22, REACH, east, { near: (v) => v < 75, red: 0.4 })
  row(all, 'n', east + 24, 70, south, { near: () => false, deep: 12 })
  k.trim = was
  for (const box of [
    [east + DEEP, -REACH, REACH, north - DEEP], [-REACH, -REACH, west - DEEP, north - DEEP], [-REACH, NORTH + DEEP, west - 30, NORTH + 30], [-REACH, NORTH + 30, west - DEEP, REACH],
    [EAST + 0.5, NORTH + DEEP, REACH, south + 12], [east + 24, south + 12, REACH, REACH], [east + DEEP, south + 22, east + 24, REACH],
  ] as const) behind(all, box)
  setDown(to, 'pots of the houses', pot(false, !k.fine), all.pots, { casts: false })
  to.add(all.fill.shape()!, { name: 'own backs of houses', frame: 'building', finish: 'facade', casts: true, receives: true })
  to.add(all.lids.shape()!, { name: 'own backs roofs', frame: 'building', finish: 'lead', casts: false, receives: true })
}
