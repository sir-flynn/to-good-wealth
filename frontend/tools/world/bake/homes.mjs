// Keeps everything finer than the ground itself away from private homes. One measure serves the maps, the site packs and what is
// offered of OpenStreetMap, so that none of them can tell what another leaves out.
import { fromEarth } from '../../../src/world/maps/where.ts'
import { soft } from './fields.mjs'

/**
 * Nothing is drawn or told within this many metres of a private home, neither its own outline nor its neighbours'. What is really kept quiet
 * is a wide circle about the spot on the list, where no home is: see quiet.mjs. All that is said of `homes` here and in the files that draw is of those circles, with their `metres`.
 */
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

/** Metres from a spot to the nearest part of a line, between its corners too. */
export function metresTo(line, x, z) {
  let least = Math.hypot(line[0] - x, line[1] - z)
  for (let i = 2; i < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i - 2, i + 2)
    const long = (bx - ax) ** 2 + (bz - az) ** 2
    const along = long ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long)) : 0
    least = Math.min(least, Math.hypot(ax + (bx - ax) * along - x, az + (bz - az) * along - z))
  }
  return least
}

export const hushed = (homes, x, z) => homes.some(([hx, hz, metres]) => Math.hypot(hx - x, hz - z) < metres)

/** How far beyond a quiet circle the lamps and woods come back, as a share of its width, so that no hard edge shows from the air. */
const FADE = 0.4
/** 0 within a quiet circle, 1 well away from all of them. */
export const outOf = (homes, x, z) => homes.reduce((least, [hx, hz, metres]) => Math.min(least, soft(metres, metres * (1 + FADE), Math.hypot(hx - x, hz - z))), 1)

/**
 * The private homes that a map has to keep quiet about. On the widest two no dot tells of a building, only of the glow of a whole region.
 * `half` is metres from the middle to an edge.
 */
export const homesOn = ({ level, half, ...spot }, homes) => (level <= 2 ? [] : homes.filter(({ lat, lng, metres = HUSH }) => Math.hypot(...fromEarth({ turn: 0, ...spot }, lat, lng)) < half * Math.SQRT2 + metres * (1 + FADE)))

/** Private homes as metres right of a spot and down from it, and how far about each it is quiet. */
export const homesAbout = (spot, homes) => homes.map(({ lat, lng, metres = HUSH }) => {
  const [x, up] = fromEarth(spot, lat, lng)
  return [x, -up, metres]
})

/**
 * What is far enough from every private home to be drawn or offered, in latitude and longitude: whether a spot is, and whether a whole
 * line is, which may pass a home or go round it with each of its corners far away. A line that ends where it began counts as an outline,
 * a road as much as a wood: one that goes round a home is left out too.
 */
export function clearOf(homes) {
  const about = homes.map(({ lat, lng, metres = HUSH }) => ({ lat, lng, metres, turn: 0 }))
  const clearLine = (spots) => about.every((home) => {
    const flat = spots.flatMap(([lat, lng]) => {
      const [x, up] = fromEarth(home, lat, lng)
      return [x, -up]
    })
    const closed = flat.length >= 8 && Math.hypot(flat[0] - flat.at(-2), flat[1] - flat.at(-1)) < 0.5
    return metresTo(flat, 0, 0) >= home.metres && !(closed && inside(flat, 0, 0))
  })
  return { clear: (lat, lng) => clearLine([[lat, lng]]), clearLine }
}

/**
 * Leaves out whatever comes near a private home, before anything is drawn from it. `osm` is what was gathered. A thing goes as a whole, as
 * it does from what is offered, so that a map never shows a part of something that the data leaves out.
 */
export function withoutHomes(osm, homes) {
  if (!homes.length) return osm
  const { clearLine } = clearOf(homes)
  return { ...osm, things: osm.things.filter(({ line, rings }) => (rings?.map(({ ring }) => ring) ?? [line]).every(clearLine)) }
}
