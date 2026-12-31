import type { Site } from '../../maps/site'
import type { Spot } from '../kit/building/Faces'
import { inside } from './level'
import type { Told } from './told'

/** One building of the map, its outline clockwise as seen from above. */
export interface Building {
  outline: Spot[]
  yards: Spot[][]
  /** The lowest ground under it, the ground it stands on, its ridge and its eaves above that. */
  low: number
  base: number
  ridge: number
  eaves: number
  kind: string
  roof: string
  middle: Spot
  area: number
}

const pairs = (ring: readonly number[]) => Array.from({ length: ring.length >> 1 }, (_, i): Spot => [ring[i * 2], ring[i * 2 + 1]])
const twice = (pts: readonly Spot[]) => pts.reduce((sum, [x, z], i) => {
  const [u, v] = pts[(i + 1) % pts.length]
  return sum + x * v - u * z
}, 0)
/** Without the points that say nothing: a corner given twice, or one in the middle of a straight wall. */
const plain = (pts: Spot[]) => {
  const apart = pts.filter(([x, z], i) => {
    const [u, v] = pts[(i + 1) % pts.length]
    return Math.hypot(u - x, v - z) > 0.25
  })
  return apart.filter(([x, z], i) => {
    const [[a, b], [u, v]] = [apart[(i + apart.length - 1) % apart.length], apart[(i + 1) % apart.length]]
    return Math.abs((x - a) * (v - z) - (z - b) * (u - x)) > 0.03 * Math.hypot(x - a, z - b) * Math.hypot(u - x, v - z)
  })
}
const wound = (pts: Spot[], clockwise: boolean) => (twice(pts) > 0 === clockwise ? pts : pts.reverse())

/** Every building of the pack that can be built, in its order, the nearest first. */
export function readBuildings({ buildings, yards = [], kinds = [], roofs = [] }: Pick<Site, 'buildings' | 'yards' | 'kinds' | 'roofs'>): Building[] {
  const open = new Map<number, Spot[][]>()
  for (const [of, ...ring] of yards) {
    const pts = plain(pairs(ring))
    if (pts.length > 2) open.set(of, [...(open.get(of) ?? []), wound(pts, false)])
  }
  return buildings.flatMap(([low, base, ridge, eaves, , ...ring], i): Building[] => {
    const outline = plain(pairs(ring))
    if (outline.length < 3) return []
    wound(outline, true)
    const area = Math.abs(twice(outline)) / 2
    if (area < 4 || !(ridge > 0)) return []
    const middle: Spot = [outline.reduce((sum, [x]) => sum + x, 0) / outline.length, outline.reduce((sum, [, z]) => sum + z, 0) / outline.length]
    return [{ outline, yards: open.get(i) ?? [], low, base, ridge, eaves: Math.min(eaves || ridge, ridge), kind: kinds[i] ?? 'other', roof: roofs[i] ?? '', middle, area }]
  })
}

const STATELY = 11

/** Two outlines that are all but the same are one building drawn twice. */
const same = (a: Building, b: Building) => Math.abs(a.area - b.area) < 1 && Math.hypot(a.middle[0] - b.middle[0], a.middle[1] - b.middle[1]) < 1

/** The building the place is named for, and those round about. With one of ours there, whatever stood in its way is left out. */
export function sortBuildings(site: Site, { ours }: Told, width: number): { own: Building | null; others: Building[] } {
  const all = readBuildings(site)
  if (ours) return { own: null, others: all.filter(({ outline, middle }) => Math.hypot(...middle) > width * 0.75 && !outline.some((spot) => Math.hypot(...spot) < width * 0.6)) }
  const own = all.filter(({ outline }) => inside(outline.flat(), 0, 0)).sort((a, b) => b.ridge * b.area - a.ridge * a.area)[0] ?? all[0] ?? null
  // the houses of a town are guessed low, and the place itself should be found among them
  if (own && own.area > 400 && own.ridge < STATELY) Object.assign(own, { ridge: STATELY, eaves: STATELY * 0.7 })
  return { own, others: all.filter((each) => each !== own && !(own && same(each, own))) }
}
