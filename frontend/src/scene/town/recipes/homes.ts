// The buildings that people live or stay in.
import { BLOOMS, IRON, K, OPENING, PALE, STONE, TIMBER, WOOD, bulb, ink, plain, type Ink } from '../kit/inks'
import { hall, steps, tower } from '../kit/masonry'
import { balcony, opening, pot, sidesOf, slab } from '../kit/openings'
import { chimney } from '../kit/roofs'
import { awning, sign } from '../kit/shop'
import { bench, fence, flagpole, lampPost, person } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import { house } from '../kit/house'
import { court, garden } from './yard'
import { MOST_FLOORS, endOf, home, wallOf, type Body, type Draw, type Stand } from './stand'

const patchOf = ({ r, style }: Stand, x0: number, x1: number, z0: number, z1: number) => ({ x0, x1, z0, z1, r, style })

/** A row of lock-ups under one low roof. */
export const garage: Draw = (bag, stand, says) => {
  const { r, wide, deep, foot, colour, building, taller } = stand
  const doors = says.count ?? 1
  const each = Math.min(2.7, (wide - 0.4) / doors)
  const [half, back] = [(each * doors + 0.4) / 2, Math.min(deep, says.house?.deep ?? 6)]
  const x = doors < 3 ? -wide / 2 + half : 0
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.brick, r.pick(['#a9604f', '#b87760', '#96564c'])) })
  const high = 2.7 + Math.min(2, taller) * 2.7
  let body: Body = { x, front: 0, wide: half * 2, deep: back, eaves: high, top: high + 1.5 }
  bag.at(x, 0, 0, 0, () => {
    const { sides, top } = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high, wall, roof: ink(K.slate, '#5a5168'), foot, gable: doors < 3 ? 'front' : 'side', pitch: doors < 3 ? 0.7 : 0.45, info: taller ? [half * 2 / Math.max(1, doors), 2.7, r() * 50, OPENING.casement + 16 * Math.min(2, taller)] : undefined })
    if (taller) slab(bag, sides.front, 0, half * 2, 2.62, 2.8, 0, 0.12, PALE)
    if (!taller) for (const side of [sides.left, sides.right]) for (let s = 1.6; s < back - 1; s += 2.6) opening(bag, side, s, 1.1, 0.9, 0.8, OPENING.casement, '#e6dcd8')
    for (let i = 0; i < doors; i++) {
      const s = 0.2 + each * (i + 0.5)
      opening(bag, sides.front, s, 0.02, each * 0.84, 2.15, OPENING.shutter, colour, 0.07)
      slab(bag, sides.front, s - each * 0.46, s + each * 0.46, 2.2, 2.38, 0, 0.14, PALE)
      if (i % 2 === 0) { bag.box([-half + s - 0.1, -half + s + 0.1], [2.42, 2.56], [0, 0.22], bulb(3), ''); bag.glow(-half + s, 1, 3.4, 0.7) }
    }
    if (taller) bag.at(0, 0, 0, 0, () => slab(bag, sides.front, 0, 0.1, 0, high, 0, 0.1, PALE))
    if (building.stage || !doors) sign(bag, sides.front, half, 2.4, 2.6, 0.5, 'GARAGE', colour)
    body = { ...body, top }
  })
  bag.paint('flags', [[-wide / 2, -back], [wide / 2, -back], [wide / 2, 0.6], [-wide / 2, 0.6]])
  if (wide / 2 - (x + half) > 1.6) garden(bag, patchOf(stand, x + half + 0.3, wide / 2 - 0.1, -Math.min(deep, 8), -0.4))
  if (deep - back > 2.4) garden(bag, patchOf(stand, -wide / 2 + 0.2, x + half, -deep + 0.2, -back - 0.3), { open: true })
  return body
}

