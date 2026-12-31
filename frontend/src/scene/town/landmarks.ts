// What stood here first, and still gives the town its outline. Each has its front along z = 0 and stands behind it, x from side to side.
import type { Bag, Point } from './kit/bag'
import type { Dice } from './kit/dice'
import { COPPER, DARK, IRON, K, OPENING, PALE, bulb, ink, tint } from './kit/inks'
import { arcade, battlements, clock, fourFaces, hall, pane, tower } from './kit/masonry'
import { sidesOf, slab } from './kit/openings'
import { house } from './kit/house'
import { flag, person } from './kit/things'
import type { Style } from './styles'

export interface Site { r: Dice; style: Style; colour: string; wide: number; deep: number; foot: number }
type Draw = (bag: Bag, site: Site) => void

const middle = (draw: Draw): Draw => (bag, site) => bag.at(0, 0, -site.deep / 2, 0, () => draw(bag, site))
const round = (a: number, out: number, y: number): Point => [Math.sin(a) * out, y, Math.cos(a) * out]

export const LANDMARKS: Record<string, Draw> = {
  lighthouse: middle((bag, { r, foot }) => {
    const tall = 15.5
    const [white, band] = [ink(K.plaster, '#f2e8e4', 0, 0, 3), ink(K.plaster, r.pick(['#b8483c', '#45536f']), 0, 0, 2)]
    const banded = r.chance(0.7)
    const out = (y: number) => 2.7 - 1.25 * (y / tall) ** 0.8
    bag.as('walls', () => {
      bag.lathe(0, 0, [[3.5, -foot], [3.5, 0.9], [3, 0.9]], ink(K.stone, '#a08f98'), 14)
      for (let i = 0; i < 7; i++) bag.lathe(0, 0, [[out((tall * i) / 7), 0.9 + (tall * i) / 7], [out((tall * (i + 1)) / 7), 0.9 + (tall * (i + 1)) / 7]], banded && i % 2 ? band : white, 18)
    })
    const T = tall + 0.9
    bag.lathe(0, 0, [[1.45, T - 0.5], [2.3, T], [2.3, T + 0.2], [0, T + 0.2]], PALE, 16)
    for (let i = 0; i < 12; i++) {
      const [a, c] = [(i / 12) * 6.2832, ((i + 1) / 12) * 6.2832]
      bag.rod(round(a, 2.2, T + 0.2), round(a, 2.2, T + 1.15), 0.04, 0.04, IRON, 3)
      bag.rod(round(a, 2.2, T + 1.12), round(c, 2.2, T + 1.12), 0.04, 0.04, IRON, 3)
    }
    bag.lathe(0, 0, [[1.15, T + 0.2], [1.15, T + 0.7]], white, 12)
    bag.lathe(0, 0, [[1.1, T + 0.7], [1.1, T + 2.3]], bulb(5), 12)
    bag.as('roof', () => bag.lathe(0, 0, [[1.5, T + 2.3], [1.35, T + 2.6], [0.75, T + 3.3], [0.15, T + 3.7], [0.12, T + 4.6], [0, T + 4.7]], banded ? band : DARK, 12))
    for (const y of [4.5, 9.5, 13]) pane(bag, (u, v) => [u, y + v, out(y) + 0.1 - v * 0.05], 0.7, 1.1, OPENING.small, '#efe4e2', y)
    pane(bag, (u, v) => [u, 0.9 + v, out(0) + 0.05], 1.1, 2.2, OPENING.plainDoor, '#5d4a58', 10)
    bag.shadeRound(0, 0, 2.3, tall + 3)
    bag.glow(0, 0, 11, 0.9)
  }),
  church(bag, { r, style, wide, foot }) {
    const wall = r.chance(0.6) ? ink(K.stone, r.pick(['#b3a1a2', '#c2a98f', '#a7989f'])) : ink(K.plaster, '#efe4da', 0, 0, 3)
    const roof = style.roof(r)
    const side = r.chance(0.5) ? -1 : 1
    const [half, long] = [Math.min(3.2, wide * 0.29), 10]
    const cx = -side * (wide / 2 - half - 0.4)
    bag.at(cx, 0, 0, 0, () => {
      const { sides } = hall(bag, { x0: -half, x1: half, z0: -long, z1: 0, high: 5.4, wall, roof, foot, pitch: 1.15 })
      for (const face of [sides.left, sides.right]) for (let i = 0; i < 3; i++) {
        pane(bag, (u, v) => face.at((long * (i + 0.5)) / 3 + u, 1.5 + v, 0.07), 1.1, 2.9, OPENING.arched, '#cbbcc0', i + half)
        slab(bag, face, (long * i) / 3 - 0.25, (long * i) / 3 + 0.25, -foot, 3.8, 0, 0.6, tint(wall, 0.94))
      }
      pane(bag, (u, v) => [u, 4.9 + v, 0.08], 2, 2, OPENING.round, '#cbbcc0', 8)
      pane(bag, (u, v) => [u, v, 0.08], 1.7, 3, OPENING.arched, '#7a5148', 30)
    })
    const kind = r.pick(['spire', 'spire', 'dome'] as const)
    tower(bag, side * (wide / 2 - 2.4), -3.2, 2.1, kind === 'spire' ? 10.5 : 13, wall, { cap: kind === 'dome' ? COPPER : tint(roof, 0.95), capKind: kind, foot })
    bag.glow(cx, 1.4, 6, 0.8)
  },
  windmill: middle((bag, { r, colour, foot }) => {
    const base = r.chance(0.5) ? ink(K.brick, '#a2614f') : ink(K.plaster, '#efe4da', 0, 0, 4)
    bag.as('walls', () => {
      bag.lathe(0, 0, [[4.1, -foot], [3.9, 4.2]], base, 8, Math.PI / 8)
      bag.lathe(0, 0, [[3.5, 4.2], [2.2, 11.4]], ink(K.boards, r.pick(['#7a5d5c', '#efe4da', '#8a6f5c']), 0.28), 8, Math.PI / 8)
    })
    const T = 11.4
    bag.lathe(0, 0, [[3.9, 4], [4.7, 4.1], [4.7, 4.3], [3.5, 4.3]], ink(K.boards, '#a58478', 0.3, 1), 16)
    for (let i = 0; i < 16; i++) {
      const [a, c] = [(i / 16) * 6.2832, ((i + 1) / 16) * 6.2832]
      bag.rod(round(a, 4.6, 4.3), round(a, 4.6, 5.3), 0.05, 0.05, PALE, 3)
      bag.rod(round(a, 4.6, 5.3), round(c, 4.6, 5.3), 0.05, 0.05, PALE, 3)
    }
    bag.as('roof', () => bag.lathe(0, 0, [[2.6, T - 0.1], [2.65, T + 0.3], [2.2, T + 1.7], [1.2, T + 2.6], [0, T + 2.9]], r.chance(0.5) ? ink(K.boards, '#6c5260', 0.3, 1) : COPPER, 10))
    bag.rod([0, T + 1, 1.6], [0, T + 1.3, 3.5], 0.24, 0.2, DARK, 6)
    const turn = r.between(0.3, 1.2)
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 2
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const at = (along: number, across: number, out = 0): Point => [c * along - s * across, T + 1.25 + s * along + c * across, 3.35 + out]
      bag.rod(at(0, 0), at(8, 0), 0.16, 0.09, PALE, 4)
      bag.quad(at(1.4, 0.05, 0.03), at(7.9, 0.05, 0.03), at(7.9, 1.6, 0.18), at(1.4, 1.6, 0.18), i % 2 ? ink(K.cloth, '#efe0d6', 0, 0.05) : ink(K.cloth, colour, 0, 0.07))
      if (bag.shows(0.2)) for (let k = 0; k < 7; k++) bag.rod(at(1.5 + k * 1.04, -0.1, 0.1), at(1.5 + k * 1.04, 1.65, 0.22), 0.04, 0.04, PALE, 3)
    }
    fourFaces(3.72, (p, i) => { pane(bag, (u, v) => p(u, 1.4 + v), 1, 1.4, OPENING.casement, '#efe4e2', i + 5) })
    pane(bag, (u, v) => [u, v, 3.95], 1.4, 2.4, OPENING.plainDoor, '#5d4a58')
    pane(bag, (u, v) => [u, 7 + v, 3.02 - v * 0.18], 0.9, 1.2, OPENING.small, '#efe4e2', 9)
    bag.shadeRound(0, 0, 3.6, 8)
    bag.shadeRound(0, 0, 2.4, T + 2)
    bag.glow(0, 4.6, 6, 0.8)
  }),
  hall(bag, { r, style, wide, deep, foot }) {
    const [half, back] = [Math.min(5.5, wide / 2), Math.min(7.4, deep)]
    const wall = r.pick([ink(K.stone, '#c2a98f'), ink(K.brick, '#a9604f'), ink(K.plaster, '#ead9c4', 0, 0, 6)])
    const [stone, roof, G, H] = [ink(K.stone, '#cbbab6'), style.roof(r), 3.9, 7.4]
    const sides = sidesOf(-half, half, -back, 0)
    bag.as('walls', () => {
      bag.box([-half, half], [-foot, 0.3], [-back, 0], stone, 'b')
      for (const side of Object.values(sides)) {
        const n = side.long > 9 ? 4 : 3
        arcade(bag, side, n, G, wall, stone)
        bag.quad(side.at(0, G), side.at(side.long, G), side.at(side.long, H), side.at(0, H), { ...wall, info: [side.long / n, 3.4, 5, OPENING.arched + 16] }, [[0, 0], [side.long, 0], [side.long, H - G], [0, H - G]])
        for (const y of [G, H]) slab(bag, side, -0.2, side.long + 0.2, y - 0.14, y + 0.14, 0, 0.22, PALE)
      }
      bag.quad([-half, G - 0.1, -back], [half, G - 0.1, -back], [half, G - 0.1, 0], [-half, G - 0.1, 0], ink(K.plaster, '#c9ad93'))
    })
    for (const x of [-half * 0.5, 0, half * 0.5]) bag.blob([x, G - 0.7, -back / 2], [0.24, 0.24, 0.24], bulb(3), undefined, 0, 0)
    const { top } = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: H, wall, roof, foot: -H, gable: 'hip', pitch: 0.75 })
    const t = 1.35
    bag.box([-t, t], [H + 0.8, top + 2.9], [-back / 2 - t, -back / 2 + t], wall, 'tb')
    bag.box([-t - 0.2, t + 0.2], [top + 2.8, top + 3.05], [-back / 2 - t - 0.2, -back / 2 + t + 0.2], PALE, '')
    bag.at(0, 0, -back / 2, 0, () => {
      fourFaces(t, (p) => clock(bag, (u, v) => p(u, top + 1.6 + v), 1.05))
      bag.lathe(0, 0, [[0.85, top + 3.05], [0.85, top + 4.4]], bulb(1.5, '#ffcf94'), 6)
      for (let i = 0; i < 6; i++) bag.rod(round((i / 6) * 6.2832, 0.9, top + 3), round((i / 6) * 6.2832, 0.9, top + 4.4), 0.1, 0.1, PALE, 4)
      bag.as('roof', () => bag.lathe(0, 0, [[1.3, top + 4.4], [1.1, top + 5.2], [0.5, top + 5.9], [0.12, top + 6.3], [0.05, top + 7.6], [0, top + 7.6]], COPPER, 10))
      bag.shade(-t, t, -t, t, top + 4)
    })
    bag.glow(0, -back / 2, 10, 1)
    bag.glow(0, 1, 7, 0.6)
  },
  bandstand: middle((bag, { colour, foot }) => {
    const [n, R] = [8, 3.1]
    bag.as('walls', () => bag.lathe(0, 0, [[3.7, -foot], [3.7, 0.35], [3.3, 0.35], [3.3, 0.8], [0, 0.8]], ink(K.stone, '#cbbab6'), n, Math.PI / 8))
    for (let i = 0; i < n; i++) {
      const [a, c] = [((i + 0.5) / n) * 6.2832, ((i + 1.5) / n) * 6.2832]
      bag.rod(round(a, R, 0.8), round(a, R, 3.6), 0.1, 0.09, PALE, 5)
      bag.rod(round(a, R, 3.45), round(c, R, 3.45), 0.12, 0.12, PALE, 4)
      if (i === n - 1) continue
      bag.rod(round(a, R, 1.7), round(c, R, 1.7), 0.06, 0.06, PALE, 3)
      if (bag.shows(0.1)) for (let k = 1; k < 5; k++) bag.rod(round(a + ((c - a) * k) / 5, R * 0.97, 0.8), round(a + ((c - a) * k) / 5, R * 0.97, 1.7), 0.03, 0.03, PALE, 3)
    }
    bag.as('roof', () => bag.lathe(0, 0, [[3.7, 3.5], [3.3, 3.85], [2, 4.7], [1, 5.6], [0.5, 6.4], [0.12, 6.6], [0.05, 7.6], [0, 7.6]], COPPER, n * 2))
    bag.lathe(0, 0, [[3.72, 3.25], [3.74, 3.52]], ink(K.cloth, colour, 0.7, 0.12), 16)
    bag.blob([0, 3, 0], [0.34, 0.34, 0.34], bulb(3), undefined, 0, 0)
    for (let i = 0; i < 4; i++) person(bag, Math.sin(i * 1.6) * 1.7, Math.cos(i * 1.6) * 1.7, colour, i * 1.6, 0.8)
    bag.shadeRound(0, 0, 3.6, 5)
    bag.glow(0, 0, 10, 1)
  }),
  glasshouse: middle((bag, { r, foot, wide }) => {
    const glass = ink(K.glasshouse, '#efe4e2')
    const [L, q, n] = [wide / 2, 2.1, 8]
    const base = ink(K.brick, r.pick(['#a9604f', '#c2a08c']))
    const at = (i: number, x: number): Point => { const t = (Math.PI * i) / n; return [x, 1.2 + Math.sin(t) * q, -Math.cos(t) * q] }
    bag.as('walls', () => { bag.box([-L, L], [-foot, 1.2], [-q, q], base, 'tb'); bag.lathe(0, 0, [[2.9, -foot], [2.9, 1.2]], base, 16) })
    bag.as('roof', () => {
      for (let i = 0; i < n; i++) {
        bag.quad(at(i + 1, -L), at(i + 1, L), at(i, L), at(i, -L), glass, [[0, i * 0.83 + 0.83], [2 * L, i * 0.83 + 0.83], [2 * L, i * 0.83], [0, i * 0.83]])
        for (const x of [-L, L]) bag.triangle([x, 1.2, 0], at(i, x), at(i + 1, x), glass)
      }
      bag.lathe(0, 0, [[2.9, 1.2], [2.9, 3.8]], glass, 16)
      bag.lathe(0, 0, [[2.8, 4], [2.5, 5.2], [1.75, 6.2], [0.8, 6.8]], glass, 16)
    })
    bag.lathe(0, 0, [[3, 3.7], [3.08, 3.9], [2.8, 4.05]], PALE, 16)
    bag.lathe(0, 0, [[0.9, 6.7], [0.9, 7.4], [1.05, 7.45], [0.1, 8.1], [0.04, 9], [0, 9]], PALE, 10)
    pane(bag, (u, v) => [u, 0.05 + v, 3], 1.6, 2.6, OPENING.arched, '#efe4e2', 3)
    bag.shade(-L, L, -q, q, 3)
    bag.shadeRound(0, 0, 2.9, 6)
    bag.glow(0, 0, 12, 1)
  }),
  keep: middle((bag, { r, colour, style, foot }) => {
    const by = ink(K.stone, r.pick(['#b3a1a2', '#a08f98', '#bda58f']))
    const [H, a] = [10.4, 3.5]
    bag.as('walls', () => {
      bag.box([-a, a], [-foot, H], [-a, a], by, 'b', ink(K.stone, '#8d7e88'))
      battlements(bag, -a, a, -a, a, H, by)
      bag.lathe(-a, a, [[2.1, -foot], [1.9, H + 2], [2.25, H + 2.4], [2.25, H + 3.2]], by, 14)
    })
    bag.box([-a - 0.2, a + 0.2], [H - 0.5, H - 0.2], [-a - 0.2, a + 0.2], tint(by, 1.15), '')
    bag.as('roof', () => bag.lathe(-a, a, [[2.55, H + 3.1], [0.05, H + 7.6]], style.roof(r), 14))
    fourFaces(a, (p, i) => { for (const [u, y] of [[1.5, 2.2], [1.5, 6.4], [-1.2, 6.4]]) pane(bag, (q, v) => p(u + q, y + v, 0.07), 0.95, 1.9, OPENING.arched, '#8d7c86', i * 3 + y + u) })
    pane(bag, (u, v) => [0.4 + u, v, a + 0.1], 1.8, 2.9, OPENING.arched, '#7a5148', 31)
    bag.rod([a - 0.6, H, -a + 0.6], [a - 0.6, H + 6, -a + 0.6], 0.1, 0.06, PALE, 5)
    flag(bag, a - 0.6, H + 5.9, -a + 0.6, colour, 3, 1.7)
    bag.shade(-a, a, -a, a, H)
    bag.shadeRound(-a, a, 2.2, H + 4)
    bag.glow(0.4, a + 1.6, 7, 0.9)
  }),
  campanile(bag, { r, style, wide, foot }) {
    const wall = r.chance(0.5) ? ink(K.brick, '#b3705c') : ink(K.plaster, '#e6c49a', 0, 0, 3)
    const side = r.chance(0.5) ? 1 : -1
    tower(bag, side * (wide / 2 - 2), -2.6, 1.7, 16, wall, { cap: style.roof(r), capKind: 'pyramid', foot })
    bag.at(-side * 1.9, 0, 0, 0, () => {
      house(bag, { ...style.house(r), wide: wide - 4.4, deep: 8.4, floors: 1, storey: 5, wall: ink(K.plaster, '#ecdcc8', 0, 0, 5), form: 'gable', pitch: 0.75, foot, party: [false, false], windows: OPENING.arched, every: 2.6, chimneys: false, boxes: 0, bays: false, dormers: 0, balcony: false }, r)
      pane(bag, (u, v) => [u, 3.5 + v, 0.08], 1.5, 1.5, OPENING.round, '#cbbcc0', 8)
    })
    bag.glow(0, 1.5, 6, 0.7)
  },
  crane: middle((bag, { colour, foot }) => {
    const wood = ink(K.boards, '#6d5460', 0.3)
    bag.as('walls', () => { bag.lathe(0, 0, [[3, -foot], [2.9, 3.2]], ink(K.stone, '#a08f98'), 10); bag.lathe(0, 0, [[3.1, 3.2], [2.5, 8.2]], wood, 10) })
    bag.as('roof', () => bag.lathe(0, 0, [[3.2, 8], [1.4, 10.6], [0.05, 12.8]], ink(K.slate, '#5a5168'), 10))
    bag.rod([0, 7.6, 1.6], [0, 13, 8], 0.34, 0.2, wood, 6)
    bag.rod([0, 10.5, 1], [0, 12.8, 7.7], 0.09, 0.09, IRON)
    bag.rod([0, 12.8, 7.8], [0, 4.4, 7.8], 0.05, 0.05, IRON, 3)
    bag.box([-0.75, 0.75], [3.2, 4.4], [7.1, 8.5], ink(K.boards, colour, 0.3), '')
    for (const a of [0.8, 2.4, 4.1]) pane(bag, (u, v) => [Math.sin(a) * 2.98 + Math.cos(a) * u, 1 + v, Math.cos(a) * 2.98 - Math.sin(a) * u], 0.9, 1.3, OPENING.small, '#efe4e2', a)
    for (const a of [0.5, 2, 3.6, 5.2]) pane(bag, (u, v) => [Math.sin(a) * 2.75 + Math.cos(a) * u, 5.4 + v, Math.cos(a) * 2.75 - Math.sin(a) * u], 0.8, 1.2, OPENING.small, '#efe4e2', a * 3)
    pane(bag, (u, v) => [u, v, 3.02], 1.5, 2.3, OPENING.plainDoor, '#5d4a58')
    bag.shadeRound(0, 0, 3, 9)
    bag.glow(0, 4, 6, 0.8)
  }),
}
/** What stands in when a name is not known here. */
export const landmark = (name: string): Draw => (Object.hasOwn(LANDMARKS, name) ? LANDMARKS[name] : LANDMARKS.hall)
