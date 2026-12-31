// The shape of the land: a coarse grid kept exactly, and a picture of what it leaves out, for the shading.
import { clamp, rank, reader, smaller } from './fields.mjs'
import { packHeights } from '../pack.mjs'

export function reliefOf(height, size, step, grid = 512) {
  const k = size / grid
  const kept = Float32Array.from(smaller(height, size, grid), (metres) => Math.round(metres / step) * step)
  const at = reader(kept, grid, grid)
  const rest = Float32Array.from(height, (metres, i) => metres - at(((i % size) + 0.5) / k - 0.5, (Math.floor(i / size) + 0.5) / k - 0.5))
  const span = Math.max(step, rank(rest.filter((_, i) => i % 37 === 0).map(Math.abs), 0.998))
  return {
    land: packHeights(kept, [grid, grid], step, { folded: true }),
    span: Number(span.toFixed(3)),
    picture: Uint8Array.from(rest, (metres) => Math.round(clamp((metres / span) * 0.5 + 0.5) * 255)),
  }
}
