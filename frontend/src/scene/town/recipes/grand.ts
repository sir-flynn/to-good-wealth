// The thirteen that are like nothing else in the game.
import type { Point } from '../kit/bag'
import { boat } from '../kit/boats'
import { house } from '../kit/house'
import { BLOOMS, COPPER, GILT, IRON, K, OPENING, PALE, STONE, TIMBER, WOOD, bulb, ink, plain } from '../kit/inks'
import { arcade, clock, column, dome, hall, pane, steps, tower } from '../kit/masonry'
import { opening, pot, sidesOf, slab } from '../kit/openings'
import { chimney, slope } from '../kit/roofs'
import { awning, sign } from '../kit/shop'
import { bench, car, crates, flagpole, lampPost, person, table } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import { garden } from './yard'
import { home, wallOf, type Draw, type Stand } from './stand'

const patchOf = ({ r, style }: Stand, x0: number, x1: number, z0: number, z1: number) => ({ x0, x1, z0, z1, r, style })
const SLATE = ink(K.slate, '#5a5168')
const dim = ({ building }: Stand) => (building.runDown ? 128 : 0)

export const station: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#c0937a') })
  const [half, z] = [wide / 2 - 0.3, -4.2]
  let top = 0
  bag.at(0, 0, z, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -Math.min(5, deep + z - 0.4), z1: 0, high: 4.6, wall, roof: SLATE, foot, gable: 'side', pitch: 0.75, info: [half * 2 / 5, 4, 4, OPENING.arched + 16 + dim(stand)] })
    top = made.top
    for (const s of [-1, 1]) hall(bag, { x0: s * half * 0.62 - 1.5, x1: s * half * 0.62 + 1.5, z0: -4, z1: 0.35, high: 5.4, wall, roof: SLATE, foot, pitch: 1.1, info: [3, 4.4, s + 6, OPENING.arched + 16] })
    opening(bag, made.sides.front, half, 0.02, 1.5, 2.8, OPENING.door, colour, 0.1)
    bag.box([-1.2, 1.2], [top - 1.4, top + 1.6], [-3, -1.8], wall, 'b')
    clock(bag, (u, v) => [u, top + 0.4 + v, -1.76], 0.95)
    bag.as('roof', () => bag.lathe(0, -2.4, [[1.9, top + 1.6], [0.1, top + 3.6]], COPPER, 4, Math.PI / 4))
  })
  // a canopy on iron columns, over the platform
  const edge = -1.5
  bag.box([-wide / 2, wide / 2], [-0.4, 0.42], [z, edge], STONE)
  for (let x = -half + 0.6; x <= half; x += (half * 2 - 1.2) / 3) column(bag, x, edge - 0.5, 0.4, 3.3, 0.11, plain('#3f6b63'))
  bag.quad([-half, 3.3, edge + 0.1], [half, 3.3, edge + 0.1], [half, 3.9, z], [-half, 3.9, z], ink(K.glasshouse, '#efe4e2'))
  for (let x = -half; x < half - 0.1; x += 0.5) bag.triangle([x, 3.32, edge + 0.12], [x + 0.25, 3, edge + 0.12], [x + 0.5, 3.32, edge + 0.12], PALE)
  sign(bag, { long: 4, at: (s, y, out = 0) => [-half + 0.8 + s, y, edge - 0.4 + out] }, 1.6, 2.4, 2.9, 0.6, 'STATION', colour, 0)
  for (const x of [-0.72, 0.72]) bag.rod([-wide / 2, 0.08, -0.5 + x * 0.6], [wide / 2, 0.08, -0.5 + x * 0.6], 0.06, 0.06, plain('#8d8494'), 4)
  for (let x = -wide / 2 + 0.3; x < wide / 2; x += 0.75) bag.box([x - 0.13, x + 0.13], [0, 0.07], [-1.2, 0.2], TIMBER)
  for (const x of [-half * 0.75, -0.3, half * 0.7]) bag.at(x, 0.42, edge - 0.9, 0, () => pot(bag, 0, 0, r.pick(BLOOMS), 1.2))
  bag.at(2.2, 0.42, z + 0.6, 0, () => { bench(bag, 0, 0); person(bag, 1.4, 0.3, '#c98a6a', 0.4) })
  bag.glow(0, -2, 9, 1)
  bag.glow(-half * 0.6, -1, 5, 0.7)
  return { x: 0, front: z, wide: half * 2, deep: 5, eaves: 4.6, top: top + 3.6 }
}

