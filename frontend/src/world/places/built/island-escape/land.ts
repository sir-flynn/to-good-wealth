import type { Made } from '../kind'
import { beach, edge, go, FLOOR, MOUNTAIN, onBeach, sand } from './measures'
import { rise } from './mountain'
import { smooth } from '../../kit/noise'

/** How deep the floor of any sea lies when a place gets it: see `levelled`. */
const given = (u: number, v: number) => 2 + Math.hypot(u, v) / 250
/** Spots far out in the lagoon, where nothing of ours touches the floor. */
const PROBES = [236, 247, 258, 269, 280, 291, 302, 313, 324].flatMap((way) => [880, 1060, 1260, 1460].map((far) => go([0, 0], way, far)))

/** The height of the lagoon, which nobody tells a place: read from its floor far out. Islets only ever make it higher, so the lowest are asked. */
export function level(at: (u: number, v: number) => number) {
  const found = PROBES.map(([u, v]) => at(u, v) + given(u, v)).sort((a, b) => a - b)
  const some = found.slice(3, 11)
  return some.reduce((sum, y) => sum + y, 0) / some.length
}

const levels = new WeakMap<object, number>()

/** The beach as we lay it, shallows that no camera can dive into, and the mountain of the map let down under our own. */
export const ground: NonNullable<Made['ground']> = (u, v, y, was) => {
  if (!levels.has(was)) levels.set(was, level(was))
  const sea = levels.get(was)!
  const far = Math.hypot(u, v)
  if (far > 1500) {
    // only under the peak itself: where its foot runs out, the land of the map goes on beside it
    const under = smooth(1180, 940, Math.hypot(u - MOUNTAIN[0], v - MOUNTAIN[1]))
    // far off its grid runs straight from the slopes to the floor of the sea, and lifts the edge of the water with it, so their foot is set deeper. What is as low as an islet stays
    const up = y - sea
    const foot = y - 30 * smooth(4, 14, up) * smooth(140, 40, up) * smooth(1500, 1750, far)
    return foot + (Math.min(foot, sea + rise(u, v) * 0.6 - 12) - foot) * under
  }
  const [out, along] = onBeach(u, v)
  const floor = y < sea ? y + (Math.max(y, sea + FLOOR) - y) * smooth(800, 650, far) : y
  const share = smooth(230, 130, Math.abs(along)) * smooth(-130, -60, out)
  if (!share) return floor
  const dunes = 0.05 * Math.sin(u / 3.1) * Math.sin(v / 4.3) * smooth(2, 8, edge(along) - out)
  return floor + (sea + sand(edge(along) - out) + dunes - floor) * share
}

/** What of the map is left out: whatever stands on our beach, all that lies under the peak, and every house of the lagoon, as most of them are huts over the water that would be drawn as blocks of flats. The few trees are theirs, and would stand in the sea. */
export const CLEARS: Made['clears'] = [{ at: [0, 0], within: 6000, of: ['houses'] }, { at: go([0, 0], 246, 420), within: 125, of: ['trees'] }, { at: beach(-10, 0), within: 190 }, { at: beach(60, 0), within: 130 }, { at: MOUNTAIN, within: 1150, of: ['houses', 'trees', 'streets', 'hedges', 'water'] }]
