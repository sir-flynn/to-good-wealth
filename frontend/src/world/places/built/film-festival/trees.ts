import { chance } from '../../kit/random'
import { grow, NATURE } from '../../kit/plants/kinds'
import { type Shape, shapeOf } from '../../kit/shape'
import type { Finesse } from '../../kit/plants/crowns'
import { standOf, tinted } from '../../kit/land/planting'
import type { Work } from '../kind'
import type { Spot } from '../../kit/building/Faces'

/** Where the crown of the kit's date palm begins, and how far from its middle its stem ends, for one that reaches one metre. */
const [HEAD, STEM] = [0.8, 0.2]

/** The kit's date palm with a stem half as thick, and a second, smaller crown within the first. */
function slender(shape: Shape, full: boolean): Shape {
  const { position } = shape.attributes
  const at = position.array
  const many = at.length / 3
  const [foot, crown]: number[][] = [[], []]
  const corners = shape.index ?? Uint32Array.from({ length: many }, (_, i) => i)
  const stem = (i: number) => Math.hypot(at[i * 3], at[i * 3 + 2]) < STEM && at[i * 3 + 1] < HEAD + 0.02
  for (let i = 0; i < corners.length; i += 3) {
    const three = [corners[i], corners[i + 1], corners[i + 2]]
    ;(three.every(stem) ? foot : crown).push(...three)
  }
  const attributes = Object.fromEntries(Object.entries(shape.attributes).map(([name, { array, size }]) => {
    const twice = new Float32Array(array.length * (full ? 2 : 1))
    twice.set(array)
    if (full) twice.set(array, array.length)
    return [name, { array: twice, size }]
  }))
  const [points, ways] = [attributes.position.array, attributes.normal.array]
  for (const i of new Set(foot)) for (const axis of [0, 2]) points[i * 3 + axis] = at[i * 3 + axis] * (0.5 + 0.16 * Math.max(0, 1 - at[i * 3 + 1] / 0.12))
  if (full) { // turned a little, smaller and higher
    const [c, s] = [Math.cos(0.31), Math.sin(0.31)]
    for (let i = many; i < many * 2; i++) for (const [list, size, lift] of [[points, 0.82, 0.03], [ways, 1, 0]] as const) {
      const [x, y, z] = [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]]
      list[i * 3] = (x * c + z * s) * size
      list[i * 3 + 1] = size < 1 ? HEAD + (y - HEAD) * size * 1.5 + lift : y
      list[i * 3 + 2] = (z * c - x * s) * size
    }
  }
  return shapeOf(attributes, [...foot, ...crown, ...(full ? crown.map((i) => i + many) : [])])
}

/** The palms of the sea front. `near` are those that somebody stands beside, and `lit` the light of lamps at their feet. */
export function palms({ to, at, detail }: Work, trees: readonly { at: Spot; high: number; y?: number }[], near = false, lit: readonly [number, number, number] = [1, 1, 1]) {
  const random = chance(trees.length * 7 + (near ? 1 : 0))
  const finesse: Finesse = near ? (detail.garden === 'whole' ? 2 : 1) : detail.garden === 'whole' ? 1 : 0
  const shape = (fine: Finesse, full: boolean) => to.shape(`sea front palm ${fine} ${full}`, () => slender(grow('date', fine), full))
  to.crowd(shape(finesse, finesse !== 0), trees.map(({ at: [u, v], high, y = at(u, v) }) => standOf('date', { at: [u, y - 0.1, v], high, wide: high * NATURE.date.wide, turn: random() * 6.3, tint: tinted(random, lit) })), {
    name: `own trees sea front${near ? ' near' : ''}`, frame: 'building', finish: 'leaves', casts: true, receives: true, ...(finesse && { afar: { shape: shape(0, false), beyond: 420 } }),
  })
}