export const cinema: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const wall = wallOf(stand, { wall: ink(K.plaster, '#efd9c0') })
  const [half, back] = [Math.min(4.7, wide / 2 - 0.2), Math.min(deep, 9)]
  const n = 10
  const curve = (i: number, out = 0): [number, number] => { const a = -1.15 + (2.3 * i) / n; return [Math.sin(a) * (half / 0.913 + out), -2.8 + (Math.cos(a) - 0.4) * 4.2 + out * Math.cos(a)] }
  hall(bag, { x0: -half, x1: half, z0: -back, z1: -2.6, high: 6.4, wall: ink(K.brick, '#b57f6c'), roof: SLATE, foot, gable: 'front', pitch: 0.35 })
  const drum = (y0: number, y1: number, out: number, by = wall, info?: readonly [number, number, number, number]) => {
    for (let i = 0; i < n; i++) {
      const [[a, b], [c, d]] = [curve(i, out), curve(i + 1, out)]
      const long = Math.hypot(c - a, d - b)
      bag.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], info ? { ...by, info } : by, [[i * long, y0], [(i + 1) * long, y0], [(i + 1) * long, y1], [i * long, y1]])
    }
  }
  const lid = (y: number, out: number, by = PALE) => { for (let i = 0; i < n; i++) { const [[a, b], [c, d]] = [curve(i, out), curve(i + 1, out)]; bag.triangle([a, y, b], [c, y, d], [0, y, -3], by) } }
  bag.as('walls', () => { drum(-foot, 7.4, 0); lid(7.4, 0, COPPER) })
  drum(0.3, 2.5, 0.06, ink(K.window, '#efe4e2', 1, 2.2, 3, OPENING.shop))
  for (const y of [4.4, 5.4, 6.4]) drum(y, y + 0.22, 0.12, plain('#8a4f48'))
  for (const [x, big] of [[-1.5, 0.7], [0, 0.7], [1.5, 0.7]]) pane(bag, (u, v) => { const [px, pz] = curve(5 + x * 1.1, 0.12); return [px + u, 5 + v, pz] }, big, 1.6, OPENING.arched, '#efe4e2', x + 5)
  // a tall fin with the name on it, and a lit canopy with skis on top
  bag.box([-0.28, 0.28], [3.4, 11.6], [-0.6, 0.75], plain(colour), 'b')
  for (const y of [4.4, 5.6, 6.8, 8, 9.2, 10.4]) for (const s of [-1, 1]) bag.box([s * 0.3 - 0.03, s * 0.3 + 0.03], [y, y + 0.5], [-0.3, 0.45], bulb(2.6), '')
  bag.lathe(0, 0.1, [[0.5, 11.6], [0.34, 12.2], [0, 12.9]], GILT, 8)
  drum(2.9, 3.7, 1.5, plain('#3a2d44'))
  lid(3.7, 1.5)
  drum(2.86, 2.98, 1.52, bulb(2.2))
  sign(bag, { long: 4.4, at: (s, y, out = 0) => [-2.2 + s, y, curve(5, 1.5)[1] + out] }, 2.2, 3, 3.9, 0.62, 'STORAGE', colour, 0.12)
  for (const x of [-1.9, -1.6, 1.4, 1.7]) bag.box([x - 0.06, x + 0.06], [3.7, 5.9], [0.7, 0.76], plain(r.pick(['#d9a058', '#5f8a9a'])), '')
  bag.glow(0, 2, 9, 1.1)
  if (wide / 2 - half > 1.4) for (const s of [-1, 1]) garden(bag, patchOf(stand, Math.min(s * (half + 0.2), s * (wide / 2 - 0.1)), Math.max(s * (half + 0.2), s * (wide / 2 - 0.1)), -back, -1))
  return { x: 0, front: 0, wide: half * 2, deep: back, eaves: 7.4, top: 8.4 }
}

/** Offices on a deck of brick arches, with buses waiting beneath. */
export const busStationOffices: Draw = (bag, stand) => {
  const { wide, deep, colour, r, taller } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#b98068') })
  const [half, back, G] = [wide / 2, Math.min(deep, 10.4), 5]
  const floors = 2 + Math.min(1, taller)
  const sides = sidesOf(-half, half, -back, 0)
  bag.as('walls', () => { for (const side of Object.values(sides)) arcade(bag, side, side.long > 11 ? 4 : 3, G, wall, STONE, 0.7, 2.7); bag.quad([-half, G - 0.05, -back], [half, G - 0.05, -back], [half, G - 0.05, 0], [-half, G - 0.05, 0], ink(K.plaster, '#c9ad93')) })
  const n = Math.round(wide / 2.5)
  const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: G + floors * 3.1 + 0.4, wall, roof: SLATE, foot: -G, gable: 'hip', pitch: 0.5 })
  for (const side of Object.values(sides)) {
    const m = side.long > 11 ? n : Math.round(side.long / 2.5)
    bag.quad(side.at(0, G, 0.02), side.at(side.long, G, 0.02), side.at(side.long, G + floors * 3.1 + 0.3, 0.02), side.at(0, G + floors * 3.1 + 0.3, 0.02), { ...wall, info: [side.long / m, 3.1, 8, OPENING.office + 16 * floors + dim(stand)] }, [[0, 0], [side.long, 0], [side.long, floors * 3.1 + 0.3], [0, floors * 3.1 + 0.3]])
    for (const y of [G, G + floors * 3.1 + 0.3]) slab(bag, side, -0.1, side.long + 0.1, y - 0.18, y + 0.18, 0, 0.3, PALE)
  }
  sign(bag, sides.front, wide / 2, G + 0.22, 4.4, 0.62, 'BUSES', colour, 0.32)
  tower(bag, 0, -1.6, 1.4, made.top + 2.6, wall, { cap: COPPER, capKind: 'dome', foot: -G, belfry: false })
  bag.paint('setts', [[-half, -back], [half, -back], [half, 2], [-half, 2]])
  for (const [i, x] of [-wide * 0.375, -wide * 0.125, wide * 0.125, wide * 0.375].entries()) {
    if (i !== 2) bag.at(x, 0, -2 - (i % 2) * 0.8, 0, () => {
      const body = plain(i === 1 ? '#efe0cd' : colour)
      bag.box([-1.1, 1.1], [0.35, 1.5], [-5.6, 0], body, '')
      bag.box([-1.1, 1.1], [2.5, 3], [-5.6, 0], body, '')
      bag.box([-1.08, 1.08], [1.5, 2.5], [-5.55, -0.05], bulb(0.9, '#ffcf94'))
      for (const z of [-4.2, -2.8, -1.4]) for (const s of [-1.1, 1.1]) bag.box([s - 0.03, s + 0.03], [1.5, 2.5], [z - 0.08, z + 0.08], body, '')
      for (const s of [-0.75, 0.75]) bag.box([s - 0.14, s + 0.14], [0.7, 0.9], [0, 0.06], bulb(3.4), '')
      for (const z of [-4.4, -1.2]) bag.rod([-1.12, 0.42, z], [1.12, 0.42, z], 0.42, 0.42, plain('#2a2033'), 9)
    })
    bag.glow(x, -0.6, 5, 1)
  }
  person(bag, wide * 0.14, -0.8, '#c98a6a', 0.4)
  person(bag, wide * 0.2, -0.4, '#7a8fa8', -0.6)
  crates(bag, wide * 0.06, -1, r, 2)
  return { x: 0, front: 0, wide, deep: back, eaves: G + floors * 3.1 + 0.4, top: made.top }
}

