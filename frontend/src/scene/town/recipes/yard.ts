// What fills the ground beside a building, so that no part of a block is ever bare.
import type { Bag } from '../kit/bag'
import type { Dice } from '../kit/dice'
import { BLOOMS, K, STONE, TIMBER, WOOD, ink, plain } from '../kit/inks'
import { boat } from '../kit/boats'
import { pot } from '../kit/openings'
import { barrel, bench, fence, person, table } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import type { Style } from '../styles'

export interface Patch { x0: number; x1: number; z0: number; z1: number; r: Dice; style: Style }
/** Something with a trunk, whatever grows wild here. */
const treeOf = (style: Style, r: Dice) => { const kind = r.pick(style.trees); return kind === 'bush' ? 'fruit' : kind }
const edges = ({ x0, x1, z0, z1 }: Patch) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const

/** A garden with a path, beds, a tree and somewhere to sit. */
export function garden(bag: Bag, patch: Patch, { open = false }: { open?: boolean } = {}) {
  const { x0, x1, z0, z1, r, style } = patch
  const [wide, deep, cx, cz] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2]
  if (wide < 0.9 || deep < 0.9) return
  bag.paint('lawn', edges(patch))
  const wall = r.chance(0.5)
  if (!open) {
    for (const [a, b] of [[x0, cx - 0.7], [cx + 0.7, x1]]) if (b - a > 0.4) {
      if (wall) fence(bag, [a, z1], [b, z1], style.stone, 'wall', 0.7)
      else hedge(bag, a, b, z1 - 0.4, z1, 0.85)
    }
    if (wide > 3) { hedge(bag, x0, x0 + 0.4, z0, z1 - 0.4, 0.95); hedge(bag, x1 - 0.4, x1, z0, z1 - 0.4, 0.95) }
    hedge(bag, x0, x1, z0, z0 + 0.4, 1.1)
  }
  if (wide > 3) bag.paint('flags', [[cx - 0.55, z0 + deep * 0.4], [cx + 0.55, z0 + deep * 0.4], [cx + 0.55, z1 + 0.4], [cx - 0.55, z1 + 0.4]])
  for (const s of [-1, 1]) {
    const [a, b] = [cx + s * wide * 0.28 - wide * 0.13, cx + s * wide * 0.28 + wide * 0.13]
    hedge(bag, a, b, z1 - Math.min(1.7, deep * 0.35), z1 - 0.7, 0.42, r.pick(BLOOMS))
  }
  if (Math.min(wide, deep) > 2) {
    const kind = treeOf(style, r)
    tree(bag, cx + (r() - 0.5) * wide * 0.3, 0, z0 + deep * 0.3, kind, Math.min(r.between(4, 5.6), Math.min(wide, deep) * 1.5), r)
  }
  if (wide > 3.4 && deep > 4) {
    if (r.chance(0.5)) bench(bag, cx - wide * 0.24, cz + 0.4, 0.3)
    else table(bag, cx + wide * 0.22, cz + 0.2, plain(r.pick(BLOOMS)))
  }
  for (let i = 0; i < 3; i++) tree(bag, r.between(x0 + 0.5, x1 - 0.5), 0, r.between(z0 + 0.5, cz), 'bush', r.between(0.7, 1.2), r)
}

/** A paved yard: pots, a tree in a tub, barrels. */
export function court(bag: Bag, patch: Patch) {
  const { x0, x1, z0, z1, r, style } = patch
  bag.paint('flags', edges(patch))
  if (Math.min(x1 - x0, z1 - z0) < 1.4) return
  for (const x of [x0 + 0.5, x1 - 0.5]) pot(bag, x, z1 - 0.4, r.pick(BLOOMS), 1.1)
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  bag.lathe(cx, cz, [[1, 0], [1, 0.45], [0.86, 0.45], [0, 0.38]], STONE, 10)
  tree(bag, cx, 0.3, cz, treeOf(style, r), Math.min(4.6, (x1 - x0) * 1.1), r)
  barrel(bag, x0 + 0.5, z0 + 0.7)
  if (x1 - x0 > 3.6) bench(bag, cx + 1.7, cz, -0.4, 1.4)
}

