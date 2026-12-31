// The buildings that people work in.
import type { Bag } from '../kit/bag'
import { BLOOMS, IRON, K, OPENING, PALE, STONE, TIMBER, WOOD, bulb, ink, plain } from '../kit/inks'
import { hall } from '../kit/masonry'
import { opening, pot, slab } from '../kit/openings'
import { slope } from '../kit/roofs'
import { awning, sign } from '../kit/shop'
import { bench, bucket, car, crates, parasol, person, strung, table, washing } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import type { Word } from '../kit/words'
import { court, garden } from './yard'
import { home, wallOf, type Body, type Draw, type Stand } from './stand'

const patchOf = ({ r, style }: Stand, x0: number, x1: number, z0: number, z1: number) => ({ x0, x1, z0, z1, r, style })
/** Which end of its ground a building stands at: against a neighbour if it has one, and otherwise either. */
const endOf = ({ party, r }: Stand) => (party[0] ? -1 : party[1] ? 1 : r.chance(0.5) ? -1 : 1)

/** Fills whatever is left beside a building `own` metres wide that stands at one end. */
function beside(stand: Stand, own: number, side: number, draw: (x0: number, x1: number) => void) {
  const [x0, x1] = side < 0 ? [-stand.wide / 2 + own + 0.2, stand.wide / 2 - 0.1] : [-stand.wide / 2 + 0.1, stand.wide / 2 - own - 0.2]
  if (x1 - x0 > 1.2) draw(x0, x1)
}

/** A little pavilion with machines in it, their fronts alight. */
export const machineKiosk: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot } = stand
  const n = Math.max(1, Math.min(says.count ?? 3, 6))
  const each = 1.15
  const half = Math.min(wide / 2 - 0.3, (n * each) / 2 + 0.5)
  const z = -1.6
  bag.box([-half, half], [-foot, 0.16], [z - 1.6, z + 1], STONE)
  bag.box([-half, half], [0.16, 2.9], [z - 1.5, z - 1.3], ink(K.boards, '#7d6a78', 0.24, 1), 'b')
  for (const x of [-half + 0.12, half - 0.12]) for (const v of [z - 1.4, z + 0.85]) bag.rod([x, 0.1, v], [x, 2.9, v], 0.1, 0.09, plain(colour), 6)
  const across = Math.min(n * each, half * 2 - 0.5)
  bag.box([-across / 2, across / 2], [0.16, 2.15], [z - 1.25, z - 0.35], plain('#3a2d44'), 'b')
  bag.quad([-across / 2, 0.16, z - 0.32], [across / 2, 0.16, z - 0.32], [across / 2, 2.15, z - 0.32], [-across / 2, 2.15, z - 0.32], ink(K.machines, colour, across / n, 0, 4), [[0, 0], [across, 0], [across, 2], [0, 2]])
  hall(bag, { x0: -half, x1: half, z0: z - 1.6, z1: z + 1, high: 2.95, wall: ink(K.boards, '#7d6a78', 0.24, 1), roof: ink(K.slate, '#5a5168'), foot: -2.8, gable: 'hip', pitch: 0.75, over: 0.4 })
  sign(bag, { long: half * 2, at: (s, y, out = 0) => [-half + s, y, z + 1.42 + out] }, half, 2.62, Math.min(half * 2 - 0.2, 3.2), 0.5, says.word ?? 'VENDING', colour, 0)
  bag.box([-Math.min(half - 0.1, 1.6), Math.min(half - 0.1, 1.6)], [2.62, 3.12], [z + 1.3, z + 1.41], plain(colour), '')
  bag.glow(0, 0.2, 7, 1.1)
  bag.paint('flags', [[-wide / 2, -3.4], [wide / 2, -3.4], [wide / 2, 0.5], [-wide / 2, 0.5]])
  person(bag, half * 0.3, -0.6, '#7a8fa8', Math.PI)
  bench(bag, -wide / 2 + 1.1, -0.6, 0.2, 1.5)
  garden(bag, patchOf(stand, -wide / 2 + 0.1, wide / 2 - 0.1, -Math.min(deep, 9), -3.6), { open: true })
  return { x: 0, front: z + 1, wide: half * 2, deep: 2.6, eaves: 2.95, top: 4 }
}