export const library: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r, taller } = stand
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.stone, '#e0c4a4') })
  const [half, back] = [wide / 2 - 0.3, Math.min(deep - 1.4, 9)]
  const high = 7.6 + Math.min(1, taller) * 2.8
  let top = 0
  bag.at(0, 0, -1.5, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high, wall, roof: SLATE, foot, gable: 'hip', pitch: 0.8 })
    top = made.top
    const n = Math.round(wide / 2.6)
    for (const side of [made.sides.front, made.sides.back]) for (let i = 0; i < n; i++) if (side === made.sides.back || Math.abs(i - (n - 1) / 2) > 0.6) opening(bag, side, (side.long * (i + 0.5)) / n, 1.2, 1.55, 4.7, OPENING.arched, '#efe4e2', 0.08, i * 3)
    for (const side of [made.sides.left, made.sides.right]) for (let i = 0; i < 3; i++) opening(bag, side, (side.long * (i + 0.5)) / 3, 1.2, 1.5, 4.7, OPENING.arched, '#efe4e2', 0.08, i * 7)
    for (const side of Object.values(made.sides)) { for (const y of [0.8, 6.5, high]) slab(bag, side, -0.12, side.long + 0.12, y - 0.15, y + 0.15, 0, 0.26, PALE); if (taller) for (let s = 1.2; s < side.long; s += 2.2) opening(bag, side, s, 7.2, 1, 1.6, OPENING.casement, '#efe4e2') }
    // somebody lives in the roof
    for (let i = 0; i < 4; i++) {
      const x = -half * 0.6 + (half * 1.2 * i) / 3
      bag.box([x - 0.6, x + 0.6], [high + 0.4, high + 1.9], [-2.6, -0.55], wall, 'b', SLATE)
      opening(bag, { long: 1.2, at: (s, y, out = 0) => [x - 0.6 + s, high + 0.5 + y, -0.55 + out] }, 0.6, 0.1, 0.9, 1.15, OPENING.casement, '#efe4e2', 0.05, i * 4)
    }
    chimney(bag, -half * 0.75, -back / 2, high + 1, top + 1, ink(K.brick, '#a97468'))
    chimney(bag, half * 0.75, -back / 2, high + 1, top + 1, ink(K.brick, '#a97468'))
    for (const x of [-1.9, -0.75, 0.75, 1.9]) column(bag, x, 1.1, 0.6, 6, 0.24)
    bag.box([-2.4, 2.4], [6, 6.7], [0, 1.5], PALE, '')
    bag.triangle([-2.5, 6.7, 1.5], [2.5, 6.7, 1.5], [0, 8.1, 1.5], wall)
    slope(bag, [2.6, 6.65, 1.65], [2.6, 6.65, 0], [0, 8.2, 0], [0, 8.2, 1.65], SLATE, PALE, 0.12)
    slope(bag, [-2.6, 6.65, 0], [-2.6, 6.65, 1.65], [0, 8.2, 1.65], [0, 8.2, 0], SLATE, PALE, 0.12)
    sign(bag, { long: 4.4, at: (s, y, out = 0) => [-2.2 + s, y, 1.5 + out] }, 2.2, 6.06, 3.4, 0.56, 'LIBRARY', colour, 0.05)
    opening(bag, made.sides.front, half, 0.6, 1.7, 3.6, OPENING.arched, colour, 0.1)
    bag.box([-2.5, 2.5], [-foot, 0.6], [0, 1.5], STONE)
    steps(bag, -2.2, 2.2, 1.5, 0.6, STONE, 3)
    dome(bag, 0, -back / 2, 1.7, top - 1, COPPER, { drum: 1.2 })
    bag.glow(0, 2, 9, 1)
  })
  for (const s of [-1, 1]) { hedge(bag, Math.min(s * 3, s * half), Math.max(s * 3, s * half), -0.9, -0.4, 0.5, r.pick(BLOOMS)); lampPost(bag, s * 2.9, 0, 0.6, 3) }
  return { x: 0, front: -1.5, wide: half * 2, deep: back, eaves: high, top }
}

export const lighthouse: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const [white, band] = [ink(K.plaster, '#f2e8e4', 0, 0, 3), ink(K.plaster, '#c98a5a', 0, 0, 2)]
  const [cx, cz, tall] = [-wide * 0.16, -4.4, 17]
  const out = (y: number) => 3.1 - 1.15 * (y / tall) ** 0.8
  bag.as('walls', () => { for (let i = 0; i < 8; i++) bag.lathe(cx, cz, [[out((tall * i) / 8), (tall * i) / 8 - (i ? 0 : foot)], [out((tall * (i + 1)) / 8), (tall * (i + 1)) / 8]], i % 2 ? band : white, 18) })
  // eight round rooms, one above another
  for (let i = 0; i < 8; i++) for (const a of [0.1, 0.9, -0.75]) { const [y, q] = [1.4 + i * 1.95, out(1.4 + i * 1.95) + 0.08]; if (y < tall - 1.4 && (i || a !== 0.1)) pane(bag, (u, v) => [cx + Math.sin(a) * q + Math.cos(a) * u, y + v, cz + Math.cos(a) * q - Math.sin(a) * u], 1, 1, OPENING.round, '#efe4e2', i * 3 + a) }
  pane(bag, (u, v) => [cx + u, v, cz + out(0) + 0.07], 1.1, 2.3, OPENING.door, colour, 5)
  bag.lathe(cx, cz, [[1.9, tall - 0.4], [2.9, tall], [2.9, tall + 0.2], [0, tall + 0.2]], PALE, 16)
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; bag.rod([cx + Math.sin(a) * 2.8, tall + 0.2, cz + Math.cos(a) * 2.8], [cx + Math.sin(a) * 2.8, tall + 1.15, cz + Math.cos(a) * 2.8], 0.04, 0.04, IRON, 3) }
  bag.lathe(cx, cz, [[1.5, tall + 0.2], [1.5, tall + 0.8]], white, 12)
  bag.lathe(cx, cz, [[1.4, tall + 0.8], [1.4, tall + 2.7]], bulb(5), 12)
  bag.as('roof', () => bag.lathe(cx, cz, [[1.9, tall + 2.7], [1.6, tall + 3.2], [0.8, tall + 4], [0.15, tall + 4.5], [0, tall + 5.6]], COPPER, 12))
  bag.shadeRound(cx, cz, 2.7, tall + 3)
  // a dining room at its foot, and luggage that is square where the rooms are round
  bag.at(wide / 2 - 3, 0, -1.6, 0, () => { house(bag, { ...stand.style.house(r), wide: 5.6, deep: 5.4, floors: 1, form: 'eaves', wall: white, door: colour, foot, party: [false, stand.party[1]], dormers: 2, boxes: 1, porch: true }, r) })
  for (let i = 0; i < 3; i++) bag.box([cx + 1.4 + i * 0.7, cx + 2 + i * 0.7], [0, 0.5 + (i % 2) * 0.3], [-0.9, -0.5], plain(['#8a5a48', '#5f7a9a', '#d9a058'][i]))
  garden(bag, patchOf(stand, -wide / 2 + 0.1, wide / 2 - 0.1, -deep + 0.1, -8), { open: true })
  hedge(bag, -wide / 2 + 0.2, -wide / 2 + 0.7, -7, -0.6, 0.8)
  table(bag, wide * 0.05, -1.2, plain(colour))
  bag.glow(cx, 0, 10, 1)
  return { x: cx, front: cz + 3, wide: 5, deep: 5, eaves: tall, top: tall + 5.6 }
}

