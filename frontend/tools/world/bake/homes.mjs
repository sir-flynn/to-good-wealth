// Keeps everything finer than the ground itself away from private homes. One measure serves the maps, the site packs and what is
// offered of OpenStreetMap, so that none of them can tell what another leaves out.
import { fromEarth } from '../../../src/world/maps/where.ts'

/** Nothing is drawn or told within this many metres of a private home, neither its own outline nor its neighbours'. */
export const HUSH = 500

/** Whether a place is a private home about which nothing is drawn. One on an estate that is drawn with care, see estates.mjs, stands on an invented plot. */
export const isBare = ({ home, estate }) => Boolean(home && !estate)

/** Whether a spot is inside a closed outline. */
export function inside(ring, x, z) {
  let odd = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd
  }
  return odd
}

/** Metres from a spot to the nearest part of a line, between its corners too. `from` is where in the list its points begin. */
export function metresTo(line, x, z, from = 0) {
  let least = Math.hypot(line[from] - x, line[from + 1] - z)
  for (let i = from + 2; i < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i - 2, i + 2)
    const long = (bx - ax) ** 2 + (bz - az) ** 2
    const along = long ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long)) : 0
    least = Math.min(least, Math.hypot(ax + (bx - ax) * along - x, az + (bz - az) * along - z))
  }
  return least
}

export const hushed = (homes, x, z) => homes.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < HUSH)
/** A line that comes near no home. */
const clearLine = (homes, line, from) => homes.every(([x, z]) => metresTo(line, x, z, from) >= HUSH)
/** An outline that neither comes near a home nor has one within it. */
const clearRing = (homes, ring) => homes.every(([x, z]) => !inside(ring, x, z)) && clearLine(homes, [...ring, ring[0], ring[1]])

/** Private homes as metres right of a spot and down from it. */
export const homesAbout = (spot, homes) => homes.map(({ lat, lng }) => {
  const [x, up] = fromEarth(spot, lat, lng)
  return [x, -up]
})

/** Leaves out whatever comes near a private home. `found` is what sortOut gives. */
export function withoutHomes(found, homes) {
  if (!homes.length) return found
  const ring = (each) => clearRing(homes, each)
  return {
    ...found,
    buildings: found.buildings.filter((each) => ring(each.ring)),
    water: found.water.filter(([outer]) => ring(outer)),
    areas: Object.fromEntries(Object.entries(found.areas).map(([kind, areas]) => [kind, areas.filter(([outer]) => ring(outer))])),
    lines: found.lines.filter((line) => clearLine(homes, line, 2)),
    streams: found.streams.filter((line) => clearLine(homes, line, 1)),
    hedges: found.hedges.filter((line) => clearLine(homes, line)),
    trees: found.trees.filter((spot) => clearLine(homes, spot)),
    coast: found.coast.filter((line) => clearLine(homes, line)),
  }
}

/**
 * The same for what is offered of OpenStreetMap, in latitude and longitude: whether a spot is clear of every home, and whether a whole
 * line is, which may pass a home or go round it with each of its corners far away. A line that ends where it began counts as an outline.
 */
export function clearOf(homes) {
  const about = homes.map(({ lat, lng }) => ({ lat, lng, turn: 0 }))
  const clearAll = (spots) => about.every((home) => {
    const flat = spots.flatMap(([lat, lng]) => {
      const [x, up] = fromEarth(home, lat, lng)
      return [x, -up]
    })
    const closed = flat.length >= 8 && Math.hypot(flat[0] - flat.at(-2), flat[1] - flat.at(-1)) < 0.5
    return closed ? clearRing([[0, 0]], flat) : clearLine([[0, 0]], flat)
  })
  return { clear: (lat, lng) => clearAll([[lat, lng]]), clearLine: clearAll }
}