/** A workroom with a sorting table in its window, and a van for the parcels. */
export const postHouse: Draw = (bag, stand, says) => {
  const { wide, deep, colour, r } = stand
  const side = endOf(stand)
  const own = Math.min(wide, says.wide ?? 5.8)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { floors: 2, ...says, wide: own, word: says.word ?? 'POST', shop: { inside: OPENING.workshop, awning: false, ...says.shop } }, { x, boxes: 0.6 })
  beside(stand, own, side, (x0, x1) => {
    bag.paint('flags', [[x0, -6], [x1, -6], [x1, 0.5], [x0, 0.5]])
    car(bag, (x0 + x1) / 2, -2.8, 0.1 * side, colour, true)
    if (deep > 7.4) hedge(bag, x0, x1, -6.6, -6.1, 1.1)
    tree(bag, (x0 + x1) / 2, 0, -Math.min(deep, 9) + 0.8, 'round', 3.8, r)
  })
  crates(bag, x - side * (own / 2 - 0.9), 0.75, r)
  return body
}

/** A van with its hatch up, under a string of lamps. */
export function van(bag: Bag, x: number, z: number, turn: number, hex: string, word: Word | null, striped = true) {
  bag.at(x, 0, z, turn, () => {
    const [half, back] = [1.75, 1.9]
    bag.box([-half, half], [0.5, 1.45], [-back, 0], plain(hex), '')
    bag.box([-half, half], [1.45, 2.75], [-back, -0.02], plain('#efe0cd'), 'b')
    bag.quad([-half * 0.8, 1.45, 0.02], [half * 0.8, 1.45, 0.02], [half * 0.8, 2.45, 0.02], [-half * 0.8, 2.45, 0.02], ink(K.window, '#efe4e2', half * 1.6, 1, x * 3 + 7, OPENING.cafe), [[0, 0], [1, 0], [1, 1], [0, 1]])
    bag.box([-half * 0.85, half * 0.85], [1.36, 1.46], [0, 0.4], WOOD, '')
    if (striped) awning(bag, { long: half * 2, at: (s, y, out = 0) => [-half + s, y, out] }, 0.2, half * 2 - 0.2, 2.95, hex, 1.3)
    bag.box([-half - 0.05, half + 0.05], [2.75, 2.85], [-back - 0.05, 0.05], plain(hex), '')
    if (word) {
      bag.box([-1.3, 1.3], [2.95, 3.5], [-0.6, -0.5], plain(hex), '')
      sign(bag, { long: 2.6, at: (s, y, out = 0) => [-1.3 + s, y, -0.48 + out] }, 1.3, 2.95, 2.6, 0.55, word, hex, 0)
    }
    for (const u of [-1, 1]) bag.rod([u * half * 0.6, 0.32, -back + 0.05], [u * half * 0.6, 0.32, 0.04], 0.33, 0.33, plain('#2a2033'), 9)
    bag.shade(-half, half, -back, 0, 2.8)
    bag.glow(0, 1.2, 4.4, 1)
  })
}

export const foodVan: Draw = (bag, stand, says) => {
  const { wide, deep, colour } = stand
  bag.paint('flags', [[-wide / 2, -4.6], [wide / 2, -4.6], [wide / 2, 0.5], [-wide / 2, 0.5]])
  van(bag, -wide * 0.12, -2.4, 0.12, colour, says.word ?? 'HOT DRINKS')
  table(bag, wide * 0.3, -1.4, plain(colour))
  parasol(bag, wide * 0.3, -1.4, colour, 1.3)
  strung(bag, [-wide / 2 + 0.3, 3.2, -0.2], [wide / 2 - 0.3, 3.2, -0.2], 'lamps')
  for (const x of [-wide / 2 + 0.3, wide / 2 - 0.3]) bag.rod([x, 0, -0.2], [x, 3.3, -0.2], 0.05, 0.05, IRON)
  garden(bag, patchOf(stand, -wide / 2 + 0.1, wide / 2 - 0.1, -Math.min(deep, 9.6), -4.9), { open: true })
  return { x: -wide * 0.12, front: -2.4, wide: 3.5, deep: 1.9, eaves: 2.8, top: 3.5 }
}

