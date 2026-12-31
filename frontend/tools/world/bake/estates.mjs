// The careful way to draw a private estate: its public shape, and nothing of any house in it. One sieve serves the maps, the site packs
// and what is offered of OpenStreetMap, so that none of them can tell what another leaves out.
import { fromEarth } from '../../../src/world/maps/where.ts'
import { inside, metresTo } from './homes.mjs'

/** Metres from our own invented house to the nearest real building, at the least. */
export const APART = 100
/** Square metres. A pond smaller than this may be in somebody's garden, unless it is on the golf course. */
const POND = 1500
/** Square metres of the smallest heath or meadow that is drawn, and of the smallest thing that is cut out of one: a smaller may be somebody's plot. */
const OPEN = 20_000
/** This many courts, each within so many metres of the next, are a club's. Fewer may be a garden's. */
const CLUB = { courts: 5, apart: 60 }

const STREET = /^((motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|living_street)$/

/** The estates on a list of sites, as circles in metres right of a spot and down from it. */
export const estatesAbout = (spot, sites) => sites.flatMap(({ estate }) => estate ?? []).map(({ lat, lng, metres }) => {
  const [x, up] = fromEarth({ turn: 0, ...spot }, lat, lng)
  return [x, -up, metres]
})
export const inEstate = (circles, x, z) => circles.some(([cx, cz, reach]) => Math.hypot(cx - x, cz - z) < reach)

const flatAbout = (spot, line) => line.flatMap(([lat, lng]) => {
  const [x, up] = fromEarth(spot, lat, lng)
  return [x, -up]
})
const linesOf = ({ line, rings }) => rings?.map(({ ring }) => ring) ?? [line]
const outersOf = ({ line, rings }) => rings?.filter(({ role }) => role !== 'inner').map(({ ring }) => ring) ?? [line]
const areaOf = (flat) => {
  let sum = 0
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) sum += flat[j] * flat[i + 1] - flat[i] * flat[j + 1]
  return Math.abs(sum) / 2
}
const middleOf = (flat) => [0, 1].map((k) => {
  const all = flat.filter((_, i) => i % 2 === k)
  return (Math.min(...all) + Math.max(...all)) / 2
})

/** Whether a spot, in metres about `spot`, is on a golf course. */
export function courseIn({ things }, spot) {
  const about = { ...spot, turn: 0 }
  const courses = things.filter(({ tags }) => tags.leisure === 'golf_course').flatMap((each) => {
    const flat = (role) => (each.rings ?? [{ role: 'outer', ring: each.line }]).filter((ring) => (ring.role === 'inner') === (role === 'inner')).map(({ ring }) => flatAbout(about, ring))
    return [{ outer: flat('outer'), inner: flat('inner') }]
  })
  return (x, z) => courses.some(({ outer, inner }) => outer.some((ring) => inside(ring, x, z)) && !inner.some((ring) => inside(ring, x, z)))
}

/** The courts that stand together as a club's do. */
function clubCourts(things, about) {
  const courts = things.filter(({ tags }) => tags.leisure === 'pitch').map((each) => ({ id: each.id, at: middleOf(linesOf(each).flatMap((line) => flatAbout(about, line))) }))
  const club = new Set()
  const left = new Set(courts)
  for (const first of courts) {
    if (!left.delete(first)) continue
    const group = [first]
    for (const each of group) for (const other of left) if (Math.hypot(each.at[0] - other.at[0], each.at[1] - other.at[1]) < CLUB.apart) {
      left.delete(other)
      group.push(other)
    }
    if (group.length >= CLUB.courts) for (const { id } of group) club.add(id)
  }
  return club
}

/**
 * Of what was taken from OpenStreetMap, all that may be told. Outside an estate that is everything. Within one it is only what is named
 * here: streets, streams, wide water, the golf course and what is on it, the courts of a club, parks, and wide open ground. So no
 * house, drive, pool, garden, hedge, fence of trees or edge of a plot gets through, nor anything that nobody has thought of.
 */
