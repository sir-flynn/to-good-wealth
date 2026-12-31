// The list of places and maps, frontend/world/sites.json, and the check that it hangs together.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { mayShare } from '../../../src/world/maps/where.ts'
import { siteFaults } from './faults.mjs'
import { LEVELS } from './levels.mjs'

export const SITES = fileURLToPath(new URL('../../../world/sites.json', import.meta.url))
const GAME = new URL('../../../../backend/internal/game/content/', import.meta.url)

/** Every place the game knows, with the pin it has on the small globe. */
export const pins = () => ['dreams', 'places'].flatMap((kind) => JSON.parse(readFileSync(new URL(`${kind}.json`, GAME), 'utf8')).map(({ id, name, lat, lng }) => ({ id, name, lat, lng, kind })))

export function readSites(path = SITES) {
  const { sites, maps } = JSON.parse(readFileSync(path, 'utf8'))
  return { sites, maps: maps.map((map) => ({ half: LEVELS[map.level].half, turn: 0, within: null, ...map })) }
}

export function writeSites({ sites, maps }, path = SITES) {
  const short = ({ half: _, turn, within, ...map }) => ({ ...map, ...(turn ? { turn } : {}), ...(within ? { within } : {}) })
  const lines = (list) => list.map((each) => `    ${JSON.stringify(each).replaceAll('":', '": ').replaceAll(',"', ', "')}`).join(',\n')
  writeFileSync(path, `{\n  "sites": [\n${lines(sites)}\n  ],\n  "maps": [\n${lines(maps.map(short))}\n  ]\n}\n`)
}

/** Reads the private list, if there is one: a name to a line, or a name, a latitude and a longitude with commas between. */
export const readHidden = (path) => (path && existsSync(path) ? readFileSync(path, 'utf8') : '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
  const [, name, lat, lng] = /^(.*?)(?:,\s*(-?[\d.]+),\s*(-?[\d.]+))?$/.exec(line)
  return { name, lat: lat === undefined ? NaN : Number(lat), lng: lng === undefined ? NaN : Number(lng) }
})

/** The six maps a site lies in, widest first: its nearest, which the plan chose, and each one round another. */
export function mapsFor(site, maps) {
  const six = []
  for (let id = site.on; id; id = six[0].within) {
    const map = maps.find((each) => each.id === id)
    if (!map || six.includes(map)) throw new Error(`${site.id} lies in "${id}", which is not a map that can be round it`)
    if (!mayShare(map, site)) throw new Error(`${site.id} is too far from the middle of ${id}`)
    six.unshift(map)
  }
  if (six.some(({ level }, i) => level !== i + 1) || six.length !== 6) throw new Error(`${site.id} does not have six maps, one within another: plan them first`)
  if (Boolean(site.home) !== Boolean(six[5].plain)) throw new Error(`${site.id} is not on the right sort of map`)
  return six
}

export function listFaults({ sites, maps }, options) {
  const found = sites.flatMap((site) => siteFaults(site, options))
  for (const list of [sites, maps]) for (const [i, { id }] of list.entries()) if (list.findIndex((each) => each.id === id) !== i) found.push(`${id} is there twice`)
  for (const site of sites) try {
    mapsFor(site, maps)
  } catch (error) {
    found.push(error.message)
  }
  return found
}