/** Two curved ranks of garages round a planted court, with rooms over the arch at the back. */
export const garageMews: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r } = stand
  const wall = wallOf(stand, { wall: ink(K.brick, '#b57f6c') })
  const side = Math.min(3.6, wide * 0.25)
  for (const s of [-1, 1]) bag.at(s * wide / 2, 0, -(deep - 3.4) / 2 - 0.2, (-s * Math.PI) / 2, () => {
    const half = (deep - 3.8) / 2
    const { sides } = hall(bag, { x0: -half, x1: half, z0: 0, z1: side, high: 2.8, wall, roof: ink(K.slate, '#5a5168'), foot, gable: 'side', pitch: 0.5 })
    const n = Math.max(2, Math.round((half * 2) / 2))
    for (let i = 0; i < n; i++) { opening(bag, sides.front, (half * 2 * (i + 0.5)) / n, 0.02, (half * 2) / n - 0.35, 2.1, OPENING.shutter, i % 3 ? '#4f6b63' : colour, 0.07); bag.box([-half + (half * 2 * (i + 0.5)) / n - 0.1, -half + (half * 2 * (i + 0.5)) / n + 0.1], [2.34, 2.5], [side, side + 0.2], bulb(3), '') }
  })
  const body = home(bag, { ...stand, party: [true, true] }, { ...says, floors: 3, form: 'mansard' }, { z: -deep + 3.6, deep: 3.6, wide, dormers: 4, wall })
  bag.paint('setts', [[-wide / 2 + side, -deep + 3.6], [wide / 2 - side, -deep + 3.6], [wide / 2 - side, 0.8], [-wide / 2 + side, 0.8]])
  bag.lathe(0, -deep * 0.38, [[1.9, 0], [1.9, 0.5], [1.7, 0.5], [0, 0.4]], STONE, 14)
  tree(bag, 0, 0.4, -deep * 0.38, 'round', 5.2, r)
  bag.glow(0, -deep * 0.38, 8, 0.8)
  return body
}

/** A tall narrow house of flats with a proper front door. */
export const flat: Draw = (bag, stand, says) => {
  const { wide, deep } = stand
  const own = says.wide ?? Math.min(wide, 6.4)
  const side = endOf(stand)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { ...says, floors: says.floors ?? 3, wide: own }, { x, porch: true })
  if (wide - own > 1.2) garden(bag, patchOf(stand, side < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, side < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 7.6), -0.4))
  return body
}

export const flatOverShop: Draw = (bag, stand, says) => {
  const body = flat(bag, stand, { floors: 3, shop: {}, ...says, wide: says.wide ?? Math.min(stand.wide, 6.8) })
  pot(bag, body.x - body.wide / 2 + 0.35, 0.75, '#d3435a')
  return body
}

/** One of a terrace, with its own bit of wall and a gate. */
export const terraceHouse: Draw = (bag, stand, says) => {
  const { wide, deep } = stand
  const own = says.wide ?? Math.min(wide, 5.4)
  const side = endOf(stand)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { ...says, floors: says.floors ?? 2, wide: own }, { x })
  if (wide - own > 1.2) garden(bag, patchOf(stand, side < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, side < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 7), -0.4))
  if (deep - body.deep > 2) garden(bag, patchOf(stand, x - own / 2 + 0.2, x + own / 2 - 0.2, -deep + 0.1, -body.deep - 0.3), { open: true })
  return body
}

/** Several houses side by side, no two alike. */
export const terraceRow: Draw = (bag, stand, says) => {
  const { wide, deep, r, style, colour, foot, taller, party, building } = stand
  const round = (says.count ?? 3) > 6
  const n = round ? 6 : Math.max(2, Math.min(says.count ?? 3, Math.floor(wide / 3.4)))
  const each = wide / n
  const doors = r.shuffle([colour, ...['#3f6b80', '#8a4f48', '#d9a058', '#4f7a63', '#7a5f86', '#c98a6a']])
  let body: Body | null = null
  const like = style.house(r)
  for (let i = 0; i < n; i++) {
    const own = style.house(r)
    const floors = Math.min(stand.most ?? MOST_FLOORS, Math.max(2, like.floors) + taller + (r.chance(0.35) ? 1 : 0))
    let size = { eaves: 0, top: 0 }
    const x = -wide / 2 + each * (i + 0.5)
    bag.at(x, 0, 0, 0, () => {
      size = house(bag, { ...own, wide: each + 0.04, deep: Math.min(deep, like.deep), storey: like.storey, floors, wall: wallOf(stand, says), door: round ? doors[i % doors.length] : colour, party: [i > 0 || party[0], i < n - 1 || party[1]], foot, dim: building.runDown, every: round ? 1.2 : 1.9, ...says.house }, r)
    })
    if (!body || size.top > body.top) body = { x, front: 0, wide: each, deep: like.deep, ...size }
  }
  // the other half of a street of twelve stands behind, looking the other way
  if (round) for (let i = 0; i < n; i++) bag.at(-wide / 2 + each * (i + 0.5), 0, -deep, Math.PI, () => { house(bag, { ...style.house(r), wide: each + 0.04, every: 1.2, deep: Math.max(3, deep - like.deep - 1.4), floors: 2 + Math.min(2, taller), wall: wallOf(stand, says), door: doors[(i + 3) % doors.length], party: [i > 0, i < n - 1], foot }, r) })
  else if (deep - like.deep > 1.6) for (let i = 0; i < n; i++) garden(bag, patchOf(stand, -wide / 2 + each * i + 0.2, -wide / 2 + each * (i + 1) - 0.2, -deep + 0.1, -like.deep - 0.3), { open: true })
  return { ...body!, x: 0, wide }
}