export const mill: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r } = stand
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.brick, r.pick(['#b57f6c', '#a87567'])) })
  const [x0, x1, back] = [-wide / 2 + 2.3, wide / 2 - 2.2, Math.min(deep, 8.6)]
  const floors = 5
  const high = floors * 2.7 + 0.5
  const across = Math.round((x1 - x0) / 1.7)
  const made = hall(bag, { x0, x1, z0: -back, z1: 0, high, wall, roof: SLATE, foot, gable: 'side', pitch: 0.6, info: [(x1 - x0) / across, 2.7, 9, OPENING.sash + 16 * floors + dim(stand)] })
  for (const side of [made.sides.front, made.sides.back]) { slab(bag, side, 0, side.long, high - 0.35, high - 0.05, 0, 0.24, PALE); slab(bag, side, 0, side.long, 2.55, 2.75, 0, 0.12, PALE) }
  opening(bag, made.sides.front, (x1 - x0) / 2, 0.02, 1.9, 2.9, OPENING.arched, colour, 0.1)
  sign(bag, made.sides.front, (x1 - x0) / 2, high + 0.15, 3, 0.7, 'LINEN', colour, 0.42)
  // the lift tower and the great chimney
  bag.box([x0 - 0.1, x0 + 2.4], [-foot, high + 2.4], [-0.3, 0.9], wall, 'b')
  bag.as('roof', () => bag.lathe(x0 + 1.15, 0.3, [[1.8, high + 2.4], [0.1, high + 4.2]], COPPER, 4, Math.PI / 4))
  for (let y = 1; y < high + 1; y += 2.7) pane(bag, (u, v) => [x0 + 1.15 + u, y + v, 0.97], 0.9, 1.6, OPENING.arched, '#efe4e2', y)
  const cx = wide / 2 - 1.1
  bag.lathe(cx, -back + 1.6, [[1.1, -foot], [1.05, 1.6], [0.8, 1.8], [0.55, 19], [0.75, 19.2], [0.72, 20], [0, 19.9]], wall, 12)
  bag.shadeRound(cx, -back + 1.6, 0.8, 18)
  // a wheel in its own water
  const [wx, wy, q] = [-wide / 2 + 1.5, 2.1, 2.3]
  bag.box([wx - 0.9, wx + 0.9], [-0.3, 0.12], [-back + 0.6, -0.4], STONE)
  bag.quad([wx - 0.7, 0.15, -0.6], [wx + 0.7, 0.15, -0.6], [wx + 0.7, 0.15, -back + 0.8], [wx - 0.7, 0.15, -back + 0.8], ink(K.water, '#6d7fa0'))
  for (let i = 0; i < 12; i++) {
    const [a, c] = [(i / 12) * 6.2832, ((i + 1) / 12) * 6.2832]
    const at = (t: number, k: number, x: number): Point => [wx + x, wy + Math.cos(t) * k, -back / 2 + Math.sin(t) * k]
    for (const x of [-0.5, 0.5]) { bag.rod(at(a, q, x), at(c, q, x), 0.09, 0.09, TIMBER); if (i % 2) bag.rod(at(a, 0, x), at(a, q, x), 0.07, 0.07, TIMBER) }
    bag.quad(at(a, q, -0.5), at(a, q, 0.5), at(a, q - 0.55, 0.5), at(a, q - 0.55, -0.5), WOOD)
  }
  bag.glow((x0 + x1) / 2, 1.6, 9, 1)
  tree(bag, cx, 0, -1.4, 'round', 4.6, r)
  return { x: (x0 + x1) / 2, front: 0, wide: x1 - x0, deep: back, eaves: high, top: made.top }
}

