import type { Character } from './describe'
import { dice, type Dice } from './kit/dice'
import type { Form, House } from './kit/house'
import { K, OPENING, ink, type Ink } from './kit/inks'
import type { Tree } from './kit/trees'

const WALLS = {
  pastel: ['#eac7a2', '#dc9684', '#b9cbd0', '#efe0cd', '#bcc79c', '#dcaebd', '#8fafc0', '#eab987'],
  lime: ['#f3e9e2', '#efe2d3', '#f5eee8', '#e6d8d0', '#c9d6da', '#efcdb8'],
  ochre: ['#e2a266', '#cf8058', '#ecc68a', '#dd9f83', '#f1dab2', '#d9b06c'],
  honey: ['#dcbb8a', '#cfa97a', '#e3c79a', '#c99f74', '#e0c4a4'],
  brick: ['#b57f6c', '#a87567', '#c0937a', '#a07268', '#b98a72', '#cba78c'],
  north: ['#b3584a', '#d29a4a', '#ece2d2', '#5d8296', '#8a9f72', '#d8b48c'],
  stucco: ['#efe4da', '#e9dccb', '#f2eae2', '#e4d3c9', '#e6cfc0'],
}
const ROOFS = {
  slate: [K.slate, ['#5a5168', '#524a5e', '#655a6c']],
  tile: [K.tile, ['#b86748', '#a95a42', '#c07a54', '#a3563f']],
  plum: [K.tile, ['#7d4a4c', '#6d4450', '#8a5450']],
  thatch: [K.thatch, ['#a38560', '#937553']],
  moss: [K.slate, ['#5f6b62', '#56625c']],
} as const
const DOORS = ['#3f5a4a', '#46405f', '#7a3f3c', '#2f4a5f', '#8a6238', '#5d4a58']
const TRIMS = ['#efe4e2', '#efe4e2', '#e2d3c4', '#dfe3e0']

interface Way {
  kind: number
  walls: keyof typeof WALLS
  /** Something else to build some of its houses of. */
  plainWalls?: keyof typeof WALLS
  roofs: readonly (keyof typeof ROOFS)[]
  forms: readonly Form[]
  /** Storeys an ordinary house has in a town. */
  floors: readonly number[]
  /** Metres of street to a house. */
  front: number
  pitch: readonly [number, number]
  shutters?: readonly string[]
  windows: readonly number[]
  trees: readonly Tree[]
  boxes?: number
  balconies?: number
  bays?: number
  heads?: boolean
  bands?: boolean
  dormers?: number
  base?: string
}