export const caravan: Draw = (bag, stand) => {
  const { wide, deep, colour, r } = stand
  garden(bag, patchOf(stand, -wide / 2 + 0.1, wide / 2 - 0.1, -Math.min(deep, 9), -0.3), { open: true })
  const [half, z] = [Math.min(3.2, wide / 2 - 0.5), -3.2]
  bag.at(0, 0, z, 0.08, () => {
    const cream = plain('#efe0cd')
    bag.box([-half, half], [0.5, 1.3], [-1.2, 1.2], plain(colour), '')
    bag.box([-half, half], [1.3, 2.7], [-1.2, 1.2], cream, 'b')
    bag.quad([-half - 0.1, 2.7, 1.3], [half + 0.1, 2.7, 1.3], [half - 0.3, 3.05, 0], [-half + 0.3, 3.05, 0], cream)
    bag.quad([half + 0.1, 2.7, -1.3], [-half - 0.1, 2.7, -1.3], [-half + 0.3, 3.05, 0], [half - 0.3, 3.05, 0], cream)
    const { front, right } = sidesOf(-half, half, -1.2, 1.2)
    for (const s of [0.24, 0.76]) opening(bag, front, half * 2 * s, 1.35, 1.6, 0.95, OPENING.casement, '#efe4e2', 0.03)
    opening(bag, front, half, 0.55, 0.85, 1.95, OPENING.plainDoor, colour, 0.04)
    opening(bag, right, 1.2, 1.35, 1.4, 0.95, OPENING.casement, '#efe4e2', 0.03)
    for (const x of [-half * 0.55, half * 0.55]) bag.rod([x, 0.32, -1.15], [x, 0.32, 1.25], 0.34, 0.34, plain('#2a2033'), 10)
    steps(bag, -0.5, 0.5, 1.2, 0.5, WOOD, 2)
    chimney(bag, half * 0.6, -0.4, 2.8, 3.6, plain('#8a7a88'), 0)
    bag.shade(-half, half, -1.2, 1.2, 2.8)
  })
  bench(bag, -half * 0.6, -0.9, 0)
  pot(bag, half * 0.6, -1.4, '#d3435a')
  tree(bag, -wide / 2 + 1.4, 0, -6.4, r.pick(stand.style.trees), 4.8, r)
  bag.glow(0, -1, 5, 0.8)
  return { x: 0, front: z + 1.2, wide: half * 2, deep: 2.4, eaves: 2.7, top: 3.1 }
}