export const skiLodge: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const wood = wallOf(stand, { wall: ink(K.boards, '#a5744f', 0.26, 1) })
  const [half, back] = [5, Math.min(deep, 8.4)]
  const x = -wide / 2 + half + 0.4
  let top = 0
  bag.at(x, 0, -0.6, 0, () => {
    bag.as('walls', () => bag.box([-half + 0.2, half - 0.2], [-foot, 2.7], [-back + 0.4, 0], ink(K.stone, '#ab968e'), 'tb'))
    const made = hall(bag, { x0: -half + 0.2, x1: half - 0.2, z0: -back + 0.4, z1: 0, high: 7.4, wall: wood, roof: ink(K.slate, '#6a5a70'), foot: -2.7, pitch: 0.75, over: 1.1, info: [(half * 2 - 0.4) / 4, 2.6, 6, OPENING.casement + 32 + dim(stand)] })
    top = made.top
    opening(bag, made.sides.front, half - 0.2, 0.02, 1.6, 2.5, OPENING.door, colour, 0.1)
    for (const s of [-1, 1]) opening(bag, made.sides.front, half - 0.2 + s * 2.8, 0.4, 2.2, 2, OPENING.cafe, '#efe4e2', 0.08)
    opening(bag, made.sides.front, half - 0.2, 7.6, 1.8, 2, OPENING.arched, '#efe4e2', 0.1)
    // galleries across its front, and snow that has stayed on the roof
    for (const y of [2.8, 5.4]) {
      bag.box([-half + 0.1, half - 0.1], [y - 0.15, y], [0, 1.2], WOOD, '')
      bag.box([-half + 0.1, half - 0.1], [y + 0.85, y + 0.97], [1.1, 1.2], WOOD, '')
      if (bag.shows(0.3)) for (let u = -half + 0.2; u < half; u += 0.32) bag.box([u - 0.05, u + 0.05], [y, y + 0.85], [1.12, 1.18], WOOD, 'tb')
      hedge(bag, -half + 0.4, half - 0.4, 1.2, 1.4, 0, '#d3435a')
    }
    bag.as('roof', () => { for (const s of [-1, 1]) { const at = (u: number, v: number): Point => [s * u, 7.4 + (half - 0.2 - u) * 0.75 + 0.1, v]; const p = [at(half * 0.55, 0.9), at(half * 0.55, -back), at(0, -back), at(0, 0.9)] as [Point, Point, Point, Point]; if (s > 0) bag.quad(...p, plain('#f3eef6')); else bag.quad(p[1], p[0], p[3], p[2], plain('#f3eef6')) } })
    chimney(bag, 2, -back / 2, top - 2, top + 1.4, ink(K.stone, '#ab968e'))
    bag.glow(0, 1.6, 9, 1)
  })
  // the lift: two pylons, a cable and chairs on their way up
  const [lx, low, high] = [wide / 2 - 2, 4.4, 11.5]
  for (const [z, y] of [[-1, low], [-deep + 1, high]]) { bag.rod([lx, 0, z], [lx, y, z], 0.16, 0.12, IRON, 5); bag.box([lx - 0.9, lx + 0.9], [y, y + 0.18], [z - 0.12, z + 0.12], IRON, '') }
  for (const [i, s] of [-0.8, 0.8].entries()) {
    bag.rod([lx + s, low + 0.1, -1], [lx + s, high + 0.1, -deep + 1], 0.04, 0.04, IRON, 3)
    const t = i ? 0.35 : 0.68
    const [y, z] = [low + (high - low) * t, -1 + (-deep + 2) * t]
    bag.rod([lx + s, y, z], [lx + s, y - 1.4, z], 0.04, 0.04, IRON, 3)
    bag.box([lx + s - 0.5, lx + s + 0.5], [y - 1.5, y - 1.4], [z - 0.25, z + 0.25], plain(colour), '')
    bag.box([lx + s - 0.5, lx + s + 0.5], [y - 1.4, y - 0.8], [z - 0.3, z - 0.25], plain(colour), '')
    person(bag, lx + s, z, i ? '#a6483e' : '#5f8a9a', 0, y - 1.95)
  }
  bag.blob([lx, 0, -deep + 1.6], [2, 1.3, 1.8], plain('#f3eef6'), r, 0.12, 1)
  tree(bag, lx - 1, 0, -4.4, 'pine', 6.4, r)
  tree(bag, wide / 2 - 0.8, 0, -5.4, 'pine', 5.2, r)
  return { x, front: -0.6, wide: half * 2, deep: back, eaves: 7.4, top }
}

export const fireStation: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, taller } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#a9604f') })
  const [half, back] = [wide / 2 - 1.8, Math.min(deep, 8.4)]
  const x = -1.7
  const floors = 2 + Math.min(1, taller)
  const high = 4.2 + floors * 2.9
  let top = 0
  bag.at(x, 0, 0, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high, wall, roof: SLATE, foot, gable: 'hip', pitch: 0.6 })
    top = made.top
    const pale = ink(K.stone, '#e3d0bc')
    for (const side of Object.values(made.sides)) {
      const n = Math.round(side.long / 2)
      bag.quad(side.at(0, 4.2, 0.02), side.at(side.long, 4.2, 0.02), side.at(side.long, high - 0.1, 0.02), side.at(0, high - 0.1, 0.02), { ...wall, info: [side.long / n, 2.9, 5, OPENING.arched + 16 * floors + dim(stand)] }, [[0, 0], [side.long, 0], [side.long, high - 4.3], [0, high - 4.3]])
      for (const y of [4.1, high]) slab(bag, side, -0.1, side.long + 0.1, y - 0.15, y + 0.15, 0, 0.26, pale)
    }
    for (let i = 0; i < 3; i++) {
      const s = (half * 2 * (i + 0.5)) / 3
      opening(bag, made.sides.front, s, 0.02, (half * 2) / 3 - 0.7, 3.5, OPENING.arched, '#c0392f', 0.09)
      for (const u of [-1, 1]) slab(bag, made.sides.front, s + u * ((half * 2) / 6 - 0.2) - 0.14, s + u * ((half * 2) / 6 - 0.2) + 0.14, 0, 3.9, 0, 0.2, pale)
      bag.glow(-half + s, 1.2, 4.6, 0.9)
    }
    sign(bag, made.sides.front, half, 4.3, 4.6, 0.62, 'FIRE STATION', colour, 0.28)
    // the pole, in a lit bay from top to bottom
    bag.lathe(half - 1.1, 0.35, [[0.7, 4.4], [0.7, high - 0.5]], ink(K.glasshouse, '#efe4e2'), 8)
    bag.lathe(half - 1.1, 0.35, [[0.12, 4.4], [0.12, high - 0.5]], GILT, 6)
    person(bag, half - 1.1, 0.35, '#c98a6a', 0, 5.4)
  })
  tower(bag, wide / 2 - 1.7, -2, 1.45, high + 5, wall, { cap: COPPER, capKind: 'pyramid', foot, clocks: true })
  bag.box([wide / 2 - 1.9, wide / 2 - 1.5], [3, high + 1], [-0.5, -0.42], plain('#d9c48a'), '')
  flagpole(bag, x - half + 0.6, top - 1.4, -back / 2, 4.6, colour, 1.8)
  if (deep - back > 1.6) garden(bag, patchOf(stand, -wide / 2 + 0.2, wide / 2 - 0.2, -deep + 0.1, -back - 0.3), { open: true })
  return { x, front: 0, wide: half * 2, deep: back, eaves: high, top }
}

