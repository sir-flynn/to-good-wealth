import { Vector3 } from 'three'
import { leaning } from '../../journey/path'
import type { Site } from '../../maps/site'
import type { Spot } from '../kit/building/Faces'
import { type Ground, groundOf, readSurvey } from '../kit/land/survey'
import { inside } from './level'
import { type Building, readBuildings, sortBuildings } from './read'
import { across, CELL, REACH, skylineOf, type Stood } from './skyline'
import type { OursKind, Told } from './told'

/** Degrees from true north that somebody arriving looks towards, and metres across what they see. */
export interface Look { look?: number; width?: number }

const RAD = Math.PI / 180
const LENS = 48
/** How wide what is seen is for each metre away, in a picture of the usual shape. */
const WIDE = 2 * Math.tan(LENS * RAD / 2) * 1.5
/** A camera keeps this far from walls. */
const CLEAR = 5
/** How far off a building is seen whole, for each metre of its height on the map, to which ours adds a tower. */
const TALLER = { carved: 1.7, tiers: 5.4, spire: 2.7 }
/** How far off what we made up is seen whole, where that is not what the list of places says. */
const FROM: Partial<Record<OursKind, number>> = { sailing: 84, ship: 62, motorboat: 46 }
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

/** Whether the last of the way through the air, as `plotPath` leads it to an eye `up` degrees over the place, is above the ground. */
function airy(ground: Ground, foot: number, away: number, look: number, up: number): boolean {
  for (let times = 1; times < 24; times *= 1.15) {
    const { x, y, z } = leaning(Math.log(away * times), Math.log(away), { azimuth: -look, elevation: up }).multiplyScalar(away * times)
    if (foot + y < ground(x, z) + 2) return false
  }
  return true
}

/** Where somebody arrives and what stands there. */
export function standing(site: Site, told: Told, { look = 0, width = 60 }: Look = {}, made = false) {
  const survey = readSurvey(site)
  const ground = groundOf(survey)
  const sorted = made ? { own: null, others: readBuildings(site) } : sortBuildings(site, told, width)
  // the houses near a home are not drawn, so nothing may show that they are there, such as a camera that climbs over them
  const { own, others } = told.home ? { own: null, others: [] } : sorted
  /** From the place towards whoever arrives. */
  const way: Spot = [-Math.sin(look * RAD), Math.cos(look * RAD)]
  const tall = own?.ridge ?? Math.min(14, width * 0.2)
  const front = own ? Math.max(...own.outline.map(([x, z]) => x * way[0] + z * way[1])) : width * 0.16
  const aside = own ? Math.max(...own.outline.map(([x, z]) => Math.abs(x * way[1] - z * way[0]))) : 0
  const back = told.style ? TALLER[told.style] : 1.35
  const away = (told.ours && FROM[told.ours]) ?? Math.max(width / WIDE, front + Math.max(18, tall * back, Math.min(60, aside) * 0.8))
  const at = new Vector3(0, (own?.base ?? ground(0, 0)) + (told.style === 'spire' || told.style === 'tiers' ? away * 0.2 : tall * 0.42), 0)
  const over = skylineOf(ground, roofsOf(others))
  let eye = new Vector3()
  let low: Vector3 | null = null
  let clear = false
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
    if (!free) continue
    low ??= eye
    clear = airy(ground, at.y, away, look, up)
    if (clear) break
  }
  if (!clear && low) eye = low // the hill cannot be helped, and `clear` says so
  eye.y = Math.max(eye.y, over(eye.x, eye.z) + 2.5)
  const turn = -look * RAD
  const stood: Stood = { eye: eye.toArray(), at: at.toArray(), fov: LENS, way, turn, front, tall, width, survey, roofs: roofsOf(own ? [own, ...others] : others) }
  return { ground, own, others, way, turn, eye, width, stood, /** Whether the way in is above the ground from the air to here. */ clear }
}
export type Standing = ReturnType<typeof standing>