/** A hut of boards. With `count` 1 it stands on wheels. */
export const hut: Draw = (bag, stand, says) => {
  const { wide, deep, colour, r } = stand
  garden(bag, patchOf(stand, -wide / 2 + 0.1, wide / 2 - 0.1, -Math.min(deep, 9), -0.3), { open: true })
  const wheels = says.count === 1
  const [half, y, back] = [wheels ? 2.3 : 1.7, wheels ? 0.75 : 0.25, 2.6]
  let top = 0
  bag.at(0, 0, -2.6, wheels ? 0.18 : 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: y + 2.1, wall: says.wall ?? ink(K.boards, '#5f8a7c', 0.2, 1), roof: wheels ? ink(K.boards, '#8a7a88', 0.4, 1) : ink(K.slate, '#5a5168'), foot: wheels ? -y : 0.4, gable: wheels ? 'side' : 'front', pitch: wheels ? 0.42 : 1, over: 0.25 })
    top = made.top
    opening(bag, made.sides.front, half * (wheels ? 0.62 : 1), y + 0.02, 0.95, 1.9, wheels ? OPENING.plainDoor : OPENING.door, colour)
    if (wheels) {
      opening(bag, made.sides.front, half * 1.45, y + 0.75, 1.1, 0.95, OPENING.casement, '#efe4e2')
      for (const x of [-half * 0.7, half * 0.7]) for (const z of [-back + 0.1, 0.05]) bag.rod([x, 0.42, z - 0.08], [x, 0.42, z + 0.08], 0.42, 0.42, plain('#6d5460'), 10)
      steps(bag, -half + half * 0.62 - 0.45, -half + half * 0.62 + 0.45, 0, 0.7, WOOD, 3)
      bag.lathe(half * 0.6, -back / 2 - 0.4, [[0.12, y + 2.4], [0.12, y + 3.5], [0.2, y + 3.5], [0, y + 3.7]], IRON, 6)
    }
  })
  bag.glow(0, -1.4, 5, 0.8)
  tree(bag, wide / 2 - 1.6, 0, -6, r.pick(stand.style.trees), 4.6, r)
  hedge(bag, -wide / 2 + 0.6, -wide / 2 + 2.6, -1.4, -0.7, 0.4, '#e7a04f')
  return { x: 0, front: -2.6, wide: half * 2, deep: back, eaves: y + 2.1, top }
}

export const cabin: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r } = stand
  bag.paint('earth', [[-1, -3], [1, -3], [1, 0.4], [-1, 0.4]])
  const half = Math.min(2.9, wide / 2 - 0.7)
  let top = 0
  bag.at(0, 0, -3.2, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -4.6, z1: 0, high: 2.8, wall: says.wall ?? ink(K.boards, '#8a5f48', 0.32), roof: ink(K.slate, '#5f6b62'), foot, gable: 'front', pitch: 0.95, over: 0.6 })
    top = made.top
    opening(bag, made.sides.front, half, 0.02, 1.05, 2.1, OPENING.door, colour)
    for (const s of [0.42, 1.58]) opening(bag, made.sides.front, half * s, 0.85, 1.15, 1.2, OPENING.casement, '#d9c4a8')
    opening(bag, made.sides.front, half, 3, 1, 1.1, OPENING.casement, '#d9c4a8')
    chimney(bag, half + 0.35, -2, -0.4, top + 0.6, ink(K.stone, '#a08f98'), 1, false)
    bag.box([-half, half], [0, 0.18], [0, 1.4], WOOD, 'b')
    for (const x of [-half + 0.1, half - 0.1]) bag.rod([x, 0, 1.3], [x, 2.5, 1.3], 0.09, 0.08, TIMBER, 5)
    bag.quad([-half - 0.3, 2.4, 1.7], [half + 0.3, 2.4, 1.7], [half + 0.3, 2.85, 0], [-half - 0.3, 2.85, 0], ink(K.slate, '#5f6b62'))
    bag.glow(0, 1.4, 5, 0.85)
  })
  for (const [x, z, size] of [[-wide / 2 + 1, -1.4, 5.4], [wide / 2 - 1.1, -2, 6.4], [-wide / 2 + 1.3, -deep + 1.4, 7.6], [wide / 2 - 1.4, -deep + 1, 7], [0.4, -deep + 0.8, 8]]) tree(bag, x, 0, z, 'pine', size, r)
  return { x: 0, front: -3.2, wide: half * 2, deep: 4.6, eaves: 2.8, top }
}