/** How each kind of town builds: three ways each, of which a town has one. */
const WAYS: Record<Character, readonly Way[]> = {
  harbour: [
    { kind: K.plaster, walls: 'pastel', roofs: ['slate', 'tile'], forms: ['eaves', 'gable', 'hoist', 'eaves'], floors: [2, 3, 3], front: 5.2, pitch: [0.8, 1], shutters: ['#4f6b78', '#5f7a5a', '#8a4f48'], windows: [OPENING.sash, OPENING.casement], trees: ['round', 'blossom', 'bush'], boxes: 0.35, dormers: 0.4 },
    { kind: K.boards, walls: 'north', roofs: ['tile', 'plum', 'slate'], forms: ['gable', 'hoist', 'eaves'], floors: [2, 3, 3], front: 5.4, pitch: [1, 1.25], windows: [OPENING.casement], trees: ['round', 'pine', 'bush'], base: '#a08f98', heads: true },
    { kind: K.stone, walls: 'honey', plainWalls: 'lime', roofs: ['slate'], forms: ['eaves', 'gable', 'mansard'], floors: [2, 3, 3], front: 5.6, pitch: [0.8, 1], windows: [OPENING.sash], trees: ['round', 'blossom'], heads: true, boxes: 0.4, dormers: 0.5 },
  ],
  hill: [
    { kind: K.plaster, walls: 'ochre', roofs: ['tile'], forms: ['eaves', 'hip', 'gable'], floors: [2, 3, 3], front: 5.2, pitch: [0.5, 0.65], shutters: ['#4f6b58', '#5f6f86', '#7a4a40'], windows: [OPENING.casement, OPENING.arched], trees: ['cypress', 'cypress', 'umbrella'], balconies: 0.35, boxes: 0.3 },
    { kind: K.plaster, walls: 'lime', roofs: ['tile', 'slate'], forms: ['eaves', 'gable', 'hip'], floors: [2, 2, 3], front: 5, pitch: [0.6, 0.8], shutters: ['#3f6b80', '#4f7a6a'], windows: [OPENING.casement], trees: ['cypress', 'umbrella', 'blossom'], boxes: 0.4, balconies: 0.25 },
    { kind: K.stone, walls: 'honey', plainWalls: 'ochre', roofs: ['tile', 'moss'], forms: ['gable', 'eaves', 'hip'], floors: [2, 3, 3], front: 5.3, pitch: [0.6, 0.85], shutters: ['#5f7a6a', '#6f5f7a'], windows: [OPENING.casement, OPENING.arched], trees: ['cypress', 'poplar', 'round'], balconies: 0.2, heads: true },
  ],
  canal: [
    { kind: K.brick, walls: 'brick', plainWalls: 'lime', roofs: ['tile', 'plum'], forms: ['step', 'bell', 'hoist'], floors: [3, 3, 4], front: 4.7, pitch: [1.1, 1.35], windows: [OPENING.sash], trees: ['round', 'poplar'], heads: true },
    { kind: K.plaster, walls: 'pastel', roofs: ['tile'], forms: ['bell', 'step', 'gable'], floors: [3, 3, 4], front: 4.6, pitch: [1.1, 1.3], windows: [OPENING.sash], trees: ['round', 'poplar', 'blossom'], heads: true, boxes: 0.25 },
    { kind: K.plaster, walls: 'ochre', roofs: ['tile'], forms: ['hip', 'eaves', 'hip'], floors: [3, 3, 4], front: 5.2, pitch: [0.45, 0.6], shutters: ['#4f6b58', '#46657a'], windows: [OPENING.arched, OPENING.arched, OPENING.casement], trees: ['cypress', 'round'], balconies: 0.45, bands: true, boxes: 0.3 },
  ],
  garden: [
    { kind: K.plaster, walls: 'stucco', roofs: ['slate'], forms: ['mansard', 'eaves', 'mansard'], floors: [2, 3, 3], front: 5.5, pitch: [0.8, 0.95], windows: [OPENING.sash], trees: ['round', 'round', 'blossom'], bays: 0.6, bands: true, heads: true, dormers: 0.8 },
    { kind: K.brick, walls: 'brick', plainWalls: 'stucco', roofs: ['slate'], forms: ['eaves', 'mansard', 'gable'], floors: [2, 3, 3], front: 5.4, pitch: [0.85, 1], windows: [OPENING.sash], trees: ['round', 'blossom'], bays: 0.55, heads: true, dormers: 0.7 },
    { kind: K.stone, walls: 'honey', roofs: ['slate', 'moss'], forms: ['mansard', 'eaves', 'gable'], floors: [2, 3, 3], front: 5.6, pitch: [0.85, 1], windows: [OPENING.sash, OPENING.arched], trees: ['round', 'poplar', 'blossom'], bands: true, heads: true, dormers: 0.8, bays: 0.25 },
  ],
  fishing: [
    { kind: K.plaster, walls: 'lime', roofs: ['slate', 'thatch'], forms: ['eaves', 'gable', 'eaves'], floors: [1, 2, 2], front: 5.6, pitch: [0.95, 1.15], windows: [OPENING.casement], trees: ['bush', 'round', 'pine'], dormers: 0.7, boxes: 0.3 },
    { kind: K.boards, walls: 'north', roofs: ['slate', 'plum'], forms: ['gable', 'hoist', 'gable'], floors: [2, 2, 2], front: 5.2, pitch: [1.1, 1.35], windows: [OPENING.casement], trees: ['pine', 'pine', 'bush'], base: '#a08f98', heads: true },
    { kind: K.plaster, walls: 'pastel', roofs: ['slate', 'tile'], forms: ['gable', 'eaves', 'gable'], floors: [2, 2, 3], front: 5, pitch: [1.05, 1.25], shutters: ['#3f6b80', '#8a4f48', '#4f7a63'], windows: [OPENING.casement, OPENING.sash], trees: ['bush', 'round', 'pine'], boxes: 0.4 },
  ],
  market: [
    { kind: K.brick, walls: 'brick', plainWalls: 'pastel', roofs: ['tile', 'plum'], forms: ['hoist', 'step', 'gable'], floors: [3, 3, 4], front: 5.2, pitch: [1.1, 1.3], windows: [OPENING.arched, OPENING.sash], trees: ['round', 'poplar'], heads: true },
    { kind: K.plaster, walls: 'pastel', roofs: ['tile'], forms: ['gable', 'bell', 'step'], floors: [2, 3, 3], front: 5.2, pitch: [1, 1.3], shutters: ['#5f7a5a', '#8a4f48', '#4f6b78'], windows: [OPENING.casement], trees: ['round', 'blossom', 'poplar'], boxes: 0.4 },
    { kind: K.stone, walls: 'honey', plainWalls: 'lime', roofs: ['slate', 'tile'], forms: ['step', 'eaves', 'gable'], floors: [2, 3, 3], front: 5.4, pitch: [1, 1.15], windows: [OPENING.sash, OPENING.arched], trees: ['round', 'poplar'], heads: true, dormers: 0.5 },
  ],
}