/** Cottages on a rock in a pool of their own, with a small ferry. */
export const islet: Draw = (bag, stand) => {
  const { wide, deep, colour, r, style, taller } = stand
  const water = ink(K.water, '#6d7fa0')
  const n = 20
  const [rx, rz, cz] = [wide / 2 - 0.3, deep / 2 - 0.3, -deep / 2]
  const ring = (k: number, y: number, i: number): Point => { const a = (i / n) * 6.2832; return [Math.sin(a) * rx * k, y, cz + Math.cos(a) * rz * k] }
  for (let i = 0; i < n; i++) {
    bag.triangle([0, 0.1, cz], ring(1, 0.1, i), ring(1, 0.1, i + 1), water)
    if (i % 2 || bag.shows(1)) bag.blob(ring(1.01, 0.05, i), [0.75, 0.42, 0.55], ink(K.rock, '#9a8a90'), r, 0.25, 0)
  }
  const [ix, iz] = [-wide * 0.08, cz - 0.6]
  bag.lathe(ix, iz, [[4.5, 0.05], [4.2, 0.55], [3.6, 0.9], [0, 1.05]], ink(K.ground, '#6b8042'), 14)
  bag.at(0, 0.95, 0, 0, () => {
    const put = (x: number, z: number, turn: number, w: number, i: number) => bag.at(x, 0, z, turn, () => { house(bag, { ...style.house(r), wide: w, deep: 3.4, floors: 1 + (i === 1 ? Math.min(2, 1 + taller) : 0), form: i === 1 ? 'gable' : 'eaves', pitch: 1.05, wall: wallOf(stand), door: i ? '#3f6b80' : colour, party: [false, false], foot: 0.8, dormers: 1, bays: false, balcony: false, every: 1.7 }, r) })
    put(ix - 2, iz + 1, 0.35, 3, 0)
    put(ix + 0.9, iz + 0.4, 0, 3.2, 1)
    put(ix + 2.8, iz + 2.2, -0.5, 2.5, 2)
    tree(bag, ix - 1, 0, iz - 2.3, 'pine', 5, r)
    tree(bag, ix + 2.4, 0, iz - 1.6, 'round', 3.6, r)
    bag.glow(ix, iz + 2.4, 6, 0.9)
  })
  bag.at(wide * 0.33, 0.12, cz + rz * 0.35, 2.2, () => boat(bag, 'row', colour, 1, 0))
  person(bag, wide * 0.33, cz + rz * 0.35, '#7a8fa8', 2.2, -0.1)
  for (const [x, z] of [[wide / 2 - 1.2, -1], [ix + 3.6, iz + 3.1]]) { bag.box([x - 0.6, x + 0.6], [0.1, 0.5], [z - 0.8, z + 0.8], WOOD, ''); lampPost(bag, x + 0.45, 0.4, z + 0.6, 2.4) }
  return { x: ix + 0.9, front: iz + 0.4, wide: 3.2, deep: 3.4, eaves: 6, top: 8 }
}

/** A railway on arches, with a cafe under each and a small train on top. */
export const viaduct: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#b98068') })
  const [half, z0, z1, high] = [wide / 2, -6.2, -1.6, 6.4]
  const n = Math.round(wide / 3.6)
  const sides = sidesOf(-half, half, z0, z1)
  bag.as('walls', () => {
    for (const side of [sides.front, sides.back]) arcade(bag, side, n, high, wall, STONE, 0.6, 2.6)
    for (const side of [sides.left, sides.right]) bag.quad(side.at(0, -foot), side.at(side.long, -foot), side.at(side.long, high), side.at(0, high), wall)
    bag.quad([-half, high, z1], [half, high, z1], [half, high, z0], [-half, high, z0], ink(K.paving, '#8d7e86'))
  })
  for (const side of [sides.front, sides.back]) { slab(bag, side, 0, wide, high - 0.2, high + 0.2, -0.3, 0.3, PALE); slab(bag, side, 0, wide, high + 0.2, high + 0.9, -0.3, 0, wall) }
  const hexes = [colour, '#4f7a63', '#d9a058', '#5f7a9a', '#b8586a']
  const words = ['CAFE 1', 'CAFE 2', 'CAFE 3', 'TEA ROOMS'] as const
  for (let i = 0; i < n; i++) {
    const s = (wide * (i + 0.5)) / n
    opening(bag, sides.front, s, 0.1, wide / n - 1, 3.5, OPENING.arched, hexes[i % 5], -0.5, i * 3)
    opening(bag, sides.front, s, 0.1, wide / n - 1.1, 2.3, OPENING.cafe, '#efe4e2', -0.44, i * 3)
    awning(bag, sides.front, s - wide / n / 2 + 0.6, s + wide / n / 2 - 0.6, 2.95, hexes[i % 5], 1.3)
    sign(bag, sides.front, s, 4.75, 2.1, 0.5, words[i % 4], hexes[i % 5], 0.06)
    table(bag, -half + s, -0.1, plain(hexes[i % 5]))
    bag.glow(-half + s, 0, 5, 1)
  }
  // the train
  for (let i = 0; i < 3; i++) bag.at(-half + 2.6 + i * 3.9, high + 0.1, (z0 + z1) / 2, Math.PI / 2, () => {
    if (i === 2) {
      bag.rod([0, 1, -1.5], [0, 1, 1.5], 0.6, 0.6, plain('#3f6b63'), 10)
      bag.box([-0.75, 0.75], [0.4, 2.3], [-1.7, -0.6], plain('#3f6b63'))
      bag.box([-0.85, 0.85], [2.3, 2.42], [-1.9, -0.4], plain('#2a2033'), '')
      bag.lathe(0, 1.1, [[0.18, 1.5], [0.22, 2.4], [0.3, 2.45]], plain('#2a2033'), 8)
      for (let k = 0; k < 3; k++) bag.blob([0, 2.9 + k * 0.7, 0.9 - k * 0.8], [0.3 + k * 0.16, 0.26 + k * 0.14, 0.3 + k * 0.16], plain('#e2d2da'), r, 0.15, 1)
      bag.blob([0, 1, 1.55], [0.2, 0.2, 0.1], bulb(4), undefined, 0, 0)
    } else {
      bag.box([-0.8, 0.8], [0.4, 1.2], [-1.7, 1.7], plain(i ? '#efe0cd' : colour), '')
      bag.box([-0.78, 0.78], [1.2, 2], [-1.68, 1.68], bulb(1.1, '#ffcf94'))
      for (const z of [-1.6, -0.55, 0.55, 1.6]) bag.box([-0.82, 0.82], [1.2, 2], [z - 0.09, z + 0.09], plain(i ? '#efe0cd' : colour))
      bag.box([-0.9, 0.9], [2, 2.2], [-1.8, 1.8], plain('#5a4152'), '')
    }
    for (const z of [-1.1, 1.1]) bag.rod([-0.84, 0.3, z], [0.84, 0.3, z], 0.3, 0.3, plain('#2a2033'), 8)
  })
  bag.shade(-half, half, z0, z1, high + 1.4)
  garden(bag, patchOf(stand, -half + 0.2, half - 0.2, -deep + 0.1, z0 - 0.3), { open: true })
  return { x: 0, front: z1, wide, deep: z1 - z0, eaves: high, top: high + 1, flat: true }
}

