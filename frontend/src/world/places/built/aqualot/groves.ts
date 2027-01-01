import { Color } from 'three'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Work } from '../kind'

// Trees as they are seen from half a mile off: crowns that stand close, in groups, with their feet in the slope. The kit's own trees have a
// stem and a few sprays there, which hang over a hill like birds.

type Lobe = readonly [x: number, y: number, z: number, wide: number, high: number]
const LOBES: Record<string, readonly Lobe[]> = {
  grove: [[-0.16, 0.36, 0, 0.74, 0.64], [0.5, 0.26, 0.24, 0.56, 0.5]],
  copse: [[0, 0.34, 0, 0.82, 0.62]],
  pine: [[0, 0.82, 0, 0.84, 0.18], [0.42, 0.74, 0.3, 0.52, 0.15], [-0.44, 0.76, -0.24, 0.54, 0.16]],
  spire: [[0, 0.42, 0, 0.16, 0.58]],
  palm: [[0, 0.84, 0, 0.3, 0.15], [0.02, 0.93, 0.02, 0.17, 0.1]],
}
export type Grove = keyof typeof LOBES

/** Crowns a unit high and a unit wide from the middle: few corners, each pushed in or out a little, so that no edge is round. */
function crowns(kind: string, round: number): Shape {
  const random = chance(kind.length * 31)
  const [position, normal, index]: [number[], number[], number[]] = [[], [], []]
  const corner = (p: readonly number[], n: readonly number[]) => {
    const long = Math.hypot(...n)
    position.push(...p)
    normal.push(...n.map((each) => each / long))
    return position.length / 3 - 1
  }
  const lobes = round > 5 ? LOBES[kind] : LOBES[kind].slice(0, 1)
  for (const [x, y, z, wide, high] of lobes) {
    const [low, up] = [[-0.6, 0.86], [0.5, 0.86]].map(([rise, out], j) => Array.from({ length: round }, (_, i) => {
      const [a, push] = [(i + j * 0.5) / round * 2 * Math.PI, 0.74 + random() * 0.46]
      return corner([x + Math.cos(a) * out * wide * push, y + rise * high, z + Math.sin(a) * out * wide * push], [Math.cos(a) * out, rise + 0.35, Math.sin(a) * out])
    }))
    const top = corner([x + wide * 0.2, y + high * 0.9, z - wide * 0.14], [0, 1, 0])
    for (let i = 0; i < round; i++) {
      const m = (i + 1) % round
      // the upper row stands half a step round from the one under it
      index.push(low[m], low[i], up[i], low[m], up[i], up[m], up[m], up[i], top)
    }
  }
  if (kind === 'pine' || kind === 'palm') {
    const r = kind === 'palm' ? 0.022 : 0.045
    const [foot, head] = [0, 0.76].map((y) => [0, 1, 2].map((i) => { const a = i / 3 * 2 * Math.PI; return corner([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)]) }))
    for (const [i, m] of [[0, 1], [1, 2], [2, 0]]) index.push(foot[m], foot[i], head[i], foot[m], head[i], head[m])
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3) }, index)
}

export interface Crown { at: readonly [u: number, v: number]; y: number; high: number; wide?: number; kind?: Grove }
const GREENS = ['#4d6a2c', '#5a7433', '#3f5c2b', '#68793c', '#4a6236']

/** Plants them: on a small screen fewer and plainer, a little larger to fill the same ground. */
export function grove({ to, whole, detail }: Work, trees: readonly Crown[], name = 'groves') {
  const random = chance(trees.length + 5)
  const keep = whole ? 1 : detail.shadows ? 2 : 4
  for (const kind of Object.keys(LOBES)) {
    const own = trees.filter((each) => (each.kind ?? 'grove') === kind).filter((_, i) => i % keep === 0)
    const grown = 1 + (keep - 1) * 0.13
    const stands = own.map(({ at: [u, v], y, high, wide = high * (kind === 'pine' ? 0.5 : kind === 'spire' || kind === 'palm' ? 1 : 0.72) }): Stand => ({
      at: [u, y - high * 0.06, v], turn: random() * 6.28, size: [wide * grown, high, wide * grown], colour: new Color(GREENS[Math.floor(random() * GREENS.length)]).multiplyScalar(0.85 + random() * 0.35),
    }))
    if (stands.length) to.crowd(to.shape(`crowns ${kind}`, () => crowns(kind, whole ? 6 : 5)), stands, { name: `${name} ${kind}`, frame: 'building', finish: 'grove' })
  }
}