/** Vans in a ring with tables in the middle, under lamps and bunting. */
export const foodYard: Draw = (bag, stand) => {
  const { wide, deep, colour, r } = stand
  const hexes = [colour, '#4f7a63', '#d9a058', '#5f7a9a', '#b8586a', '#e7a04f', '#7a5f86']
  bag.paint('flags', [[-wide / 2, -deep], [wide / 2, -deep], [wide / 2, 0.6], [-wide / 2, 0.6]])
  const words: Word[] = ['TOASTIES', 'SOUP', 'POTATOES', 'CAKE', 'HOT DRINKS', 'FISH & CHIPS']
  const n = Math.max(3, Math.floor(wide / 3.9))
  for (let i = 0; i < n; i++) van(bag, -wide / 2 + (wide * (i + 0.5)) / n, -deep + 2.4, 0, hexes[i], words[i])
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) van(bag, s * (wide / 2 - 2.2), -deep + 5.4 + i * 3.8, (-s * Math.PI) / 2, hexes[(i + (s > 0 ? 3 : 5)) % hexes.length], words[(i + (s > 0 ? 2 : 4)) % words.length])
  for (let i = 0; i < 4; i++) { const [x, z] = [(i - 1.5) * 2.1, -deep * 0.34 - (i % 2) * 2]; table(bag, x, z, plain(hexes[i])); if (i % 2) parasol(bag, x, z, hexes[i], 1.2) }
  const post = 4.2
  bag.rod([0, 0, -deep * 0.42], [0, post + 1, -deep * 0.42], 0.09, 0.07, PALE, 5)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [0, 0]]) strung(bag, [0, post + 0.9, -deep * 0.42], [x * wide * 0.46, 3.3, z ? -deep + 1 : -0.4], z ? 'bunting' : 'lamps', colour)
  for (let i = 0; i < 6; i++) person(bag, r.between(-wide * 0.24, wide * 0.24), r.between(-deep * 0.6, -0.4), r.pick(['#7a8fa8', '#c98a6a', '#b07a94', '#5d6f5a']), r() * 6)
  bag.glow(0, -deep * 0.4, 10, 1)
  return { x: 0, front: -deep + 2.4, wide, deep: 2, eaves: 2.8, top: 3.5 }
}

export const laundrette: Draw = (bag, stand, says) => {
  const { wide, deep, r } = stand
  const side = endOf(stand)
  const own = Math.min(wide, says.wide ?? 7)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { floors: 2, ...says, wide: own, word: says.word ?? r.pick(['LAUNDRETTE', 'WASH & DRY']), shop: { inside: OPENING.laundry, awning: r.chance(0.5), ...says.shop } }, { x, deep: Math.min(deep, 8) })
  beside(stand, own, side, (x0, x1) => {
    garden(bag, patchOf(stand, x0, x1, -Math.min(deep, 7.6), -0.3), { open: true })
    if (x1 - x0 > 2.4) for (const z of [-1.6, -4.4]) washing(bag, x0 + 0.4, x1 - 0.4, z, r)
  })
  bench(bag, x - own * 0.18, 0.95, 0, 2)
  person(bag, x + 0.4, 0.95, '#b07a94', 0.3, -0.4)
  return body
}

/** A laundry on a large scale: a tall chimney, steam, and sheets like sails. */
export const works: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r, building } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#b98068') })
  const [half, back] = [wide / 2 - 2.4, Math.min(deep, 8.6)]
  const high = 6.4
  let top = 0
  bag.at(-2.2, 0, 0, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high, wall, roof: ink(K.slate, '#5a5168'), foot, gable: 'side', pitch: 0.6, info: [half * 2 / 5, 3.1, 7, OPENING.arched + 32 + (building.runDown ? 128 : 0)] })
    top = made.top
    for (let i = 0; i < 5; i++) if (i !== 2) opening(bag, made.sides.front, (half * 2 * (i + 0.5)) / 5, 0.4, 1.5, 2.3, OPENING.laundry, '#efe4e2', 0.08)
    opening(bag, made.sides.front, half, 0.02, 1.7, 2.9, OPENING.door, colour, 0.1)
    slab(bag, made.sides.front, 0, half * 2, 3, 3.3, 0, 0.16, PALE)
    sign(bag, made.sides.front, half, 6.1, 3.6, 0.8, 'LINEN', colour, 0.42)
    bag.box([-1.8, 1.8], [6.1, 6.9], [0.1, 0.4], plain(colour), '')
    bag.box([-half * 0.7, half * 0.7], [top - 0.7, top + 0.5], [-back / 2 - 0.8, -back / 2 + 0.8], ink(K.glasshouse, '#efe4e2'), 'b', ink(K.slate, '#5a5168'))
  })
  const cx = wide / 2 - 1.3
  bag.lathe(cx, -back + 1.4, [[1, -foot], [0.95, 1.4], [0.72, 1.6], [0.52, 14], [0.68, 14.1], [0.66, 14.8], [0, 14.7]], ink(K.brick, '#a87567'), 12)
  bag.shadeRound(cx, -back + 1.4, 0.8, 13)
  for (let i = 0; i < 3; i++) bag.blob([cx - 0.6 - i * 1.1, 15.6 + i * 1.1, -back + 1.2 + i * 0.4], [0.7 + i * 0.35, 0.6 + i * 0.3, 0.7 + i * 0.35], plain('#d9c4cc'), r, 0.16, 1)
  for (const z of [-1.6, -4.4]) washing(bag, wide / 2 - 4.4, wide / 2 - 0.4, z, r, ['#f6eef2', '#f6eef2'], 3.2)
  crates(bag, wide / 2 - 3.6, 0.6, r, 5)
  bag.glow(0, 1.6, 9, 1)
  return { x: -2.2, front: 0, wide: half * 2, deep: back, eaves: high, top }
}