type Ground = 'orchard' | 'meadow' | 'allotment' | 'boatyard'
/** What grows where nothing has been built: always somewhere that somebody looks after. */
export const GROUNDS: Record<Ground, (bag: Bag, patch: Patch) => void> = {
  orchard(bag, { x0, x1, z0, z1, r, style }) {
    const [nx, nz] = [Math.max(2, Math.round((x1 - x0) / 3.8)), Math.max(2, Math.round((z1 - z0) / 4))]
    const blossom = r.chance(0.4)
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 5 !== 4) tree(bag, x0 + ((x1 - x0) * (i + 0.5 + (r() - 0.5) * 0.22)) / nx, 0, z0 + ((z1 - z0) * (j + 0.5 + (r() - 0.5) * 0.22)) / nz, blossom ? 'blossom' : 'fruit', r.between(3, 4.1), r)
    fence(bag, [x0, z1], [(x0 + x1) / 2 - 0.9, z1], style.stone, 'wall', 0.65)
    fence(bag, [(x0 + x1) / 2 + 0.9, z1], [x1, z1], style.stone, 'wall', 0.65)
    bag.rod([x1 - 2, 0, z1 - 1.8], [x1 - 2.1, 3, z1 - 3], 0.05, 0.04, TIMBER)
    bag.rod([x1 - 1.5, 0, z1 - 1.8], [x1 - 1.7, 3, z1 - 3], 0.05, 0.04, TIMBER)
    bag.lathe(x1 - 3, z1 - 1.4, [[0.3, 0], [0.38, 0.4], [0, 0.46]], plain('#c9483c'), 8)
  },
  meadow(bag, { x0, x1, z0, z1, r, style }) {
    fence(bag, [x0, z1], [x1, z1], WOOD, 'rails', 0.95)
    for (let i = 0; i < 4; i++) {
      const [x, z] = [r.between(x0 + 1.4, x1 - 1.4), r.between(z0 + 2, z1 - 1.4)]
      bag.blob([x, 0.62, z], [0.36, 0.34, 0.55], plain('#efe6df'), r, 0.1, 1)
      bag.blob([x + 0.05, 0.75, z + 0.55], [0.15, 0.17, 0.2], plain('#4a3a48'), undefined, 0, 0)
      if (bag.shows(0.25)) for (const [u, v] of [[-0.18, -0.3], [0.18, -0.3], [-0.18, 0.3], [0.18, 0.3]]) bag.box([x + u - 0.05, x + u + 0.05], [0, 0.4], [z + v - 0.05, z + v + 0.05], plain('#4a3a48'), 'tb')
    }
    for (let i = 0; i < 3; i++) hedge(bag, ...(() => { const [x, z] = [r.between(x0 + 1, x1 - 2.6), r.between(z0 + 1, z1 - 2)]; return [x, x + 1.8, z, z + 0.8] as const })(), 0.22, r.pick(BLOOMS))
    tree(bag, x0 + 2, 0, z0 + 2, treeOf(style, r), 5.4, r)
    tree(bag, x1 - 1.8, 0, z0 + 1.7, 'bush', 1.8, r)
    tree(bag, x1 - 4, 0, z0 + 1.2, 'round', 4.4, r)
  },
  allotment(bag, { x0, x1, z0, z1, r }) {
    const n = Math.max(2, Math.floor((x1 - x0 - 3.4) / 2.2))
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.7 + i * 2.2
      bag.paint('earth', [[x, z0 + 1], [x + 1.6, z0 + 1], [x + 1.6, z1 - 1], [x, z1 - 1]])
      for (let j = 0; j < 3; j++) {
        const [a, b] = [z0 + 1.2 + j * ((z1 - z0 - 2.4) / 3), z0 + 1 + (j + 0.86) * ((z1 - z0 - 2.4) / 3)]
        const what = r()
        if (what < 0.4) hedge(bag, x + 0.2, x + 1.4, a, b, 0.4, r.pick(['#8fae5a', '#c9d06a', '#d3435a', '#7a9a58']))
        else if (what < 0.75) for (let z = a + 0.3; z < b; z += 0.8) for (const u of [0.45, 1.15]) bag.blob([x + u, 0.2, z], [0.32, 0.26, 0.32], ink(K.leaf, r.pick(['#8fae72', '#7a9a6a'])), undefined, 0, 0)
        else for (let z = a + 0.4; z < b; z += 1.1) for (const u of [0.35, 1.25]) { bag.rod([x + u, 0, z], [x + 0.8, 2, z], 0.03, 0.03, TIMBER, 3); if (u < 1) bag.blob([x + 0.8, 1.1, z], [0.35, 0.85, 0.3], ink(K.leaf, '#6f8f4a'), r, 0.2, 0) }
      }
    }
    // a shed, a water butt and whoever is digging
    const x = x1 - 1.5
    bag.box([x - 1.1, x + 1.1], [-0.4, 2], [z0 + 0.5, z0 + 2.5], ink(K.boards, r.pick(['#6f8a7a', '#8a6a58', '#7d95a8']), 0.2, 1))
    bag.quad([x - 1.3, 1.95, z0 + 2.75], [x + 1.3, 1.95, z0 + 2.75], [x + 1.3, 2.5, z0 + 0.3], [x - 1.3, 2.5, z0 + 0.3], ink(K.slate, '#5a5168'))
    bag.shade(x - 1.1, x + 1.1, z0 + 0.5, z0 + 2.5, 2.2)
    barrel(bag, x - 1.5, z0 + 2, '#3f6b63')
    person(bag, x - 0.4, z1 - 2, '#5d6f5a', 2.4)
    fence(bag, [x0, z1], [x1 - 2.4, z1], TIMBER, 'pickets', 0.8)
  },
  boatyard(bag, { x0, x1, z0, z1, r }) {
    const cx = (x0 + x1) / 2
    bag.paint('earth', [[x0 + 0.4, z0 + 1.5], [x1 - 0.4, z0 + 1.5], [x1 - 0.4, z1], [x0 + 0.4, z1]])
    const hulls = ['#3f6b80', '#a6483e', '#d9a058', '#4f7a63']
    bag.at(x0 + 3, 0.75, (z0 + z1) / 2 + 0.4, 0.15, () => { boat(bag, 'fishing', r.pick(hulls), 1, 0); for (const z of [-2.2, 1.6]) bag.box([-1.5, 1.5], [-0.75, -0.35], [z - 0.15, z + 0.15], WOOD) })
    bag.shade(x0 + 1.6, x0 + 4.4, z0 + 1.6, z1 - 0.8, 1.9)
    for (let i = 0; i < (x1 - x0 > 10 ? 2 : 1); i++) bag.at(cx + 2 + i * 2.6, 0.35, z1 - 3 + (i % 2), -0.3 + i * 0.5, () => boat(bag, 'row', r.pick(hulls), 1, 0))
    // an open shed with ribs of a new boat in it
    const [a, b] = [cx + 0.6, x1 - 0.3]
    for (const x of [a, (a + b) / 2, b]) bag.rod([x, 0, z0 + 3.4], [x, 2.7, z0 + 3.4], 0.09, 0.09, TIMBER)
    bag.box([a, b], [-0.3, 2.7], [z0 + 0.3, z0 + 0.5], ink(K.boards, '#7d6a78', 0.24, 1))
    bag.quad([a - 0.3, 2.6, z0 + 3.8], [b + 0.3, 2.6, z0 + 3.8], [b + 0.3, 3.5, z0 + 0.1], [a - 0.3, 3.5, z0 + 0.1], ink(K.slate, '#5a5168'))
    bag.shade(a, b, z0 + 0.3, z0 + 3.6, 3)
    bag.at((a + b) / 2, 0.5, z0 + 2.1, Math.PI / 2, () => boat(bag, 'row', '#c79f86', 1, 0))
    for (let i = 0; i < 5; i++) bag.rod([x0 + 0.6, 0.15 + i * 0.12, z0 + 0.8 + (i % 2) * 0.2], [x0 + 5, 0.15 + i * 0.12, z0 + 0.8 + (i % 2) * 0.2], 0.09, 0.09, TIMBER, 5)
    person(bag, cx + 0.8, (z0 + z1) / 2, '#7a8fa8', -1.2)
    tree(bag, x1 - 0.8, 0, z1 - 0.8, 'bush', 1.2, r)
  },
}
