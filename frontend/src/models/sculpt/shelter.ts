import { type BufferGeometry, DataUtils } from 'three'
import { PATTERN } from './finish'

/** A model seen from straight above, as pairs of half floats: how high the topmost surface is, and how flat and open it is there. */
export interface Shelter {
  values: Uint16Array<ArrayBuffer>
  /** How high anything at all reaches there, leaves and glass included, for the shade it throws: 255 is TALLEST. */
  crowns: Uint8Array<ArrayBuffer>
  /** 1 for each place where that surface is itself water. */
  pools: Uint8Array<ArrayBuffer>
  columns: number
  rows: number
  /** The corner with the least x and z, and the reach along each. */
  span: [x: number, z: number, width: number, depth: number]
}

/** Taller than any model on the water, in its own units. */
export const TALLEST = 2.55

/** Fine enough to tell a parapet from the roof behind it. */
const CELL = 0.018
const MOST_CELLS = 400
/** Steps no higher than this, such as open joints between slabs, still count as one flat surface. */
const LEVEL = 0.02
/** Cells to each side that must be level for water to stand somewhere. Eight around it, this far out, are asked. */
const REACH = 2
const NOTHING = -100
/** Triangles and cells that are looked at in one go. */
const AT_ONCE = 30_000

/** Leaves drip, so whatever is green keeps nothing dry. */
const isLeaf = (r: number, g: number, b: number) => g > r && g > b

function* drawTops({ attributes: { position, color, surface }, index }: BufferGeometry, tops: Float32Array, { crowns, pools, columns, rows, span: [x0, z0, width, depth] }: Shelter): Generator<void, void> {
  const [at, tint, finishes, corners] = [position.array, color.array, surface.array, index!.array]
  const [toColumn, toRow] = [columns / width, rows / depth]
  for (let t = 0; t < corners.length; t += 3) {
    if (t % (AT_ONCE * 3) === 0) yield
    const [a, b, c] = [corners[t] * 3, corners[t + 1] * 3, corners[t + 2] * 3]
    const leaf = isLeaf(tint[a], tint[a + 1], tint[a + 2])
    const [ax, ay, az] = [(at[a] - x0) * toColumn, at[a + 1], (at[a + 2] - z0) * toRow]
    const [bx, by, bz] = [(at[b] - x0) * toColumn, at[b + 1], (at[b + 2] - z0) * toRow]
    const [cx, cy, cz] = [(at[c] - x0) * toColumn, at[c + 1], (at[c + 2] - z0) * toRow]
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(area) < 1e-6) continue // a wall
    const pool = Number(finishes[corners[t] * 4 + 3] === PATTERN.water)
    // cell centres lie at halves
    const lastColumn = Math.min(columns - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
    const lastRow = Math.min(rows - 1, Math.floor(Math.max(az, bz, cz) - 0.5))
    for (let row = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 0.5)); row <= lastRow; row++) {
      for (let column = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); column <= lastColumn; column++) {
        const [x, z] = [column + 0.5, row + 0.5]
        const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area
        const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
        if (u < 0 || v < 0 || u + v > 1) continue
        const cell = row * columns + column
        const top = ay + u * (by - ay) + v * (cy - ay)
        crowns[cell] = Math.max(crowns[cell], Math.min(255, (top / TALLEST) * 255))
        if (leaf || top <= tops[cell]) continue
        tops[cell] = top
        pools[cell] = pool
      }
    }
  }
}

/** The share of the cells around one that are level with it. */
function openness(tops: Float32Array, columns: number, rows: number, column: number, row: number): number {
  const here = tops[row * columns + column]
  if (here === NOTHING) return 0
  let level = 0
  for (let dz = -REACH; dz <= REACH; dz += REACH) {
    for (let dx = -REACH; dx <= REACH; dx += REACH) {
      const [x, z] = [column + dx, row + dz]
      if (x >= 0 && z >= 0 && x < columns && z < rows && Math.abs(tops[z * columns + x] - here) < LEVEL) level++
    }
  }
  return level / 9
}

function* casting(solid: BufferGeometry, glass: BufferGeometry | null): Generator<void, Shelter> {
  solid.computeBoundingBox()
  const { min, max } = solid.boundingBox!
  const [width, depth] = [Math.max(max.x - min.x, CELL), Math.max(max.z - min.z, CELL)]
  const cell = Math.max(CELL, width / MOST_CELLS, depth / MOST_CELLS)
  const [columns, rows] = [Math.ceil(width / cell), Math.ceil(depth / cell)]
  const cells = columns * rows
  const shelter: Shelter = { values: new Uint16Array(cells * 2), crowns: new Uint8Array(cells), pools: new Uint8Array(cells), columns, rows, span: [min.x, min.z, width, depth] }
  const tops = new Float32Array(cells).fill(NOTHING)
  for (const part of [solid, glass]) if (part) yield* drawTops(part, tops, shelter)
  for (let row = 0; row < rows; row++) {
    if (row % Math.ceil(AT_ONCE / columns) === 0) yield
    for (let column = 0; column < columns; column++) {
      const cellAt = row * columns + column
      shelter.values[cellAt * 2] = DataUtils.toHalfFloat(tops[cellAt])
      shelter.values[cellAt * 2 + 1] = DataUtils.toHalfFloat(openness(tops, columns, rows, column, row))
    }
  }
  return shelter
}

/** Looks down on a finished model once, so that rain can tell its roofs and terraces from the rooms and shade beneath them. */
export function castShelter(solid: BufferGeometry, glass: BufferGeometry | null): Shelter {
  const steps = casting(solid, glass)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

/** The same a little at a time. */
export async function castShelterSlowly(solid: BufferGeometry, glass: BufferGeometry | null, pause: () => Promise<unknown>): Promise<Shelter> {
  const steps = casting(solid, glass)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
    await pause()
  }
}
