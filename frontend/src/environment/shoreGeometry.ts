import { coastAt, FURTHEST, groundAt, noise } from './coast'
import { fract } from './math'
import { SHORE, ShoreShapes, standing } from './shoreShapes'

const TURN = Math.PI * 2
const BEARINGS = 260
const BELOW_WATER = -0.4
/** How far apart to feel for the slope. */
const REACH = 6
/** Rows inland from the water's edge, closest together at the bank, listed far to near so the reflection paints in order. */
const ROWS = [1, 0.72, 0.5, 0.32, 0.19, 0.1, 0.045, 0.012, 0]
/** Bearings in degrees where people have settled the shore, and how many houses stand there. */
const VILLAGES = [[-6, 9, 8], [-32, 12, 8], [52, 16, 12], [74, 10, 6], [172, 30, 14], [246, 22, 9]] as const

const roll = (n: number) => fract(Math.sin(n * 78.233 + 4.7) * 43758.5453)

/** A spot on the land with the way its slope faces, which is what shades the hills. */
function surface(bearing: number, distance: number, coast: number) {
  const up = groundAt(bearing, distance, coast)
  const inland = (groundAt(bearing, distance + REACH, coast) - up) / REACH
  const along = (groundAt(bearing + REACH / distance, distance, coast) - up) / REACH
  const [sin, cos] = [Math.sin(bearing), Math.cos(bearing)]
  const normal = [-inland * sin - along * cos, 1, inland * cos - along * sin]
  const length = Math.hypot(...normal)
  const [nx, ny, nz] = normal
  return { at: [sin * distance, up, -cos * distance] as const, normal: [nx / length, ny / length, nz / length] as const }
}

function land(shapes: ShoreShapes): void {
  const point = (i: number, row: number) => {
    const bearing = (i / BEARINGS) * TURN
    const coast = coastAt(bearing)
    const { at, normal } = surface(bearing, coast + (FURTHEST - coast) * ROWS[row], coast)
    return row === ROWS.length - 1 ? { at: [at[0], BELOW_WATER, at[2]] as const, normal } : { at, normal }
  }
  for (let i = 0; i < BEARINGS; i++) {
    const open = [i, i + 1].every((side) => coastAt((side / BEARINGS) * TURN) >= FURTHEST)
    if (open) continue
    for (let row = 0; row < ROWS.length - 1; row++) {
      const far = [point(i, row), point(i + 1, row)]
      const near = [point(i, row + 1), point(i + 1, row + 1)]
      for (const corner of [near[0], near[1], far[1], near[0], far[1], far[0]]) shapes.vertex(corner.at, corner.normal, SHORE.land)
    }
  }
}

function palm(shapes: ShoreShapes, bearing: number, distance: number, ground: number, height: number): void {
  const { triangle, panel } = standing(shapes, bearing, distance, ground)
  panel(-0.16, 0.16, 0, height, SHORE.foliage)
  for (const [across, up] of [[-1, 0], [-0.85, 0.7], [0.1, 1.05], [0.8, 0.75], [1, 0.05]]) {
    triangle([[-0.25, height - 0.35], [0.25, height + 0.35], [across * 1.9, height - 0.8 + up * 1.7]], SHORE.foliage, 0)
  }
}

/** A low flat-roofed house: pale walls, a long lit window and sometimes a second storey. */
function villa(shapes: ShoreShapes, bearing: number, distance: number, ground: number, seed: number): void {
  const { panel } = standing(shapes, bearing, distance, ground - 0.3)
  const width = 7 + roll(seed) * 7
  const half = width / 2
  panel(-half, half, 0, 2.5, SHORE.wall)
  panel(-half - 0.8, half + 0.8, 2.5, 2.9, SHORE.wall, 0.6)
  panel(-half * 0.8, half * (0.1 + roll(seed + 1) * 0.7), 0.9, 1.9, SHORE.window, 0.3)
  if (roll(seed + 2) < 0.45) return
  const from = roll(seed + 3) < 0.5 ? -half : -half * 0.1
  panel(from, from + width * 0.55, 2.9, 5, SHORE.wall)
  panel(from - 0.6, from + width * 0.55 + 0.6, 5, 5.35, SHORE.wall, 0.6)
  panel(from + width * 0.08, from + width * 0.4, 3.4, 4.4, SHORE.window, 0.3)
}

function settle(shapes: ShoreShapes): void {
  VILLAGES.forEach(([centre, spread, houses], village) => {
    const spot = (seed: number, inland: number) => {
      const bearing = ((centre + (roll(seed) - 0.5) * 2 * spread) * Math.PI) / 180
      const coast = coastAt(bearing)
      const distance = coast + inland
      return coast < FURTHEST * 0.8 ? { bearing, distance, ground: groundAt(bearing, distance, coast) } : null
    }
    for (let i = 0; i < houses; i++) {
      const seed = village * 100 + i * 7
      const at = spot(seed, 10 + roll(seed + 5) * 34)
      if (at) villa(shapes, at.bearing, at.distance, at.ground, seed)
    }
    for (let i = 0; i < houses * 5; i++) {
      const seed = village * 900 + i * 3 + 0.5
      const at = spot(seed, 6 + roll(seed + 1) * 26)
      if (at) palm(shapes, at.bearing, at.distance, at.ground - 0.3, 3.2 + roll(seed + 2) * 2.4)
    }
  })
}

/** Low scrub along the bank breaks the straight line where land meets water. */
function scrub(shapes: ShoreShapes): void {
  for (let i = 0; i < 420; i++) {
    const bearing = (i / 420) * TURN + roll(i) * 0.012
    const coast = coastAt(bearing)
    if (coast > FURTHEST * 0.85 || noise(Math.sin(bearing) * 24 + 60, Math.cos(bearing) * 24 + 60) < 0.42) continue
    const distance = coast + 5 + roll(i + 0.3) * 16
    const { triangle } = standing(shapes, bearing, distance, groundAt(bearing, distance, coast) - 0.2)
    const wide = 1.4 + roll(i + 0.6) * 2.6
    const tall = 0.7 + roll(i + 0.8) * 1
    triangle([[-wide, 0], [wide, 0], [wide * 0.35, tall]], SHORE.foliage, 0)
    triangle([[-wide, 0], [wide * 0.2, tall * 0.8], [-wide * 0.45, tall * 1.05]], SHORE.foliage, 0)
  }
}

/** The land across the lake as one mesh: headlands, hills, scrub, palms and a few lit houses. */
export function createShoreGeometry() {
  const shapes = new ShoreShapes()
  land(shapes)
  scrub(shapes)
  settle(shapes)
  return shapes.build()
}