/** Bays with striped canopies, suds and somebody waiting. */
export const carWash: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r } = stand
  const side = endOf(stand)
  const bays = says.count ?? 2
  const office = bays > 4 ? 0 : Math.min(4.6, wide * 0.42)
  const across = wide - office
  const [x0, back] = [side < 0 ? -wide / 2 + office : -wide / 2, 6.2]
  bag.paint('flags', [[-wide / 2, -back - 0.4], [wide / 2, -back - 0.4], [wide / 2, 0.8], [-wide / 2, 0.8]])
  const body = office ? home(bag, { ...stand, party: side < 0 ? [stand.party[0], false] : [false, stand.party[1]] }, { floors: 2, ...says, wide: office, word: says.word ?? 'CAR WASH', shop: { inside: OPENING.shop, awning: false } }, { x: (side * (wide - office)) / 2, deep: Math.min(deep, 7) }) : null
  const each = across / bays
  for (let i = 0; i < bays; i++) {
    const [a, b] = [x0 + each * i, x0 + each * (i + 1)]
    for (const x of [a + 0.16, b - 0.16]) bag.box([x - 0.16, x + 0.16], [-0.4, 3], [-back, -0.6], ink(K.plaster, '#e6dcd8'))
    const hex = i % 2 ? '#efe4e2' : colour
    const cloth = ink(K.cloth, hex === colour ? colour : '#5f7a9a', 0.6, 0.12)
    const mid = (a + b) / 2
    bag.quad([a, 3, -0.3], [mid, 3.9, -0.3], [mid, 3.9, -back], [a, 3, -back], cloth, [[0, 0], [0, 1], [5.9, 1], [5.9, 0]])
    bag.quad([mid, 3.9, -0.3], [b, 3, -0.3], [b, 3, -back], [mid, 3.9, -back], cloth, [[0, 1], [0, 0], [5.9, 0], [5.9, 1]])
    bag.triangle([a, 3, -0.3], [b, 3, -0.3], [mid, 3.9, -0.3], cloth)
    bag.box([a + 0.5, b - 0.5], [2.75, 2.9], [-0.55, -0.4], bulb(2.4), '')
    bag.shade(a, b, -back, -0.4, 3.2)
    bag.glow(mid, -0.6, 5, 0.9)
    if (i !== 1) car(bag, mid, -3.1, 0, ['#a6483e', '#46617f', '#d9a058', '#5d6f5a'][(i + Math.floor(r() * 4)) % 4])
    for (let k = 0; k < 5; k++) bag.blob([mid + r.between(-1, 1), 0.18 + r() * (i === 1 ? 0.2 : 1), -2.6 + r.between(-2, 2)], [0.42, 0.3, 0.42], plain('#f3eef4'), r, 0.15, 0)
  }
  bag.box([x0, x0 + across], [-foot, 0.4], [-back - 0.3, -back], STONE)
  bucket(bag, x0 + 0.6, 0.2, '#d3435a')
  bucket(bag, x0 + across - 0.7, 0.35)
  person(bag, x0 + across * 0.3, -0.1, '#5d7fa0', 2.6)
  if (deep - back > 2) garden(bag, patchOf(stand, -wide / 2 + 0.2, wide / 2 - 0.2, -deep + 0.1, -Math.max(back, office ? 7 : 0) - 0.5), { open: true })
  return body ?? { x: 0, front: 0, wide, deep: back, eaves: 3, top: 3.9 }
}

