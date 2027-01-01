import { Color } from 'three'
import { type Kind, NATURE } from '../plants/kinds'
import { type Sort, sortFor, tinted } from './planting'
import type { Stand } from '../parts'
import type { Random } from '../random'
import type { Ground } from './survey'

/** One crown the survey found, in metres. */
export interface Found { x: number; z: number; y: number; h: number; r: number }
/** Close to the building, near it, and far off. */
export type Ring = 2 | 1 | 0
export interface Grove { kind: Kind; ring: Ring; stands: Stand[]; /** As plainly as on the smallest screens, whatever the level. */ sketched?: true }

export interface Wood {
  random: Random
  /** The middle of what is looked at, on the map. */
  middle: readonly [x: number, z: number]
  /** 1 for every tree. */
  share: number
  /** How many of the taller trees are firs, 0 to 1, where that is known of the country. Without it their shape and spot say. */
  firs?: number
  /** The kinds that grow there, in place of firs and broad ones. */
  mix?: readonly Sort[]
  /** Where trees stand close by, besides round the middle. */
  close(tree: Found): boolean
  /** No tree is planted here, because something made by hand stands there or the survey took a wall for one. */
  bare(tree: Found): boolean
  /** Shrubs to plant instead of a tree, or null. */
  bank(tree: Found, random: Random): Found[] | null
}

const [CLOSE, NEAR, WIDE] = [150, 340, 650]
const FIELDS = 6

/** The survey's crowns: x and z in tenths of a metre, base and height in twentieths, radius in fiftieths, and how rough it is. */
const read = (list: Int16Array, i: number): Found => ({ x: list[i] / 10, z: list[i + 1] / 10, y: list[i + 2] / 20, h: list[i + 3] / 20, r: list[i + 4] / 50 })

/** One spike by itself on open ground is more likely a post, or a slip of the survey. */
function alone(list: Int16Array, i: number): boolean {
  const REACH = 320
  for (let j = 0; j < list.length; j += FIELDS) if (j !== i && Math.abs(list[j] - list[i]) < REACH && Math.abs(list[j + 1] - list[i + 1]) < REACH) return false
  return true
}

function tint(kind: Grove['kind'], random: Random): Color {
  const t = random()
  const [g, b] = [0.85 + random() * 0.25, 0.72 + random() * 0.25]
  if (kind === 'fir') return new Color(1.5 + t * 0.5, 1.45 + t * 0.35, 1.25 + t * 0.3)
  if (kind === 'laurel') return new Color(0.8 + t * 0.3, 0.9 + t * 0.2, 0.85)
  if (kind === 'broad' && t > 0.95) return new Color(1.25, 0.62, 0.5) // a copper beech
  if (kind === 'bush' && t > 0.86) return new Color(1.9, 0.8, 1.3) // one in flower
  return new Color(0.78 + t * 0.42, g, b)
}

type Mixed = Found & { colour?: Color }

/** Plants every crown the survey found, as tall and as wide as it is. */
export function plantTrees(list: Int16Array, ground: Ground, { random, middle, share, firs, mix, close, bare, bank }: Wood): Grove[] {
  const groves = new Map<string, { kind: Grove['kind']; ring: Ring; trees: Mixed[] }>()
  const put = (kind: Grove['kind'], ring: Ring, tree: Mixed) => {
    const key = `${kind}${ring}`
    const grove = groves.get(key) ?? { kind, ring, trees: [] }
    grove.trees.push(tree)
    groves.set(key, grove)
  }
  for (let i = 0; i < list.length; i += FIELDS) {
    const tree = read(list, i)
    const { x, z, h, r } = tree
    const far = Math.hypot(x - middle[0], z - middle[1])
    if (random() > share * (far > WIDE ? 0.8 : 1) || bare(tree)) continue
    const shrubs = bank(tree, random)
    if (shrubs) {
      for (const shrub of shrubs) put('laurel', 2, shrub)
      continue
    }
    const ring = far < CLOSE || close(tree) ? 2 : far < NEAR ? 1 : 0
    if (mix) {
      const { kind, tint: of } = sortFor(mix, h, random)
      const { wide, most } = NATURE[kind]
      const high = Math.min(h, most)
      // as wide as the survey has it, but never out of all proportion to its kind
      put(kind, ring, { ...tree, h: high, r: Math.min(high * wide * 1.5, Math.max(high * wide * 0.8, r)), colour: tinted(random, of) })
      continue
    }
    if (firs === undefined && h > 9 && far > 240 && alone(list, i)) continue
    const kind = h < 3.6 ? 'bush' : firs !== undefined ? (random() < firs ? 'fir' : 'broad') : h / r > 5.4 || (h > 15 && z < -40 && random() < 0.8) || (h > 17 && random() < 0.5) ? 'fir' : 'broad'
    const fir = kind === 'fir'
    put(kind, ring, { ...tree, r: Math.max(r * (fir ? 1 : 1.12), h * (fir ? 0.21 : 0.36)) })
  }
  return [...groves.values()].map(({ kind, ring, trees }) => ({
    kind, ring, stands: trees.map(({ x, y, z, h, r, colour }): Stand => ({
      at: [x, Math.min(y, ground(x, z)) - 0.1, z], turn: random() * 6.3, size: [r, h, r], colour: colour ?? tint(kind, random),
    })),
  }))
}