export function withoutHouses(osm, sites) {
  const [first] = sites.flatMap(({ estate }) => estate ?? [])
  if (!first) return osm
  const about = { lat: first.lat, lng: first.lng, turn: 0 }
  const circles = estatesAbout(about, sites)
  const touches = (each) => linesOf(each).some((line) => {
    const flat = flatAbout(about, line)
    return circles.some(([x, z, reach]) => metresTo(flat, x, z) < reach || inside(flat, x, z))
  })
  const onCourse = courseIn(osm, about)
  const club = clubCourts(osm.things, about)
  /** Without the small holes, each of which may be the clearing that a house stands in. */
  const filled = (each) => ({ ...each, ...(each.rings ? { rings: each.rings.filter(({ role, ring }) => role !== 'inner' || areaOf(flatAbout(about, ring)) >= OPEN) } : {}) })
  const told = (each) => {
    const { tags } = each
    if (tags.building || tags.barrier) return null
    if (tags.highway) return STREET.test(tags.highway) ? each : null
    if (tags.leisure === 'golf_course' || tags.leisure === 'park') return filled(each)
    if (tags.leisure === 'pitch') return club.has(each.id) ? each : null
    if (/^(river|stream|canal)$/.test(tags.waterway)) return each
    const outer = outersOf(each).map((line) => flatAbout(about, line))
    const played = outer.some((flat) => flat.some((_, i) => i % 2 === 0 && onCourse(flat[i], flat[i + 1])))
    if (tags.golf) return played ? each : null
    const wide = outer.reduce((sum, flat) => sum + areaOf(flat), 0)
    if (tags.natural === 'water') return played || wide >= POND ? each : null
    if (/^(heath|scrub|grassland)$/.test(tags.natural) || /^(meadow|farmland|recreation_ground)$/.test(tags.landuse)) return wide >= OPEN ? filled(each) : null
    return null
  }
  let leftOut = false
  const things = osm.things.flatMap((each) => {
    const now = touches(each) ? told(each) : each
    if (now === null || (now.rings && now.rings.length !== each.rings.length)) leftOut = true
    return now ? [now] : []
  })
  return { ...osm, things, ...(leftOut ? { leftOut } : {}) }
}

/** What is wrong with where our own house stands: on ground that is the golf course's, and well away from every real building. */
export function plotFaults(site, osm) {
  if (!site.estate) return []
  const about = { lat: site.lat, lng: site.lng, turn: 0 }
  const found = courseIn(osm, about)(0, 0) ? [] : [`${site.id} stands on ground that may be somebody's plot: put it on the golf course`]
  const near = osm.things.some((each) => each.tags.building && linesOf(each).some((line) => {
    const flat = flatAbout(about, line)
    return inside(flat, 0, 0) || metresTo(flat, 0, 0) < APART
  }))
  return near ? [...found, `${site.id} stands within ${APART} metres of a real building`] : found
}

/** The same answer for every spot in a square `metres` across, asked once: a course has hundreds of corners, and a map millions of dots. */
function bySquares(ask, metres = 4) {
  const known = new Map()
  return (x, z) => {
    const [i, j] = [Math.floor(x / metres), Math.floor(z / metres)]
    const key = i * 100_000 + j
    if (!known.has(key)) known.set(key, ask((i + 0.5) * metres, (j + 0.5) * metres))
    return known.get(key)
  }
}

