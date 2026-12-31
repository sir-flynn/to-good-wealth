import { type Lie, onMap } from '../../maps/where'
import type { Relief } from './level'

/** The heights one map carries, in metres above the sea, its rows from the north down. */
export interface Heights { data: Float32Array; width: number; height: number; /** Metres from its middle to an edge. */ half: number; lie: Lie }

/** A place may lie so much of a map's width from its middle, and still have this share of the half on every side. */
const SURE = 0.58

/** Reads the heights the maps carry, from the first that reaches a spot. The nearest map comes first. */
export function reliefOf(maps: readonly Heights[]): Relief {
  const read = ({ data, width, height, half, lie }: Heights, x: number, z: number): number | null => {
    const [right, down] = onMap(lie, x, z)
    const [a, b] = [(right / half * 0.5 + 0.5) * width - 0.5, (down / half * 0.5 + 0.5) * height - 0.5]
    const [p, q] = [Math.floor(a), Math.floor(b)]
    if (p < 0 || q < 0 || p > width - 2 || q > height - 2) return null
    const at = (u: number, v: number) => data[v * width + u]
    const [s, t] = [a - p, b - q]
    return (at(p, q) * (1 - s) + at(p + 1, q) * s) * (1 - t) + (at(p, q + 1) * (1 - s) + at(p + 1, q + 1) * s) * t
  }
  return {
    height(x, z) {
      for (const map of maps) {
        const found = read(map, x, z)
        if (found !== null) return found
      }
      return 0
    },
    reach: Math.max(...maps.map(({ half }) => half)) * SURE,
  }
}