/** A row of chalets with steep roofs down to the ground, of which one is lit. */
export const chalet: Draw = (bag, stand) => {
  const { wide, deep, colour, foot, r } = stand
  const n = 3
  let top = 0
  for (let i = 0; i < n; i++) bag.at(-wide / 2 + (wide * (i + 0.5)) / n, 0, -1.6 - (i % 2) * 0.8, 0, () => {
    const half = wide / n / 2 - 0.25
    const wall: Ink = ink(K.boards, i === 1 ? '#a5744f' : '#8a6a58', 0.24, 1)
    const made = hall(bag, { x0: -half, x1: half, z0: -4.4, z1: 0, high: 1.6, wall, roof: ink(K.slate, '#6a5a70'), foot, gable: 'front', pitch: 2, over: 0.3 })
    top = made.top
    opening(bag, made.sides.front, half, 0.02, 0.95, 2, i === 1 ? OPENING.door : OPENING.plainDoor, i === 1 ? colour : '#5d4a58')
    opening(bag, made.sides.front, half, 2.4, 0.9, 1, OPENING.casement, '#efe4e2', 0.06, i === 1 ? 7 : 12, i !== 1)
    if (i === 1) bag.glow(0, 1, 5, 0.9)
    else pot(bag, half - 0.3, 0.7, r.pick(BLOOMS), 0.9)
  })
  garden(bag, patchOf(stand, -wide / 2 + 0.2, wide / 2 - 0.2, -deep + 0.1, -7), { open: true })
  return { x: 0, front: -2.4, wide: wide / n, deep: 4.4, eaves: 3, top }
}

export const cottage: Draw = (bag, stand, says) => {
  const { wide, deep } = stand
  const own = Math.min(says.wide ?? 7.4, wide * 0.66)
  const side = endOf(stand)
  const x = (side * (wide - own)) / 2
  const body = home(bag, stand, { floors: 1, form: 'eaves', ...says, wide: own }, { x, z: -0.8, deep: 6, dormers: own > 5.6 ? 2 : 1, porch: true, boxes: 0.8, knee: 0.6, ...says.house })
  garden(bag, patchOf(stand, side < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, side < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 8.4), -0.3))
  hedge(bag, x - own / 2 + 0.2, x + own / 2 - 0.2, -0.75, -0.35, 0.35, '#d9738a')
  return body
}

/** Small cottages round a green, with a cove of sand in front of them. */
export const cottages: Draw = (bag, stand) => {
  const { wide, deep, r, style, colour, foot, taller } = stand
  const doors = [colour, '#3f6b80', '#d9a058', '#4f7a63', '#8a4f48']
  let top = 0
  const put = (x: number, z: number, turn: number, w: number, i: number) => bag.at(x, 0, z, turn, () => { top = Math.max(top, house(bag, { ...style.house(r), wide: w, deep: 4.4, floors: 1 + (i % 3 === 1 ? Math.min(2, taller) : 0), form: 'eaves', pitch: 1.05, dormers: 1, wall: wallOf(stand), door: doors[i % doors.length], foot, party: [false, false], porch: true, bays: false, balcony: false, every: 1.9, boxes: 0.5 }, r).top) })
  const n = 4
  for (let i = 0; i < n; i++) put(-wide / 2 + (wide * (i + 0.5)) / n, -deep + 4.6, 0, wide / n - 0.5, i)
  for (const s of [-1, 1]) put(s * (wide / 2 - 4.4), -deep / 2 + 1.7, (-s * Math.PI) / 2, 3.8, s + 2)
  bag.paint('lawn', [[-wide / 2 + 4.6, -deep + 5], [wide / 2 - 4.6, -deep + 5], [wide / 2 - 4.6, -0.3], [-wide / 2 + 4.6, -0.3]])
  bag.at(0, 0.02, -2, 0, () => { bag.quad([-2.4, 0.05, 1.7], [2.4, 0.05, 1.7], [2.1, 0.05, -0.6], [-2.1, 0.05, -0.6], ink(K.water, '#6d7fa0')); hedge(bag, -2.6, 2.6, -0.95, -0.6, 0.35, '#e7a04f') })
  person(bag, 1.8, -3.2, '#c98a6a', 2)
  tree(bag, -2.8, 0, -3.4, 'blossom', 3.8, r)
  bag.glow(0, -3, 8, 0.9)
  return { x: 0, front: -deep + 4.6, wide, deep: 4.4, eaves: 3.4, top }
}