export const storageYard: Draw = (bag, stand) => {
  const { wide, deep, colour, r } = stand
  bag.paint('flags', [[-wide / 2, -deep], [wide / 2, -deep], [wide / 2, 0.5], [-wide / 2, 0.5]])
  const hexes = [colour, '#5f8a9a', '#d9a058', '#5f8a6c', '#b8705f']
  const n = Math.max(2, Math.floor((wide - 1) / 2.8))
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) for (let k = 0; k < (row ? 1 : 2) + (i % 3 === 1 ? 1 : 0) - (row && i === 1 ? 1 : 0); k++) {
    const x = -((n - 1) * 2.8) / 2 + i * 2.8
    const z = -deep + 1 + row * 4.4 + 3.9
    const by = ink(K.boards, hexes[(i + k * 2 + row) % hexes.length], 0.3, 1)
    bag.box([x - 1.2, x + 1.2], [k * 2.5, k * 2.5 + 2.4], [z - 3.9, z], by, 'b')
    opening(bag, { long: 2.4, at: (s, y, out = 0) => [x - 1.2 + s, k * 2.5 + y, z + out] }, 1.2, 0.1, 2.05, 2.15, OPENING.plainDoor, hexes[(i + k * 2 + row) % hexes.length], 0.04)
    bag.shade(x - 1.2, x + 1.2, z - 3.9, z, k * 2.5 + 2.4)
  }
  // an office no bigger than a garden shed, with a lamp and a hedge
  bag.at(wide / 2 - 1.7, 0, -0.4, 0, () => {
    const { sides } = hall(bag, { x0: -1.3, x1: 1.3, z0: -2, z1: 0, high: 2.4, wall: ink(K.boards, '#efe4e2', 0.2, 1), roof: ink(K.slate, '#5a5168'), pitch: 0.8 })
    opening(bag, sides.front, 0.7, 0.02, 0.9, 2, OPENING.door, colour)
    opening(bag, sides.front, 1.85, 0.9, 1, 1, OPENING.casement, '#efe4e2')
    bag.glow(0, 0.6, 5, 0.9)
  })
  sign(bag, { long: 3.4, at: (s, y, out = 0) => [-wide / 2 + 0.3 + s, y, out] }, 1.7, 1.1, 3.2, 0.7, 'STORAGE', colour, 0.05)
  for (const x of [0.6, 3.4]) bag.rod([-wide / 2 + x, 0, 0], [-wide / 2 + x, 1.8, 0], 0.07, 0.07, TIMBER)
  hedge(bag, -wide / 2 + 0.3, wide / 2 - 3.4, -0.7, -0.25, 0.7)
  tree(bag, 0.4, 0, -1.6, 'round', 4.4, r)
  return { x: 0, front: -deep + 4.9, wide, deep: 3.9, eaves: 4.9, top: 4.9 }
}

