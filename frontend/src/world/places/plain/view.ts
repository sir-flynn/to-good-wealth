import { Vector3 } from 'three'
import type { Site } from '../../maps/site'
import type { Spot } from '../kit/building/Faces'
import { type Ground, groundOf, readSurvey, type Survey } from '../kit/land/survey'
import { inside } from './level'
import { type Building, sortBuildings } from './read'
import type { Told } from './told'

/** Degrees from true north that somebody arriving looks towards, and metres across what they see. */
export interface Look { look?: number; width?: number }

const RAD = Math.PI / 180
const LENS = 48
/** How wide what is seen is for each metre away, in a picture of the usual shape. */
const WIDE = 2 * Math.tan(LENS * RAD / 2) * 1.5
/** A camera is carried over whatever stands within this far, on a grid this fine, and keeps this far from walls. */
const [REACH, CELL, CLEAR] = [330, 5, 5]
/** Degrees up, from the lowest that is tried. */
const [LOWEST, HIGHEST] = [9, 46]

export function apart([x, z]: Spot, outline: readonly Spot[]) {
  let least = Infinity
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const [dx, dz] = [bx - ax, bz - az]
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    least = Math.min(least, Math.hypot(x - ax - t * dx, z - az - t * dz))
  })
  return least
}

/** Points along a side of the grid of roofs. */
const across = 2 * REACH / CELL + 1

/** How high the roofs stand on that grid, and nothing where there are none. */
function roofsOf(buildings: readonly Building[]): Float32Array {
  const roofs = new Float32Array(across * across).fill(-Infinity)
  for (const { outline, base, ridge, middle } of buildings) {
    if (Math.hypot(...middle) > REACH * 1.6) continue
    const ring = outline.flat()
    const range = (axis: 0 | 1) => {
      const all = outline.map((spot) => spot[axis])
      return [Math.max(0, Math.ceil((Math.min(...all) - CLEAR + REACH) / CELL)), Math.min(across - 1, Math.floor((Math.max(...all) + CLEAR + REACH) / CELL))]
    }
    const [[i0, i1], [j0, j1]] = [range(0), range(1)]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, z] = [i * CELL - REACH, j * CELL - REACH]
      if (roofs[j * across + i] < base + ridge && (inside(ring, x, z) || apart([x, z], outline) < CLEAR)) roofs[j * across + i] = base + ridge
    }
  }
  return roofs
}

/** The height of the ground or of the roof over it, smooth enough to carry a camera across a town. */
export function skylineOf(ground: Ground, roofs: Float32Array): Ground {
  const at = (i: number, j: number) => Math.max(roofs[j * across + i], ground(i * CELL - REACH, j * CELL - REACH))
  return (x, z) => {
    const [a, b] = [(x + REACH) / CELL, (z + REACH) / CELL]
    if (!(a >= 0 && b >= 0 && a < across - 1 && b < across - 1)) return ground(x, z)
    const [i, j] = [Math.floor(a), Math.floor(b)]
    const [p, q] = [a - i, b - j]
    return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q
  }
}

type Three = readonly [x: number, y: number, z: number]
/** What the page needs to know of it, small and plain enough to be sent from the worker. */
export interface Stood { eye: Three; at: Three; fov: number; way: Spot; turn: number; front: number; tall: number; width: number; survey: Survey; roofs: Float32Array }

/** Where somebody arrives and what stands there. */
export function standing(site: Site, told: Told, { look = 0, width = 60 }: Look = {}) {
  const survey = readSurvey(site)
  const ground = groundOf(survey)
  const { own, others } = sortBuildings(site, told, width)
  /** From the place towards whoever arrives. */
  const way: Spot = [-Math.sin(look * RAD), Math.cos(look * RAD)]
  const tall = own?.ridge ?? Math.min(14, width * 0.2)
  const front = own ? Math.max(...own.outline.map(([x, z]) => x * way[0] + z * way[1])) : width * 0.16
  const aside = own ? Math.max(...own.outline.map(([x, z]) => Math.abs(x * way[1] - z * way[0]))) : 0
  const away = Math.max(width / WIDE, front + Math.max(18, tall * (told.style === 'carved' ? 1.7 : 1.35), Math.min(60, aside) * 0.8))
  const at = new Vector3(0, (own?.base ?? ground(0, 0)) + tall * 0.42, 0)
  const over = skylineOf(ground, roofsOf(others))
  let eye = new Vector3()
  for (let up = LOWEST; up <= HIGHEST; up += 1.5) {
    const flat = away * Math.cos(up * RAD)
    eye = new Vector3(way[0] * flat, at.y + away * Math.sin(up * RAD), way[1] * flat)
    if (eye.y < over(eye.x, eye.z) + 2.5) continue
    let free = true
    for (let share = 0; share < 1 && free; share += 0.04) {
      const [x, z] = [eye.x * (1 - share), eye.z * (1 - share)]
      if (x * way[0] + z * way[1] < front + 1.5) break // from here on it is the place itself
      free = eye.y + (at.y - eye.y) * share > over(x, z) + 0.8
    }
    if (free) break
  }
  eye.y = Math.max(eye.y, over(eye.x, eye.z) + 2.5)
  const turn = -look * RAD
  const stood: Stood = { eye: eye.toArray(), at: at.toArray(), fov: LENS, way, turn, front, tall, width, survey, roofs: roofsOf(own ? [own, ...others] : others) }
  return { ground, own, others, way, turn, eye, width, stood }
}
export type Standing = ReturnType<typeof standing>
