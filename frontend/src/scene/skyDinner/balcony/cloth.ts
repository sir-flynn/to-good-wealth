import { BufferAttribute, BufferGeometry, Color } from 'three'
import { noise } from '../../../models/sculpt/noise'
import { linen } from '../light/solid'
import { SEATS, TABLE } from '../seats'

const { half, top } = TABLE
/** The corners of the cloth are round, and wider towards the floor. */
const ROUND = 0.1

/** A point on the rim of a rounded square, and which way is out of it there. `u` goes once round, 0 to 1, from the middle of the near side. */
function rim(u: number, reach: number, round: number): { x: number; z: number; nx: number; nz: number; corner: number } {
  const flat = reach - round
  const bend = (Math.PI / 2) * round
  const side = flat * 2 + bend
  const way = (((u + flat / (side * 4)) % 1) + 1) % 1 * side * 4
  const k = Math.floor(way / side)
  const along = way - k * side
  const [nx0, nz0] = [[0, 1], [1, 0], [0, -1], [-1, 0]][k % 4]
  const [tx, tz] = [nz0, -nx0]
  if (along < flat * 2) {
    const t = along - flat
    return { x: nx0 * reach + tx * t, z: nz0 * reach + tz * t, nx: nx0, nz: nz0, corner: Math.max(0, Math.abs(t) / flat - 0.72) / 0.28 }
  }
  const a = (along - flat * 2) / round
  const [nx, nz] = [nx0 * Math.cos(a) + tx * Math.sin(a), nz0 * Math.cos(a) + tz * Math.sin(a)]
  return { x: (nx0 + tx) * flat + nx * round, z: (nz0 + tz) * flat + nz * round, nx, nz, corner: 1 }
}

/** How far out the cloth stands in its folds, 0 to 1: full round ridges with narrow valleys, no two of the same width. */
function folds(u: number): number {
  const wander = noise(u * 46, 3.7) * 1.9 + noise(u * 17, 8.1) * 2.6
  const ridge = Math.abs(Math.sin(u * Math.PI * 62 + wander * 2.4))
  return 0.72 * ridge ** 0.7 + 0.28 * Math.abs(Math.sin(u * Math.PI * 97 + wander * 4))
}

/** Knees press it out from within. */
const pressed = (x: number, z: number) => SEATS.reduce((most, seat) => {
  const [dx, dz] = [x - seat.x, z - seat.z]
  const across = Math.abs(dx * Math.cos(seat.turn) - dz * Math.sin(seat.turn))
  return Math.hypot(dx, dz) < 0.9 ? Math.max(most, Math.exp(-(((across - 0.13) / 0.1) ** 2))) : most
}, 0)

/** One heavy cloth, from the flowers in the middle over the edge of the table and down to the floor, where it breaks a little. */
export function cloth(fine: boolean): BufferGeometry {
  const round = fine ? 320 : 180
  const flat = [0, 0.3, 0.6, 0.82, 0.94, 0.985]
  const falls = fine ? [0, 0.012, 0.04, 0.12, 0.25, 0.42, 0.6, 0.84, 0.93, 1, 1.03] : [0, 0.03, 0.12, 0.3, 0.5, 0.7, 0.9, 1, 1.03]
  const rows = flat.length + falls.length
  const points = new Float32Array(rows * round * 3)
  const colours = new Float32Array(rows * round * 3)
  const surfaces = new Float32Array(rows * round * 4)
  const colour = new Color()
  const hem = new Color('#c9a468')
  const ridges = Array.from({ length: round }, (_, k) => folds(k / round))
  const knees = Array.from({ length: round }, (_, k) => { const { x, z } = rim(k / round, half, ROUND); return pressed(x, z) })
  for (let row = 0; row < rows; row++) for (let k = 0; k < round; k++) {
    const i = row * round + k
    const u = k / round
    const fall = row < flat.length ? -1 : falls[row - flat.length]
    let [x, y, z]: number[] = [0, top, 0]
    let shade = 1
    if (fall < 0) {
      const at = rim(u, Math.max(0.01, half * flat[row]), ROUND * flat[row])
      x = at.x
      z = at.z
      y += 0.0025 * (noise(x * 3, z * 3) - 0.5) * (row > 2 ? 1 : 0)
    } else {
      const t = Math.min(1, fall)
      const at = rim(u, half + 0.006 + 0.03 * t, ROUND + 0.16 * t)
      const fold = ridges[k]
      const hangs = Math.min(1, t * 3) * t ** 0.35
      const out = fold * (0.018 + 0.062 * t) * hangs + at.corner * 0.075 * t * hangs + knees[k] * 0.05 * Math.exp(-(((t - 0.45) / 0.25) ** 2)) + (fall > 1 ? 0.045 : 0)
      x = at.x + at.nx * out
      z = at.z + at.nz * out
      y = fall === 0 ? top - 0.002 : Math.max(0.012, top * (1 - t) + (fall > 1 ? 0.004 : 0.012) + 0.02 * (fold - 0.5) * (t > 0.9 ? 1 : 0))
      shade = 1 - (1 - fold) * 0.38 * Math.min(1, t * 2.4)
    }
    points.set([x, y, z], i * 3)
    colour.copy(linen.colour)
    if (fall > 0.84 && fall < 0.93) colour.lerp(hem, 0.55) // a narrow band sewn in gold
    colour.multiplyScalar(shade)
    colours.set([colour.r, colour.g, colour.b], i * 3)
    surfaces.set([linen.roughness, 0, 0, linen.pattern], i * 4)
  }
  const index: number[] = []
  for (let row = 0; row < rows - 1; row++) for (let k = 0; k < round; k++) {
    const [a, b] = [row * round + k, row * round + ((k + 1) % round)]
    if (row > 0) index.push(a, a + round, b + round, a, b + round, b)
    else index.push(a, a + round, b + round)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(points, 3))
  shape.setAttribute('color', new BufferAttribute(colours, 3))
  shape.setAttribute('surface', new BufferAttribute(surfaces, 4))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}
