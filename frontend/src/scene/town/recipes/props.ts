// The things that tell one card's building from another's. Each is a few simple shapes, standing on y with its front to +z.
import type { Bag } from '../kit/bag'
import type { Dice } from '../kit/dice'
import { BLOOMS, COATS, GILT, IRON, K, PALE, POT, TIMBER, WOOD, bulb, ink, plain, type Ink } from '../kit/inks'
import { opening } from '../kit/openings'
import { bench, person } from '../kit/things'
import type { Body } from './stand'

/** The front wall of a building, for hanging things on. */
export const face = ({ x, front, wide }: Body) => ({ long: wide, at: (s: number, y: number, out = 0) => [x - wide / 2 + s, y, front + out] as const })
export const show = (bag: Bag, body: Body, s: number, y: number, wide: number, high: number, type: number, frame = '#efe4e2', out = 0.12) => opening(bag, face(body), s * body.wide, y, wide, high, type, frame, out)

/** An animal: how long, how high at the shoulder, and what colour. */
export function beast(bag: Bag, x: number, z: number, turn: number, { long, high, hex, head = hex, y = 0, scarf, tail = true }: { long: number; high: number; hex: string; head?: string; y?: number; scarf?: string; tail?: boolean }) {
  if (!bag.shows(long * 0.8)) return
  bag.at(x, y, z, turn, () => {
    const [skin, face] = [plain(hex), plain(head)]
    const thick = high * 0.3
    bag.blob([0, high * 0.72, 0], [thick, thick, long * 0.46], skin, undefined, 0, 1)
    for (const u of [-1, 1]) for (const v of [-1, 1]) bag.rod([u * thick * 0.55, 0, v * long * 0.3], [u * thick * 0.55, high * 0.65, v * long * 0.3], thick * 0.24, thick * 0.28, skin, 4)
    bag.blob([0, high * 1.05, long * 0.52], [thick * 0.62, thick * 0.62, thick * 0.8], face, undefined, 0, 1)
    for (const u of [-1, 1]) bag.triangle([u * thick * 0.5, high * 1.2, long * 0.48], [u * thick * 0.15, high * 1.2, long * 0.48], [u * thick * 0.4, high * 1.45, long * 0.46], face)
    if (tail) bag.rod([0, high * 0.85, -long * 0.42], [0, high * 1.3, -long * 0.62], thick * 0.16, thick * 0.08, skin, 4)
    if (scarf) bag.lathe(0, long * 0.4, [[thick * 0.62, high * 0.82], [thick * 0.75, high * 0.98]], plain(scarf), 7)
  })
}
export const cat = (bag: Bag, x: number, y: number, z: number, turn = 0) => beast(bag, x, z, turn, { long: 0.6, high: 0.34, hex: '#2a2028', y })
export const dog = (bag: Bag, x: number, z: number, turn: number, hex: string, scarf: string, y = 0) => beast(bag, x, z, turn, { long: 0.85, high: 0.6, hex, scarf, y })
export const sheep = (bag: Bag, x: number, z: number, turn = 0.6) => beast(bag, x, z, turn, { long: 1.2, high: 0.85, hex: '#efe6df', head: '#4a3a48', tail: false })
export function cow(bag: Bag, x: number, z: number, turn = 0.6) {
  beast(bag, x, z, turn, { long: 2, high: 1.35, hex: '#efe4dc', head: '#7a4a3a' })
  bag.at(x, 0, z, turn, () => { for (const [u, v] of [[0.3, 0.3], [-0.28, -0.3], [0.2, -0.6]]) bag.blob([u, 1.12, v], [0.16, 0.22, 0.26], plain('#7a4a3a'), undefined, 0, 0) })
}
export function bird(bag: Bag, x: number, y: number, z: number, turn: number, hex: string, big = 1, beak = '#e7a04f') {
  bag.at(x, y, z, turn, () => {
    bag.blob([0, 0.26, 0], [0.15, 0.17, 0.27], plain(hex), undefined, 0, 1)
    bag.blob([0, 0.5, 0.19], [0.1, 0.1, 0.11], plain(hex), undefined, 0, 0)
    bag.rod([0, 0.49, 0.26], [0, 0.46, 0.44], 0.035, 0.01, plain(beak), 4)
    for (const u of [-0.06, 0.06]) bag.rod([u, 0, 0], [u, 0.14, 0], 0.02, 0.02, plain(beak), 3)
  }, big)
}
export function peacock(bag: Bag, x: number, y: number, z: number, turn: number, open: boolean) {
  bird(bag, x, y, z, turn, '#2f5f9a', 1.5, '#d9c48a')
  bag.at(x, y, z, turn, () => {
    if (open) {
      const n = 9
      for (let i = 0; i < n; i++) {
        const [a, b] = [-1.35 + (2.7 * i) / n, -1.35 + (2.7 * (i + 1)) / n]
        const by = ink(K.cloth, i % 2 ? '#3f8a6a' : '#2f6f7a', 0.4, 0)
        for (const s of [1, -1]) { const p = [[Math.sin(a) * 1.35, 0.4 + Math.cos(a) * 1.35, -0.25], [Math.sin(b) * 1.35, 0.4 + Math.cos(b) * 1.35, -0.25]] as const; bag.triangle([0, 0.4, -0.25], s > 0 ? p[1] : p[0], s > 0 ? p[0] : p[1], by) }
        const m = (a + b) / 2
        bag.blob([Math.sin(m) * 1.12, 0.4 + Math.cos(m) * 1.12, -0.22], [0.1, 0.13, 0.03], GILT, undefined, 0, 0)
      }
    } else bag.box([-0.16, 0.16], [0.2, 0.3], [-1.9, -0.3], plain('#3f8a6a'), '')
  })
}
export function queue(bag: Bag, x: number, z: number, count: number, r: Dice, [dx, dz] = [0.75, 0.12]) {
  for (let i = 0; i < count; i++) person(bag, x + dx * i, z + dz * i + (r() - 0.5) * 0.2, COATS[Math.floor(r() * COATS.length)], dx > 0 ? -1.5 : 1.5)
}
export function steam(bag: Bag, x: number, y: number, z: number, r: Dice, big = 1) {
  for (let i = 0; i < 4; i++) bag.blob([x + i * 0.2 * big, y + i * 0.42 * big, z], [(0.16 + i * 0.09) * big, (0.15 + i * 0.07) * big, (0.16 + i * 0.09) * big], plain('#efe2ea'), r, 0.15, 0)
}
export function canoe(bag: Bag, x: number, y: number, z: number, turn: number, hex: string) {
  bag.at(x, y, z, turn, () => {
    const n = 8
    const at = (i: number, u: number, v: number) => { const t = -1 + (2 * i) / n; return [u * 0.42 * Math.sqrt(1 - t * t * 0.98), v + t * t * 0.35, t * 2.4] as const }
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = [at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, s, 0.42), at(i, s, 0.42)] as const; if (s < 0) bag.quad(p[0], p[1], p[2], p[3], plain(hex)); else bag.quad(p[1], p[0], p[3], p[2], plain(hex)) }
    for (const z of [-0.8, 0.8]) bag.box([-0.38, 0.38], [0.36, 0.42], [z - 0.1, z + 0.1], WOOD, '')
  })
}
export const cone = (bag: Bag, x: number, y: number, z: number) => { bag.box([x - 0.22, x + 0.22], [y, y + 0.06], [z - 0.22, z + 0.22], plain('#e0703a'), 'b'); bag.lathe(x, z, [[0.17, 0.06], [0.11, 0.32]], plain('#e0703a'), 8, 0, y); bag.lathe(x, z, [[0.11, 0.32], [0.08, 0.46]], PALE, 8, 0, y); bag.lathe(x, z, [[0.08, 0.46], [0.03, 0.68], [0, 0.69]], plain('#e0703a'), 8, 0, y) }
export function deckchair(bag: Bag, x: number, z: number, turn: number, hex: string) {
  bag.at(x, 0, z, turn, () => {
    for (const u of [-0.32, 0.32]) { bag.rod([u, 0, 0.5], [u, 1, -0.45], 0.035, 0.035, TIMBER, 4); bag.rod([u, 0, -0.35], [u, 0.6, 0.35], 0.035, 0.035, TIMBER, 4) }
    bag.quad([-0.3, 0.42, 0.34], [0.3, 0.42, 0.34], [0.3, 0.26, 0.02], [-0.3, 0.26, 0.02], ink(K.cloth, hex, 0.18, 0))
    bag.quad([-0.3, 0.26, 0.02], [0.3, 0.26, 0.02], [0.3, 1, -0.42], [-0.3, 1, -0.42], ink(K.cloth, hex, 0.18, 0))
  })
}
export function bins(bag: Bag, x: number, z: number, count: number) {
  for (let i = 0; i < count; i++) { const u = x + i * 0.72; bag.box([u - 0.27, u + 0.27], [0.08, 1], [z - 0.3, z + 0.3], plain(['#3f6b63', '#4f5f7a', '#6a5a48'][i % 3]), 'b'); bag.box([u - 0.3, u + 0.3], [1, 1.09], [z - 0.34, z + 0.34], plain('#3a3448'), '') }
}
/** Bells and labels beside a door. */
export function bells(bag: Bag, body: Body, s: number, count: number) {
  const rows = Math.ceil(count / 2)
  const side = face(body)
  const at = s * body.wide
  const plate = (a: number, b: number, y0: number, y1: number, out: number, by: Ink) => bag.quad(side.at(a, y0, out), side.at(b, y0, out), side.at(b, y1, out), side.at(a, y1, out), by)
  plate(at - 0.32, at + 0.32, 1.1, 1.24 + rows * 0.2, 0.1, plain('#4a3a55'))
  for (let i = 0; i < count; i++) { const [u, y] = [at - 0.15 + (i % 2) * 0.3, 1.24 + Math.floor(i / 2) * 0.2]; plate(u - 0.12, u + 0.02, y - 0.05, y + 0.05, 0.12, PALE); plate(u + 0.04, u + 0.12, y - 0.04, y + 0.04, 0.13, GILT) }
}
/** Something soft hanging out of a window to air. */
export function airing(bag: Bag, body: Body, s: number, y: number, wide: number, long: number, hex: string) {
  const side = face(body)
  const [a, b] = [s * body.wide - wide / 2, s * body.wide + wide / 2]
  const by = ink(K.cloth, hex, 0.3, 0.2)
  bag.quad(side.at(a, y - long, 0.24), side.at(b, y - long, 0.24), side.at(b, y, 0.26), side.at(a, y, 0.26), by)
  bag.quad(side.at(a, y, 0.26), side.at(b, y, 0.26), side.at(b, y + 0.03, 0.02), side.at(a, y + 0.03, 0.02), by)
}
export function busStop(bag: Bag, x: number, z: number, colour = '#a6483e') {
  bag.rod([x - 1.5, 0, z + 0.5], [x - 1.5, 2.9, z + 0.5], 0.05, 0.05, IRON, 5)
  bag.box([x - 1.8, x - 1.2], [2.5, 3.05], [z + 0.46, z + 0.54], plain(colour), '')
  for (const u of [-1.1, 1.1]) for (const v of [-0.5, 0.4]) bag.rod([x + u, 0, z + v], [x + u, 2.2, z + v], 0.05, 0.05, IRON, 4)
  bag.box([x - 1.25, x + 1.25], [2.2, 2.3], [z - 0.65, z + 0.55], plain('#3f6b63'), '')
  bag.quad([x - 1.1, 0.4, z - 0.5], [x + 1.1, 0.4, z - 0.5], [x + 1.1, 2.1, z - 0.5], [x - 1.1, 2.1, z - 0.5], ink(K.glasshouse, '#efe4e2'))
  bench(bag, x, z - 0.15, 0, 1.7)
  bag.box([x - 0.3, x + 0.3], [2.12, 2.18], [z - 0.05, z + 0.05], bulb(2.6), '')
  bag.glow(x, z + 0.2, 3, 0.7)
}
/** A board on legs with something painted on it. */
export function easel(bag: Bag, x: number, z: number, turn: number, wide: number, high: number, draw: () => void) {
  bag.at(x, 0, z, turn, () => {
    for (const u of [-wide / 2 + 0.12, wide / 2 - 0.12]) bag.rod([u, 0, -0.08], [u, 0.7 + high, -0.08], 0.06, 0.06, TIMBER, 5)
    bag.box([-wide / 2, wide / 2], [0.7, 0.7 + high], [-0.05, 0], plain('#f0e6da'), '')
    draw()
  })
}
/** Notes pinned up in rows, or panes, or doors: a grid of small oblongs against the front. */
export function grid(bag: Bag, body: Body, [s, y]: readonly [number, number], [across, up]: readonly [number, number], [wide, high]: readonly [number, number], hexes: readonly string[], out = 0.14) {
  const side = face(body)
  for (let i = 0; i < across; i++) for (let k = 0; k < up; k++) {
    const [a, b] = [s * body.wide + (i - across / 2) * wide * 1.25, y + k * high * 1.25]
    bag.quad(side.at(a, b, out), side.at(a + wide, b, out), side.at(a + wide, b + high, out), side.at(a, b + high, out), plain(hexes[(i + k * 3) % hexes.length]))
  }
}
/** A cake as tall as a person, for a sign. */
export function cake(bag: Bag, x: number, y: number, z: number, big = 1) {
  bag.at(x, y, z, 0, () => {
    const [cream, sponge, jam] = [plain('#f6e9e4'), plain('#d9a86a'), plain('#c8485a')]
    bag.lathe(0, 0, [[1, 0], [1.05, 0.08], [0.2, 0.1]], PALE, 16)
    for (const [i, [q, h]] of [[0.86, 0.12], [0.62, 0.92]].entries()) {
      bag.lathe(0, 0, [[q, h], [q, h + 0.3]], sponge, 14)
      bag.lathe(0, 0, [[q + 0.03, h + 0.3], [q + 0.03, h + 0.4]], jam, 14)
      bag.lathe(0, 0, [[q, h + 0.4], [q, h + 0.66], [q - 0.06, h + 0.76], [0, h + 0.78]], cream, 14)
      for (let k = 0; k < 7 - i * 2; k++) { const a = (k / (7 - i * 2)) * 6.283; bag.blob([Math.sin(a) * (q - 0.14), h + 0.84, Math.cos(a) * (q - 0.14)], [0.1, 0.1, 0.1], jam, undefined, 0, 1) }
    }
  }, big)
}
export function teapot(bag: Bag, x: number, y: number, z: number, big = 1) {
  bag.at(x, y, z, 0, () => {
    for (let i = 0; i < 4; i++) bag.lathe(0, 0, [[0.62 + Math.sin((i / 4) * 3) * 0.3, i * 0.26], [0.62 + Math.sin(((i + 1) / 4) * 3) * 0.3, (i + 1) * 0.26]], ink(K.cloth, i % 2 ? '#efe0d0' : '#b8586a', 0.14, 0), 14)
    bag.lathe(0, 0, [[0.62, 1.02], [0.35, 1.18], [0.1, 1.24], [0.14, 1.4], [0, 1.46]], plain('#efe4e2'), 12)
    bag.rod([0.8, 0.45, 0], [1.35, 1.05, 0], 0.17, 0.09, plain('#efe4e2'), 7)
    for (const [a, b] of [[[-0.8, 0.85], [-1.25, 0.8]], [[-1.25, 0.8], [-1.2, 0.35]], [[-1.2, 0.35], [-0.78, 0.25]]]) bag.rod([a[0], a[1], 0], [b[0], b[1], 0], 0.07, 0.07, plain('#efe4e2'), 5)
  }, big)
}
export function hat(bag: Bag, x: number, y: number, z: number, big: number, band: string) {
  bag.at(x, y, z, 0, () => {
    bag.lathe(0, 0, [[0.55, 0.02], [1.15, 0.12], [1.18, 0.2], [0.68, 0.14]], plain('#4a3a5f'), 18)
    bag.lathe(0, 0, [[0.67, 0.14], [0.66, 0.38]], plain(band), 18)
    bag.lathe(0, 0, [[0.65, 0.38], [0.7, 1.05], [0.6, 1.16], [0, 1.1]], plain('#4a3a5f'), 18)
  }, big)
}
/** A wall that is being seen to: walkways up its side, and clean sheets between them, rolled to different heights so that its windows still look out. */
export function sheeting(bag: Bag, body: Body, colour: string) {
  const [x, z] = [body.x + body.wide / 2 + 0.55, body.front - 0.3]
  const [long, top] = [body.deep - 0.6, body.eaves - 0.2]
  const strips = 4
  for (let n = 0; n <= strips; n++) bag.rod([x + 0.06, 0, z - (long * n) / strips], [x + 0.06, top + 0.7, z - (long * n) / strips], 0.06, 0.06, plain('#8a7f92'))
  for (let y = 2.9; y < top; y += 2.9) bag.box([x - 0.5, x + 0.1], [y - 0.1, y], [z - long, z], ink(K.boards, '#a58478', 0.3), '')
  for (let n = 0; n < strips; n += 2) {
    const [a, b] = [z - (long * (n + 0.08)) / strips, z - (long * (n + 0.92)) / strips]
    const low = n ? top * 0.42 : top * 0.18
    bag.quad([x, low, a], [x, low, b], [x, top, b], [x, top, a], ink(K.cloth, '#dfd3df', 0.55, 0.05), [[0, 0], [a - b, 0], [a - b, 1], [0, 1]])
    bag.rod([x, low, a], [x, low, b], 0.14, 0.14, plain('#efe4e2'), 6)
  }
  bag.box([x - 0.05, x + 0.05], [top, top + 0.35], [z - long, z], plain(colour), '')
}
export function pots(bag: Bag, r: Dice, x0: number, x1: number, z: number, count: number, y = 0) {
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / count
    bag.lathe(x, z, [[0.13, 0], [0.18, 0.3], [0, 0.28]], POT, 7, 0, y)
    bag.blob([x, y + 0.46, z], [0.24, 0.24, 0.24], ink(K.leaf, i % 2 ? '#7a9a58' : '#5f8a58'), r, 0.2, 0)
    if (i % 3) bag.blob([x, y + 0.62, z + 0.08], [0.13, 0.1, 0.13], plain(BLOOMS[i % BLOOMS.length]), undefined, 0, 0)
  }
}