export const barn: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, taller, building } = stand
  const [half, back] = [Math.min(4.6, wide / 2 - 0.3), Math.min(deep, 7.4)]
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.boards, '#a6584a', 0.26, 1) })
  const x = endOf(stand) * (wide / 2 - half)
  let top = 0
  bag.at(x, 0, 0, 0, () => {
    const made = hall(bag, { x0: -half, x1: half, z0: -back, z1: 0, high: 4.4 + taller * 1.6, wall, roof: ink(K.tile, '#a95a42'), foot, gable: 'side', pitch: 0.95 })
    top = made.top
    // the old cart door, glazed from top to bottom
    opening(bag, made.sides.front, half, 0.02, 3, 3.9, OPENING.workshop, '#efe4e2', 0.08)
    slab(bag, made.sides.front, half - 1.7, half + 1.7, 3.95, 4.2, 0, 0.2, TIMBER)
    for (const s of [0.18, 0.36, 1.64, 1.82]) for (let y = 0.9; y < 4 + taller * 1.6; y += 2.6) opening(bag, made.sides.front, half * s, y, 0.85, 1.4, OPENING.casement, '#efe4e2', 0.06, s * 9 + y, building.runDown)
    opening(bag, made.sides.right, back / 2, 0.9, 2, 1.8, OPENING.workshop, '#efe4e2')
    opening(bag, made.sides.front, half * 1.36, 0.02, 0.95, 2.1, OPENING.door, colour, 0.08)
    chimney(bag, -half + 1.4, -back / 2, top - 1, top + 0.8, ink(K.brick, '#96564c'), 1)
    bag.glow(0, 1.4, 7, 1)
  })
  const free = wide - half * 2
  if (free > 1.4) garden(bag, patchOf(stand, x < 0 ? x + half + 0.2 : -wide / 2 + 0.1, x < 0 ? wide / 2 - 0.1 : x - half - 0.2, -back, -0.4))
  if (deep - back > 2) garden(bag, patchOf(stand, -wide / 2 + 0.2, wide / 2 - 0.2, -deep + 0.1, -back - 0.3), { open: true })
  return { x, front: 0, wide: half * 2, deep: back, eaves: 4.4 + taller * 1.6, top }
}

export const studentHouse: Draw = (bag, stand, says) => {
  const { wide, deep } = stand
  const own = Math.min(wide, says.wide ?? 7.4)
  const x = (endOf(stand) * (wide - own)) / 2
  const body = home(bag, stand, { floors: 3, ...says, wide: own }, { x, bays: true, boxes: 0, porch: true, dormers: 2 })
  fence(bag, [x - own / 2, 0.5], [x - 1.1, 0.5], stand.style.stone, 'wall', 0.6)
  if (wide - own > 1.4) court(bag, patchOf(stand, x < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, x < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 7), 0))
  return body
}

/** Ranges of rooms round a lawn. In front is a tower over the gate or, when there is a shop to it, a long low shop with an oven behind. */
export const quad: Draw = (bag, stand, says) => {
  const { wide, deep, colour, foot, r, taller, building } = stand
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.brick, r.pick(['#b57f6c', '#c0937a'])) })
  const [half, roof] = [wide / 2, ink(K.slate, '#5a5168')]
  const floors = 2 + Math.min(2, taller)
  const high = floors * 2.7 + 0.4
  const info = (long: number, id: number) => [long / Math.round(long / 1.5), 2.7, id, OPENING.sash + 16 * floors + (building.runDown ? 128 : 0)] as const
  const range = 3.2
  const back = hall(bag, { x0: -half, x1: half, z0: -deep, z1: -deep + range, high, wall, roof, foot, gable: 'side', pitch: 0.95, info: info(wide, 3) })
  for (const s of [-1, 1]) hall(bag, { x0: s < 0 ? -half : half - range, x1: s < 0 ? -half + range : half, z0: -deep + range - 0.2, z1: 0, high, wall, roof, foot, gable: 'front', pitch: 0.95, info: info(deep - range, s + 9) })
  if (says.shop) {
    const across = half - range
    const { sides } = hall(bag, { x0: -across, x1: across, z0: -4.4, z1: -0.3, high: 3.5, wall: ink(K.plaster, '#f0dcc0'), roof: ink(K.tile, '#a95a42'), foot, gable: 'side', pitch: 0.6 })
    for (const s of [0.22, 0.78]) opening(bag, sides.front, across * 2 * s, 0.5, across * 0.72, 2, OPENING.cafe, '#efe4e2', 0.08)
    opening(bag, sides.front, across, 0.02, 1.2, 2.4, OPENING.door, colour, 0.08)
    awning(bag, sides.front, 0.2, across * 2 - 0.2, 2.75, colour, 1.3)
    sign(bag, sides.front, across, 2.86, 3.6, 0.6, says.word ?? 'BAKER', colour, 0.3)
    bag.lathe(across - 1, -4.6, [[0.75, 0], [0.55, high + 4.4], [0.72, high + 4.5], [0.7, high + 4.9], [0, high + 4.8]], ink(K.brick, '#96564c'), 10)
    bag.shadeRound(across - 1, -4.6, 0.7, high + 4.8)
  } else {
    fence(bag, [-half + range, -0.4], [-1.9, -0.4], wall, 'wall', 1.5)
    fence(bag, [1.9, -0.4], [half - range, -0.4], wall, 'wall', 1.5)
    tower(bag, 0, -1.5, 1.75, high + 2.6, wall, { cap: roof, capKind: 'dome', foot })
    opening(bag, { long: 4, at: (s, y, out = 0) => [-2 + s, y, 0.25 + out] }, 2, 0, 2.2, 3.1, OPENING.arched, colour, 0.1)
  }
  bag.paint('lawn', [[-half + range + 0.4, -deep + range + 0.4], [half - range - 0.4, -deep + range + 0.4], [half - range - 0.4, -3.6], [-half + range + 0.4, -3.6]])
  tree(bag, -half + range + 1.6, 0, -deep + range + 1.9, 'round', 4, r)
  tree(bag, half - range - 1.6, 0, -deep + range + 1.9, 'round', 4.4, r)
  bag.glow(0, 1, 7, 0.9)
  bag.glow(0, -4, 6, 0.6)
  if (says.shop) return { x: 0, front: -0.3, wide: (half - range) * 2, deep: 4.1, eaves: 3.5, top: 4.8 }
  return { x: 0, front: 0, wide: 3.5, deep: 3.5, eaves: high + 2.6, top: Math.max(back.top, high + 7) }
}