/** A very small airport: glowing machines, a control room and a windsock. */
export const terminal: Draw = (bag, stand) => {
  const { wide, deep, colour, foot } = stand
  const wall = wallOf(stand, { wall: ink(K.plaster, '#efe0cd') })
  const [half, back] = [wide / 2 - 0.3, Math.min(deep, 7.6)]
  const n = 10
  bag.as('walls', () => bag.box([-half, half], [-foot, 3.4], [-back, -0.8], wall, 'tb'))
  // one long curved roof with grass on it
  bag.as('roof', () => {
    for (let i = 0; i < n; i++) {
      const at = (k: number, z: number): Point => { const t = k / n; return [-half - 0.5 + t * (half * 2 + 1), 3.4 + Math.sin(t * Math.PI) * 2.2, z] }
      bag.quad(at(i, 0.4), at(i + 1, 0.4), at(i + 1, -back - 0.4), at(i, -back - 0.4), ink(K.leaf, '#7c9a55', 3, 0))
      for (const z of [0.4, -back - 0.4]) { const [p, q] = [at(i, z), at(i + 1, z)]; const lower = ([x, y, v]: Point): Point => [x, y - 0.35, v]; if (z > 0) bag.quad(lower(p), lower(q), q, p, PALE); else bag.quad(lower(q), lower(p), p, q, PALE) }
      const [p, q] = [at(i, -0.8), at(i + 1, -0.8)]
      bag.quad([Math.max(-half, p[0]), 3.3, -0.8], [Math.min(half, q[0]), 3.3, -0.8], [Math.min(half, q[0]), q[1], -0.8], [Math.max(-half, p[0]), p[1], -0.8], ink(K.glasshouse, '#efe4e2'))
    }
  })
  const across = half * 2 - 3
  bag.quad([-half + 0.5, 0.1, -0.74], [-half + 0.5 + across, 0.1, -0.74], [-half + 0.5 + across, 2.3, -0.74], [-half + 0.5, 2.3, -0.74], ink(K.machines, colour, 1.1, 0, 7), [[0, 0], [across, 0], [across, 2.2], [0, 2.2]])
  opening(bag, sidesOf(-half, half, -back, -0.8).front, half * 2 - 1.3, 0.05, 1.7, 2.6, OPENING.shop, colour, 0.08)
  for (let i = 0; i < 5; i++) column(bag, -half + 0.3 + (i * (half * 2 - 0.6)) / 4, 0.1, 0, 3.5 + Math.sin(((0.5 + i * 2.2) / 10) * Math.PI) * 1.8, 0.13)
  sign(bag, { long: 5, at: (s, y, out = 0) => [-2.5 + s, y, 0.45 + out] }, 2.5, 5.05, 4, 0.7, 'DEPARTURES', colour, 0)
  // the control room
  bag.lathe(half - 1.6, -back + 1.6, [[1, 3], [0.9, 9]], wall, 10)
  bag.lathe(half - 1.6, -back + 1.6, [[1.3, 9], [1.8, 9.3], [2, 10.8]], ink(K.glasshouse, '#efe4e2'), 10)
  bag.as('roof', () => bag.lathe(half - 1.6, -back + 1.6, [[2.25, 10.8], [1.6, 11.4], [0.1, 11.9], [0, 13]], COPPER, 10))
  bag.shadeRound(half - 1.6, -back + 1.6, 1.6, 11)
  bag.rod([-half + 0.4, 0, 1], [-half + 0.4, 4.8, 1], 0.07, 0.06, PALE, 5)
  for (let i = 0; i < 4; i++) bag.rod([-half + 0.4 + i * 0.5, 4.6 - i * 0.04, 1], [-half + 0.9 + i * 0.5, 4.56 - i * 0.04, 1], 0.3 - i * 0.045, 0.255 - i * 0.045, plain(i % 2 ? '#efe4e2' : '#d3435a'), 8)
  bag.shade(-half, half, -back, -0.4, 5)
  bag.glow(-1, 0.6, 9, 1.2)
  bag.glow(half - 1.4, 0.6, 5, 0.9)
  person(bag, -1.6, 0.6, '#7a8fa8', 3)
  person(bag, 1, 1, '#c98a6a', 2.7)
  bag.box([1.4, 1.9], [0, 0.6], [0.8, 1.1], plain('#5f7a9a'))
  if (deep - back > 2) garden(bag, patchOf(stand, -half + 0.2, half - 0.2, -deep + 0.1, -back - 0.6), { open: true })
  return { x: 0, front: -0.8, wide: half * 2, deep: back - 0.8, eaves: 3.4, top: 5.6 }
}

