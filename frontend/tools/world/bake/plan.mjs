// Chooses the middles of the maps, so that places near one another share as many as they can.
import { fromEarth, mayShare } from '../../../src/world/maps/where.ts'
import { DEEPEST, LEVELS } from './levels.mjs'

const away = (a, b) => Math.hypot(...fromEarth({ turn: 0, ...a }, b.lat, b.lng))
const name = (id, level) => `${id}-${level}`

/**
 * `sites` get maps; `others` only have a say in where the middles go, so that their maps will fit in later. `standing` are maps
 * that are settled already and stay where they are. Gives every map that a site uses, and for each site its six, widest first.
 */
export function planMaps({ sites, others = [], standing = [] }) {
  const maps = new Map()
  const uses = new Map(sites.map(({ id }) => [id, []]))
  const wanted = new Set(uses.keys())

  function split(group, level, within) {
    if (level > DEEPEST) return
    const { half } = LEVELS[level]
    let left = group
    // a private home has a nearest map of its own, with nothing drawn on it
    if (level === DEEPEST) for (const home of left.filter((each) => each.home)) settle({ id: name(home.id, level), level, half, lat: home.lat, lng: home.lng, turn: 0, plain: true }, [home])
    if (level === DEEPEST) left = left.filter((each) => !each.home)
    for (const map of standing.filter((each) => each.level === level && !each.plain && (each.within ?? null) === within)) {
      const here = left.filter((each) => mayShare(map, each))
      settle(map, here)
      left = left.filter((each) => !here.includes(each))
    }
    while (left.length) {
      let best = null
      for (const middle of left) {
        const here = left.filter((each) => away(middle, each) <= 0.4 * half)
        const worth = here.length + (wanted.has(middle.id) ? 0.5 : 0)
        if (!best || worth > best.worth) best = { middle, here, worth }
      }
      const { middle: { id, lat, lng }, here } = best
      settle({ id: name(id, level), level, half, lat, lng, turn: 0 }, here)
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
