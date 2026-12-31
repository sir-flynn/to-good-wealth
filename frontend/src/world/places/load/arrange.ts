import { ballOf, type Crowd, type Model, type Part } from '../kit/parts'
import { chance, type Random } from '../kit/random'

/** Woods are drawn a slice at a time, like a cake, so that those behind the camera cost nothing. */
const SLICES = 8

/** The same crowd with its members in another order, or only some of them. */
function pick({ matrices, colours }: Crowd, order: readonly number[]): Crowd {
  const take = (from: Float32Array, size: number) => {
    const taken = new Float32Array(order.length * size)
    order.forEach((i, at) => taken.set(from.subarray(i * size, (i + 1) * size), at * size))
    return taken
  }
  return { count: order.length, matrices: take(matrices, 16), colours: colours && take(colours, 3) }
}

function shuffled(count: number, random: Random): number[] {
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

/**
 * Lays a model out for drawing. Nothing is added or lost. Woods are cut into slices about a spot, and those that may be thinned are
 * shuffled first, so that leaving out the last few thins them evenly.
 */
export function arrange({ shapes, parts }: Model, [x, z]: readonly [x: number, z: number]): Model {
  const random = chance(1)
  const slices = (part: Part): Part[] => {
    const { crowd } = part
    if (!crowd || !part.wood) return [part]
    const order = part.spare === 'wood' ? shuffled(crowd.count, random) : Array.from({ length: crowd.count }, (_, i) => i)
    const sliceOf = (i: number) => Math.min(SLICES - 1, Math.floor((Math.atan2(crowd.matrices[i * 16 + 14] - z, crowd.matrices[i * 16 + 12] - x) / Math.PI + 1) / 2 * SLICES))
    return Array.from({ length: SLICES }, (_, slice) => order.filter((i) => sliceOf(i) === slice)).filter((those) => those.length).map((those) => {
      const some = pick(crowd, those)
      return { ...part, crowd: some, ball: ballOf(shapes[part.shape], some) }
    })
  }
  return { shapes, parts: parts.flatMap(slices) }
}