export const guestHouse: Draw = (bag, stand, says) => {
  const { wide, deep, colour } = stand
  const own = Math.min(wide, says.wide ?? 8.4)
  const x = (endOf(stand) * (wide - own)) / 2
  const body = home(bag, stand, { floors: 3, ...says, wide: own }, { x, bays: !says.wall, boxes: 0.6, porch: true, bands: true, dormers: 3, ...says.house })
  bag.at(x + own / 2 - 0.5, 0, 1, 0, () => {
    bag.rod([0, 0, 0], [0, 3, 0], 0.07, 0.06, IRON)
    sign(bag, { long: 2.6, at: (s, y, out = 0) => [-1.3 + s, y, out] }, 1.3, 2.2, 2.5, 0.72, says.word ?? 'GUEST HOUSE', colour, 0.04)
    bag.box([-1.25, 1.25], [2.2, 2.92], [-0.06, 0.03], plain(colour), '')
  })
  pot(bag, x - own / 2 + 0.5, 0.7, '#e7a04f', 1.1)
  if (wide - own > 1.4) garden(bag, patchOf(stand, x < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, x < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 7.4), -0.4))
  return body
}

export const grandGuestHouse: Draw = (bag, stand, says) => {
  const { wide, deep, colour, r } = stand
  const wing = 3.6
  const wall = wallOf(stand, { wall: says.wall ?? ink(K.plaster, r.pick(['#f2eae2', '#efd9c4', '#dfe6e2'])) })
  const inner = { ...stand, party: [true, true] as const }
  const body = home(bag, inner, { ...says, floors: 3, wide: wide - wing * 2 + 0.1, wall }, { z: -0.9, deep: Math.min(deep - 1, 8.4), form: 'mansard', balcony: false, windows: OPENING.casement, dormers: 3, porch: true, bands: true, bays: false })
  for (const s of [-1, 1]) home(bag, { ...inner, party: s < 0 ? [stand.party[0], true] : [true, stand.party[1]] }, { floors: 4, wide: wing, wall }, { x: s * (wide - wing) / 2, deep: Math.min(deep, 9.6), form: 'hip', pitch: 1.5, noDoor: true, bays: true, bands: true, balcony: false, dormers: 0, chimneys: false })
  const front = { long: wide - wing * 2, at: (s: number, y: number, out = 0) => [-(wide - wing * 2) / 2 + s, y, -0.9 + out] as const }
  for (let k = 1; k < 3; k++) balcony(bag, front, 0.2, front.long - 0.2, 2.9 * k + 0.4, k % 2 ? '#d3435a' : '#e7a04f')
  sign(bag, front, front.long / 2, body.eaves - 0.62, Math.min(front.long - 0.8, 4.6), 0.75, says.word ?? 'SEA VIEW', colour, 0.5)
  bag.box([-1.8, 1.8], [2.7, 2.9], [-0.9, 1.3], plain(colour), '')
  for (const x of [-1.6, 1.6]) bag.rod([x, 0, 1.2], [x, 2.7, 1.2], 0.07, 0.07, PALE, 5)
  flagpole(bag, 0, body.top - 0.4, -4.6, 4, colour, 2)
  bag.glow(0, 1.2, 9, 1)
  return body
}