/** Tall brick gables side by side, with loading doors one above another and a hoist over each. */
export const dockWarehouse: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r, taller } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, r.pick(['#a87567', '#b57f6c'])) })
  const [n, back] = [3, Math.min(deep, 9)]
  const each = wide / n
  const floors = 3 + Math.min(1, taller)
  const high = floors * 3 + 0.2
  let top = 0
  for (let i = 0; i < n; i++) {
    const [a, b] = [-wide / 2 + each * i, -wide / 2 + each * (i + 1)]
    const made = hall(bag, { x0: a, x1: b, z0: -back, z1: 0, high, wall, roof: SLATE, foot, pitch: 0.85, over: 0.15 })
    top = made.top
    const front = made.sides.front
    for (let k = 0; k < floors + 1; k++) {
      opening(bag, front, each / 2, k * 3 + (k ? 0.1 : 0.4), 1.5, 2.2, k % 2 ? OPENING.workshop : OPENING.shutter, k ? '#5f8a9a' : colour, 0.08, i * 4 + k)
      if (k && k < floors) for (const s of [0.17, 0.83]) opening(bag, front, each * s, k * 3 + 0.6, 0.85, 1.4, OPENING.arched, '#efe4e2', 0.07, i * 7 + k + s * 5, stand.building.runDown)
    }
    bag.rod([(a + b) / 2, top - 0.5, 0], [(a + b) / 2, top - 0.5, 1.6], 0.13, 0.1, IRON)
    bag.rod([(a + b) / 2, top - 0.5, 1.5], [(a + b) / 2, i === 1 ? 5.4 : 3.8, 1.5], 0.035, 0.035, IRON, 3)
    bag.box([(a + b) / 2 - 0.45, (a + b) / 2 + 0.45], [i === 1 ? 4.6 : 3, i === 1 ? 5.4 : 3.8], [1.05, 1.95], ink(K.boards, i === 1 ? colour : '#b8977a', 0.2), '')
    bag.box([a + 0.6, b - 0.6], [2.75, 2.88], [0, 1.3], PALE, '')
    const outer = i === 0 ? made.sides.left : i === n - 1 ? made.sides.right : null
    if (outer) for (let k = 0; k < floors; k++) for (const s of [0.2, 0.5, 0.8]) opening(bag, outer, outer.long * s, k * 3 + 0.8, 0.95, 1.5, OPENING.arched, '#efe4e2', 0.07, i * 9 + k * 3 + s * 7, stand.building.runDown)
    bag.glow((a + b) / 2, 1.4, 5.4, 0.95)
  }
  const front = { long: wide, at: (s: number, y: number, out = 0) => [-wide / 2 + s, y, out] as const }
  sign(bag, front, wide / 2, high - 0.5, 4.6, 0.8, 'COLD STORE', colour, 0.13)
  bag.box([-wide / 2, wide / 2], [-foot, 0.4], [0, 1.5], STONE)
  bag.at(-wide * 0.33, 0.4, 0.8, 0, () => crates(bag, 0, 0, r, 5))
  // frost on the sills, and a prawn on the sign that has been polished
  for (let i = 0; i < 6; i++) { const a = 0.5 + i * 0.42; bag.blob([wide / 2 - 1.2 + Math.cos(a) * 0.62, high + 0.2 + Math.sin(a) * 0.62, 0.3], [0.24 - i * 0.02, 0.24 - i * 0.02, 0.2], plain('#e88a72'), undefined, 0, 1) }
  person(bag, wide * 0.08, 1, '#efe4e2', 0.3, 0.4)
  if (deep - back > 1.8) garden(bag, patchOf(stand, -wide / 2 + 0.2, wide / 2 - 0.2, -deep + 0.1, -back - 0.3), { open: true })
  return { x: 0, front: 0, wide, deep: back, eaves: high, top }
}

/** The Plain Bill: presses behind the glass, a giant envelope over the door and a pillar box. */
export const printWorks: Draw = (bag, stand, says) => {
  const { wide, deep, colour, r, party } = stand
  const own = Math.min(wide, 8.6)
  const side = party[0] ? -1 : party[1] ? 1 : -1
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { floors: 3, wall: ink(K.brick, '#b98a72'), ...says, wide: own, word: 'THE PLAIN BILL', shop: { inside: OPENING.workshop, awning: false } }, { x, windows: OPENING.arched, form: 'mansard', deep: Math.min(deep, 8), bays: false, balcony: false })
  bag.at(x, 0, 0, 0, () => {
    // the envelope, sealed with the owner's colour
    const [w, y, h, z] = [1.75, 3.9, 2.2, 0.55]
    bag.box([-w, w], [y, y + h], [0.1, z], plain('#f2e8dc'), '')
    bag.triangle([-w, y + h, z + 0.03], [0, y + h * 0.42, z + 0.12], [w, y + h, z + 0.03], plain('#e2d3c4'))
    for (const s of [-1, 1]) bag.rod([s * w, y, z + 0.02], [s * 0.3, y + h * 0.5, z + 0.05], 0.03, 0.03, plain('#c9b4a4'), 3)
    bag.blob([0, y + h * 0.42, z + 0.14], [0.3, 0.3, 0.1], plain(colour), undefined, 0, 1)
    for (const s of [-1, 1]) bag.box([s * (w - 0.3) - 0.05, s * (w - 0.3) + 0.05], [y + h, y + h + 0.5], [0.15, 0.25], IRON, '')
    bag.glow(0, 1.4, 7, 0.6)
    // the pillar box
    bag.lathe(own / 2 - 0.5, 1, [[0.36, 0], [0.32, 0.15], [0.32, 1.3], [0.4, 1.36], [0.36, 1.5], [0, 1.62]], plain('#c0392f'), 12)
    bag.box([own / 2 - 0.68, own / 2 - 0.32], [1.05, 1.12], [1.31, 1.34], plain('#2a2033'), '')
  })
  const [x0, x1] = side < 0 ? [x + own / 2 + 0.2, wide / 2 - 0.1] : [-wide / 2 + 0.1, x - own / 2 - 0.2]
  if (x1 - x0 > 1.6) {
    bag.paint('flags', [[x0, -6], [x1, -6], [x1, 0.5], [x0, 0.5]])
    if (x1 - x0 > 2.4) car(bag, (x0 + x1) / 2, -2.8, 0.1, colour, true)
    for (let i = 0; i < 4; i++) bag.box([x0 + 0.2 + (i % 2) * 0.7, x0 + 0.8 + (i % 2) * 0.7], [i > 1 ? 0.4 : 0, i > 1 ? 0.8 : 0.4], [-5.6, -5], plain('#efe4da'))
    if (deep > 8) tree(bag, (x0 + x1) / 2, 0, -deep + 1.4, 'round', 4.4, r)
  }
  return body
}