const CELL = 64
const GROVE = 8
/** Metres from the middle of the widest street within which no tree of ours is planted, at the most. */
const CLEAR = 30
/** The same for the same spot whoever asks, so that a map and a site pack have the same trees. */
const chance = (i, j, k) => {
  const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * The trees of an estate. A survey of them to the metre has a gap in the shape of every house and garden, so only how thick and how tall
 * they stand about every 150 metres is taken from it, and trees of our own are planted by that. Those on the golf course are its own.
 * `canopy` is `size` dots each way with its middle at `x`, `z`, measured from the first estate's middle, `step` metres apart. Gives a new list.
 */
export function plantTrees(canopy, { size, step, x: midX, z: midZ, circles, streets, onCourse }) {
  const left = midX - (size * step) / 2
  const top = midZ - (size * step) / 2
  const [ci, cj] = [Math.floor(left / CELL) - 1, Math.floor(top / CELL) - 1]
  const few = Math.ceil((size * step) / CELL) + 3
  const sums = new Float64Array(few * few * 3)
  const inside_ = new Uint8Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [X, Z] = [left + (x + 0.5) * step, top + (y + 0.5) * step]
    if (inEstate(circles, X, Z) && !onCourse(X, Z)) inside_[y * size + x] = 1
    const tall = canopy[y * size + x]
    const cell = ((Math.floor(Z / CELL) - cj) * few + Math.floor(X / CELL) - ci) * 3
    sums[cell]++
    if (tall >= 3) {
      sums[cell + 1]++
      sums[cell + 2] += tall
    }
  }
  /** The share of the ground under trees about a spot and how tall they are, from the nine squares round it. */
  const about = (X, Z) => {
    const [i, j] = [Math.floor(X / CELL) - ci, Math.floor(Z / CELL) - cj]
    const total = [0, 0, 0]
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (i + a < 0 || j + b < 0 || i + a >= few || j + b >= few) continue
      for (let k = 0; k < 3; k++) total[k] += sums[((j + b) * few + i + a) * 3 + k]
    }
    return [total[0] ? total[1] / total[0] : 0, total[1] ? total[2] / total[1] : 0]
  }
  // the stretches of street near each square, as there are thousands of them and tens of thousands of trees
  const near = new Map()
  for (const [width, , ...line] of streets) for (let i = 2; i < line.length; i += 2) {
    const stretch = line.slice(i - 2, i + 2)
    const [west, east, north, south] = [Math.min(stretch[0], stretch[2]), Math.max(stretch[0], stretch[2]), Math.min(stretch[1], stretch[3]), Math.max(stretch[1], stretch[3])]
    for (let b = Math.floor((north - CLEAR) / CELL); b * CELL <= south + CLEAR; b++) for (let a = Math.floor((west - CLEAR) / CELL); a * CELL <= east + CLEAR; a++) near.set(`${a} ${b}`, [...(near.get(`${a} ${b}`) ?? []), [width, stretch]])
  }
  const out = Uint8Array.from(canopy, (tall, i) => (inside_[i] ? 0 : tall))
  for (let j = Math.floor(top / GROVE) - 1; j * GROVE < top + size * step + GROVE; j++) for (let i = Math.floor(left / GROVE) - 1; i * GROVE < left + size * step + GROVE; i++) {
    const [X, Z] = [(i + 0.15 + 0.7 * chance(i, j, 1)) * GROVE, (j + 0.15 + 0.7 * chance(i, j, 2)) * GROVE]
    if (!inEstate(circles, X, Z)) continue
    const [share, mean] = about(X, Z)
    if (chance(i, j, 3) > share * 1.25) continue
    const tall = mean * (0.75 + 0.5 * chance(i, j, 4))
    const wide = 2.6 + 0.12 * tall
    if (near.get(`${Math.floor(X / CELL)} ${Math.floor(Z / CELL)}`)?.some(([width, stretch]) => metresTo(stretch, X, Z) < width / 2 + wide)) continue
    for (let y = Math.max(0, Math.floor((Z - wide - top) / step)); y <= Math.min(size - 1, (Z + wide - top) / step); y++) for (let x = Math.max(0, Math.floor((X - wide - left) / step)); x <= Math.min(size - 1, (X + wide - left) / step); x++) {
      const at = y * size + x
      if (!inside_[at]) continue
      const off = Math.hypot(left + (x + 0.5) * step - X, top + (y + 0.5) * step - Z) / wide
      if (off < 1) out[at] = Math.max(out[at], Math.round(tall * (1 - 0.6 * off * off)))
    }
  }
  return out
}

/** The trees round `spot` as they may be told. `osm` is what withoutHouses has left. */
export function treesOf(canopy, spot, { size, step, sites, osm, lines }) {
  const [first] = sites.flatMap(({ estate }) => estate ?? [])
  if (!first || !canopy) return canopy
  const about = { lat: first.lat, lng: first.lng, turn: 0 }
  const circles = estatesAbout(about, sites)
  const [x, up] = fromEarth(about, spot.lat, spot.lng)
  const reach = (size * step) / Math.SQRT2
  if (!circles.some(([cx, cz, far]) => Math.hypot(cx - x, cz + up) < far + reach)) return canopy
  const streets = lines.map(([width, kind, ...line]) => [width, kind, ...line.map((value, i) => value + (i % 2 ? -up : x))])
  return plantTrees(canopy, { size, step, x, z: -up, circles, streets, onCourse: bySquares(courseIn(osm, about)) })
}