/** A block of flats as they used to be built: tall windows, a lobby with a lamp, a proper roof. */
export const mansionBlock: Draw = (bag, stand, says) => {
  const { wide, deep, r } = stand
  const own = Math.min(wide, says.wide ?? 9.2)
  const x = (endOf(stand) * (wide - own)) / 2
  const wall = wallOf(stand, { wall: says.wall ?? (r.chance(0.6) ? ink(K.brick, r.pick(['#b57f6c', '#a87567', '#c0937a'])) : stand.style.wall(r)) })
  const body = home(bag, stand, { floors: 4, ...says, wide: own, wall }, { x, deep: Math.min(deep, 8.6), form: says.form ?? r.pick(['mansard', 'hip', 'mansard']), heads: true, bands: true, bays: false, balcony: true, dormers: 3, porch: true, ...says.house })
  for (const s of [-0.9, 0.9]) lampPost(bag, x + s * (own / 2 - 0.4), 0, 0.9, 2.6)
  bag.glow(x, 1.2, 7, 0.9)
  if (wide - own > 1.4) garden(bag, patchOf(stand, x < 0 ? x + own / 2 + 0.2 : -wide / 2 + 0.1, x < 0 ? wide / 2 - 0.1 : x - own / 2 - 0.2, -Math.min(deep, 8), -0.4))
  if (deep - body.deep > 2) court(bag, patchOf(stand, x - own / 2 + 0.2, x + own / 2 - 0.2, -deep + 0.1, -body.deep - 0.2))
  return body
}

/** Two blocks with a bridge between them, over a garden or over water. */
export const mansionCourt: Draw = (bag, stand, says) => {
  const { wide, deep, r } = stand
  const own = wide * 0.36
  const wall = wallOf(stand, { wall: ink(K.brick, '#b98a72') })
  const bodies = [-1, 1].map((s) => home(bag, { ...stand, party: s < 0 ? [stand.party[0], false] : [false, stand.party[1]] }, { ...says, floors: 4 + (s > 0 ? 1 : 0), wide: own, wall }, { x: (s * (wide - own)) / 2, deep: Math.min(deep, 10.4), form: 'mansard', dormers: 2, bands: true, heads: true, balcony: s > 0, bays: false, porch: true }))
  const gap = wide - own * 2
  for (const y of [6.2, 9.1]) {
    bag.box([-gap / 2 - 0.1, gap / 2 + 0.1], [y, y + 0.25], [-5.6, -4], STONE, '')
    for (const z of [-5.6, -4]) bag.box([-gap / 2, gap / 2], [y + 0.25, y + 1.2], [z - 0.05, z + 0.05], ink(K.glasshouse, '#efe4e2'), '')
  }
  bag.quad([-gap / 2 + 0.5, 0.06, -0.6], [gap / 2 - 0.5, 0.06, -0.6], [gap / 2 - 0.5, 0.06, -deep + 1], [-gap / 2 + 0.5, 0.06, -deep + 1], ink(K.water, '#6d7fa0'))
  for (const s of [-1, 1]) bag.box([s * (gap / 2 - 0.35) - 0.17, s * (gap / 2 - 0.35) + 0.17], [-0.2, 0.3], [-deep + 0.8, -0.4], STONE)
  tree(bag, -gap / 2 + 0.7, 0, 0.1, 'bush', 1.3, r)
  bag.glow(0, -3, 8, 1)
  return bodies[1]
}

/** For a kind of thing this page has never heard of: a good plain house. */
export const plainHouse: Draw = (bag, stand, says) => cottage(bag, stand, { floors: 2, ...says })
