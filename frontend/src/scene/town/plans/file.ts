import type { Character } from '../describe'
import type { Rank } from '../weights'
import { RANKS } from '../weights'
import type { Spot } from '../kit/sums'
import type { Boat, Lot, Plan, Street, Work } from './plan'

/**
 * A plan as it is kept: whole centimetres, and whole tenths of a degree for turns. It is made once by tools/towns/make.mjs and looked at
 * by a person, so that no browser has to work out where a street runs, and none can work it out differently.
 */
export interface PlanFile {
  character: string
  name: string
  shores: { line: number[]; stone: string }[]
  /** Heights every two metres from the back left corner, row by row: two letters each, from A to p. */
  heights: { across: number; down: number; left: number; back: number; all: string }
  streets: { line: number[]; wide: number; kind: string; from: number }[]
  squares: { edge: number[]; from: number }[]
  lawns: number[][]
  blocks: number[][]
  folk: number[][]
  home: number[]
  office: number[]
  old: number[][]
  landmark: number[]
  works: Record<string, { line: number[]; is: number[] }>
  lamps: number[]
  trees: number[]
  boats: number[][]
  piers: number[][]
  bridges: number[][]
  flag: number[]
  stalls: number[]
}

/** Metres between two heights, and the metres one step of a height is worth. */
export const GRID = 2
export const STEP = 0.05
export const BOATS: readonly Boat['kind'][] = ['row', 'fishing', 'sail', 'barge', 'ferry']

const pairs = (list: readonly number[]): Spot[] => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2] / 100, list[i * 2 + 1] / 100])
const triples = (list: readonly number[]) => Array.from({ length: list.length / 3 }, (_, i) => list.slice(i * 3, i * 3 + 3))
const turned = (tenths: number) => (tenths * Math.PI) / 1800
const lot = ([x, z, turn, wide, deep, high, foot, bow]: readonly number[]): Lot => ({
  at: [x / 100, z / 100], turn: turned(turn), wide: wide / 100, deep: deep / 100, high: high / 100, foot: foot / 100, bow: bow / 100,
})
const rank = (at: number): Rank => RANKS[at]

/** Letters to heights and back: two of 48 letters make a number up to 2303. */
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuv'
export function readHeights({ across, down, all }: PlanFile['heights']) {
  const heights = new Float32Array(across * down)
  for (let i = 0; i < heights.length; i++) heights[i] = (LETTERS.indexOf(all[i * 2]) * 48 + LETTERS.indexOf(all[i * 2 + 1])) * STEP
  return heights
}

export function readPlan(file: PlanFile): Plan {
  const { across, down, left, back } = file.heights
  const heights = readHeights(file.heights)
  const height = (i: number, j: number) => heights[Math.min(down - 1, Math.max(0, j)) * across + Math.min(across - 1, Math.max(0, i))]
  return {
    character: file.character as Character,
    name: file.name,
    shores: file.shores.map(({ line, stone }) => ({ line: pairs(line), stone: [...stone].map((each) => each === '1') })),
    ground(x, z) {
      const [u, v] = [(x - left / 100) / GRID, (z - back / 100) / GRID]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const [f, g] = [u - i, v - j]
      return (height(i, j) * (1 - f) + height(i + 1, j) * f) * (1 - g) + (height(i, j + 1) * (1 - f) + height(i + 1, j + 1) * f) * g
    },
    streets: file.streets.map(({ line, wide, kind, from }) => ({ line: pairs(line), wide: wide / 100, kind: kind as Street['kind'], from: rank(from) })),
    squares: file.squares.map(({ edge, from }) => ({ edge: pairs(edge), from: rank(from) })),
    lawns: file.lawns.map(pairs),
    blocks: file.blocks.map(lot),
    folk: file.folk.map((each) => ({ lot: lot(each), from: rank(each[8]) })),
    home: lot(file.home),
    office: lot(file.office),
    old: file.old.map(lot),
    landmark: lot(file.landmark),
    works: Object.fromEntries(Object.entries(file.works).map(([name, { line, is: [turn, wide, deep, high, foot] }]): [string, Work] => [
      name, { line: pairs(line), turn: turned(turn), wide: wide / 100, deep: deep / 100, high: high / 100, foot: foot / 100 },
    ])),
    lamps: triples(file.lamps).map(([x, z, from]) => ({ at: [x / 100, z / 100], from: rank(from) })),
    trees: triples(file.trees).map(([x, z, room]) => ({ at: [x / 100, z / 100], room: room / 100 })),
    boats: file.boats.map(([kind, x, z, turn, from]) => ({ kind: BOATS[kind], at: [x / 100, z / 100], turn: turned(turn), from: rank(from) })),
    piers: file.piers.map(([ax, az, bx, bz, from]) => ({ a: [ax / 100, az / 100], b: [bx / 100, bz / 100], from: rank(from) })),
    bridges: file.bridges.map(([ax, az, bx, bz, from]) => ({ a: [ax / 100, az / 100], b: [bx / 100, bz / 100], from: rank(from) })),
    flag: [file.flag[0] / 100, file.flag[1] / 100],
    stalls: pairs(file.stalls),
  }
}