/** Long halls with toothed roofs and many coloured doors. */
export const storageHall: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r, taller, building } = stand
  const own = Math.min(wide, says.wide ?? wide)
  const back = Math.min(deep, 8.8)
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.brick, '#c0937a') })
  const teeth = Math.max(2, Math.round(own / 3.8))
  const high = 3.6 + Math.min(2, taller) * 2.9
  const doors = ['#d9a058', '#5f8a9a', '#a6483e', '#5f8a6c']
  const [slate, half] = [ink(K.slate, '#5a5168'), own / 2]
  bag.as('walls', () => bag.box([-half, half], [-foot, high], [-back, 0], wall, 'tb'))
  const front = { long: own, at: (s: number, y: number, out = 0) => [-half + s, y, out] as const }
  const rear = { long: own, at: (s: number, y: number, out = 0) => [half - s, y, -back - out] as const }
  for (let i = 0; i < teeth; i++) {
    const [a, b] = [-half + (own * i) / teeth, -half + (own * (i + 1)) / teeth]
    bag.as('walls', () => { bag.triangle([a, high, 0], [b, high, 0], [a, high + 1.9, 0], wall); bag.triangle([b, high, -back], [a, high, -back], [a, high + 1.9, -back], wall) })
    bag.as('roof', () => slope(bag, [b, high, 0.2], [b, high, -back - 0.2], [a, high + 1.95, -back - 0.2], [a, high + 1.95, 0.2], slate, PALE, 0.12))
    bag.quad([a - 0.02, high, -back], [a - 0.02, high, 0], [a - 0.02, high + 1.9, 0], [a - 0.02, high + 1.9, -back], ink(K.window, '#cfc4cc', back, 1.9, i * 5, OPENING.workshop + (building.runDown ? 128 : 0)), [[0, 0], [1, 0], [1, 1], [0, 1]])
    for (let y = 0.05; y < high - 2; y += 2.9) for (const u of [0.28, 0.72]) for (const side of [front, rear]) opening(bag, side, (own * (i + u)) / teeth, y, (own / teeth) * 0.36, 2.2, OPENING.shutter, (i + Math.round(u)) % 4 === 0 ? colour : doors[(i * 2 + Math.round(u) + Math.round(y)) % 4], 0.07)
  }
  for (const x of [-half, half]) {
    const end = { long: back, at: (s: number, y: number, out = 0) => [x + Math.sign(x) * out, y, x > 0 ? -s : -back + s] as const }
    for (const s of [0.2, 0.5, 0.8]) opening(bag, end, back * s, high - 2.3, 1.2, 1.3, OPENING.workshop, '#efe4e2', 0.07)
  }
  slab(bag, front, 0, own, 2.6, 2.85, 0, 0.6, PALE)
  for (let i = 0; i < teeth; i++) { const x = -half + (own * (i + 0.5)) / teeth; bag.box([x - 0.12, x + 0.12], [2.42, 2.58], [0.1, 0.4], bulb(3.2), ''); bag.glow(x, 1, 4, 0.85) }
  sign(bag, front, own / 2, high - 0.72, 3.4, 0.68, says.word ?? 'STORAGE', colour, 0.12)
  bag.shade(-half, half, -back, 0, high + 1)
  hedge(bag, -half + 0.2, -half + 2, 0.4, 0.8, 0.5, r.pick(BLOOMS))
  if (deep - back > 1.8) garden(bag, patchOf(stand, -half + 0.2, half - 0.2, -deep + 0.1, -back - 0.3), { open: true })
  return { x: 0, front: 0, wide: own, deep: back, eaves: high, top: high + 1.9 }
}

export const cafe: Draw = (bag, stand, says) => {
  const { wide, deep, colour } = stand
  const side = endOf(stand)
  const own = Math.min(wide, says.wide ?? 6.2)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { floors: 2, ...says, wide: own, word: says.word ?? 'CAFE', shop: { inside: OPENING.cafe, ...says.shop } }, { x, boxes: 1, deep: Math.min(deep, 7.6) })
  for (const k of [-1, 1]) pot(bag, x + k * (own / 2 - 0.2), 0.8, '#d3435a', 1.1)
  beside(stand, own, side, (x0, x1) => {
    const [mid, across] = [(x0 + x1) / 2, x1 - x0]
    bag.paint('flags', [[x0, -6.4], [x1, -6.4], [x1, 1], [x0, 1]])
    for (const [u, z] of across > 4 ? [[-0.24, -1.2], [0.24, -3.1], [-0.26, -4.9]] : [[0, -1.4], [0, -4]]) { table(bag, mid + u * across, z, plain(colour)); parasol(bag, mid + u * across, z, colour) }
    hedge(bag, x0, x1, -6.9, -6.4, 1.1)
    for (const u of [x0 + 0.2, x1 - 0.2]) bag.rod([u, 0, -0.2], [u, 3.1, -0.2], 0.06, 0.05, IRON)
    strung(bag, [x0 + 0.2, 3, -0.2], [x1 - 0.2, 3, -0.2], 'lamps')
    person(bag, mid - across * 0.24 - 0.9, -1.4, '#7a8fa8', 1.2, -0.42)
    person(bag, mid + across * 0.24, -4.6, '#c98a6a', -1.4)
    bag.glow(mid, -2.6, 6, 0.9)
    if (deep > 9.4) garden(bag, patchOf(stand, x0, x1, -deep + 0.1, -7.1), { open: true })
  })
  return body
}

/** For a kind of trade this page has never heard of: a workshop with its doors open. */
export const workshop: Draw = (bag, stand, says) => {
  const { wide, deep, r } = stand
  const side = endOf(stand)
  const own = Math.min(wide, 6.6)
  const x = (side * (wide - own)) / 2
  const body: Body = home(bag, stand, { floors: 2, ...says, wide: own, word: says.word, shop: { inside: OPENING.workshop, awning: false, ...says.shop } }, { x })
  beside(stand, own, side, (x0, x1) => court(bag, patchOf(stand, x0, x1, -Math.min(deep, 7), 0)))
  crates(bag, x + own * 0.3, 0.8, r)
  return body
}