/** How one town builds, drawn from its own number: its walls, its roofs and its trees. */
export interface Style {
  front: number
  trees: readonly Tree[]
  low: boolean
  wall(r: Dice): Ink
  roof(r: Dice): Ink
  door(r: Dice): string
  /** The stone of its quays and garden walls. */
  stone: Ink
  greens: readonly [Ink, Ink]
  sand: Ink
  /** An ordinary house of the town: everything but its width and which sides it shares. */
  house(r: Dice): Omit<House, 'wide' | 'party'>
}

const GREENS = [['#5a7a3e', '#7c9148'], ['#4f7544', '#73904c'], ['#6b8042', '#90964c'], ['#567c48', '#7f9a50']]

export function styleOf(character: Character, look: number): Style {
  const r = dice(look)
  const way = r.pick(WAYS[character])
  const walls = r.shuffle(WALLS[way.walls]).slice(0, 5)
  const others = way.plainWalls ? r.shuffle(WALLS[way.plainWalls]).slice(0, 3) : []
  const [roofKind, tones] = ROOFS[r.pick(way.roofs)]
  const roofs = r.shuffle(tones).slice(0, 3)
  const shutters = way.shutters && r.shuffle(way.shutters).slice(0, 2)
  const [low, high] = r.pick(GREENS)
  const trim = r.pick(TRIMS)
  const wall = (q: Dice) => (others.length && q.chance(0.26) ? ink(K.plaster, q.pick(others)) : ink(way.kind, q.pick(walls)))
  const roof = (q: Dice) => ink(roofKind, q.pick(roofs), Math.floor(q() * 9))
  return {
    front: way.front, trees: way.trees, low: character === 'fishing', wall, roof,
    door: (q) => q.pick(DOORS),
    stone: ink(K.stone, r.pick(['#a08f98', '#ab968e', '#9c9296'])),
    greens: [ink(K.ground, low), ink(K.ground, high)],
    sand: ink(K.ground, r.pick(['#cdae94', '#c4a090', '#d8bd9d'])),
    house(q) {
      const form = q.pick(way.forms)
      return {
        deep: q.between(6.6, 7.8), floors: q.pick(way.floors), storey: q.between(2.7, 3), wall: wall(q), roof: roof(q), form, pitch: q.between(...way.pitch), trim, door: q.pick(DOORS),
        windows: q.pick(way.windows), every: q.between(1.9, 2.3), shutters: shutters && q.chance(0.75) ? q.pick(shutters) : null, boxes: q.chance(0.6) ? (way.boxes ?? 0.12) : 0, hue: q.pick(['#d3435a', '#e7a04f', '#e9dfe6', '#b86aa8']),
        balcony: q.chance(way.balconies ?? 0), bays: q.chance(way.bays ?? 0), heads: way.heads ?? q.chance(0.4), bands: way.bands, dormers: q.chance(way.dormers ?? 0.2) ? 2 : 0, base: way.base ? ink(K.stone, way.base) : null,
      }
    },
  }
}
