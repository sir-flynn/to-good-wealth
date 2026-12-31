// Chooses the middles of the maps, so that places near one another share as many as they can.
import { fromEarth, mayShare } from '../../../src/world/maps/where.ts'
import { isBare } from './homes.mjs'
import { DEEPEST, LEVELS } from './levels.mjs'

const away = (a, b) => Math.hypot(...fromEarth({ turn: 0, ...a }, b.lat, b.lng))
const name = (id, level) => `${id}-${level}`
/**
 * Degrees between the spots where a middle may be that is not a site's own. The pins of the other places came from a map we may only
 * check against, so no middle is ever one of them: they only say about where a map would serve the most.
 */
const GRID = { 1: 2, 2: 0.5, 3: 0.1, 4: 0.05, 5: 0.01, 6: 0.002 }
const onGrid = (value, level) => Number((Math.round(value / GRID[level]) * GRID[level]).toFixed(3))

/**
 * `sites` get maps; `others` only have a say in where the middles go, so that their maps will fit in later. `standing` are maps
 * that are settled already and stay where they are, and `settled` the names of the six that a site has among them: it keeps those,
 * whatever else would hold it. Gives every map that a site uses, and for each site its six, widest first.
 */
export function planMaps({ sites, others = [], standing = [], settled = new Map() }) {
  const maps = new Map()
  const uses = new Map(sites.map(({ id }) => [id, []]))
  const wanted = new Set(uses.keys())
  /** How many levels down from a standing map a place could go on sharing. */
  const depth = (map, each) => 1 + Math.max(0, ...standing.filter((next) => next.within === map.id && !next.plain && mayShare(next, each)).map((next) => depth(next, each)))

  function split(group, level, within) {
    if (level > DEEPEST) return
    const { half } = LEVELS[level]
    let left = group
    // a private home has a nearest map of its own, with nothing drawn on it
    if (level === DEEPEST) for (const home of left.filter(isBare)) settle({ id: name(home.id, level), level, half, lat: home.lat, lng: home.lng, turn: 0, plain: true }, [home])
    if (level === DEEPEST) left = left.filter((each) => !isBare(each))
    const there = standing.filter((each) => each.level === level && !each.plain && (each.within ?? null) === within)
    /** Of the maps that would hold a new place, the one with the most within it that would too. */
    const best = (each) => there.filter((map) => mayShare(map, each)).map((map) => ({ map, deep: depth(map, each) })).reduce((top, next) => (!top || next.deep > top.deep ? next : top), null)?.map
    for (const map of there) {
      const here = left.filter((each) => (settled.has(each.id) ? settled.get(each.id).includes(map.id) : best(each) === map))
      settle(map, here)
      left = left.filter((each) => !here.includes(each))
    }
    while (left.length) {
      let best = null
      for (const about of left) {
        const own = wanted.has(about.id)
        const middle = own ? about : { id: about.id, lat: onGrid(about.lat, level), lng: onGrid(about.lng, level) }
        const here = left.filter((each) => away(middle, each) <= 0.4 * half)
        const worth = here.length + (own ? 0.5 : 0)
        if (here.length && (!best || worth > best.worth)) best = { middle, here, worth }
      }
      const { middle: { id, lat, lng }, here } = best
      // called after a site that uses it, not after a place that only had a say in where it is
      settle({ id: name(wanted.has(id) ? id : (here.find((each) => wanted.has(each.id))?.id ?? id), level), level, half, lat, lng, turn: 0 }, here)
      left = left.filter((each) => !here.includes(each))
    }

    function settle(map, here) {
      if (!here.length) return
      if (here.some(({ id }) => wanted.has(id))) maps.set(map.id, { ...map, within })
      for (const { id } of here) uses.get(id)?.push(map.id)
      split(here, level + 1, map.id)
    }
  }
  split([...sites, ...others.filter(({ id }) => !wanted.has(id))], 1, null)
  return { maps: [...maps.values()].sort((a, b) => a.level - b.level || (a.id < b.id ? -1 : 1)), uses }
}
