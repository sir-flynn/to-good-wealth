// The list of places and maps, frontend/world/sites.json, and the check that it hangs together.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fromEarth, mayShare } from '../../../src/world/maps/where.ts'
import { mapFaults, siteFaults, toldFaults } from './faults.mjs'
import { isBare } from './homes.mjs'
import { LEVELS } from './levels.mjs'

export const SITES = fileURLToPath(new URL('../../../world/sites.json', import.meta.url))
const GAME = new URL('../../../../backend/internal/game/content/', import.meta.url)

/** Every place the game knows, with the pin it has on the small globe. */
export const pins = () => ['dreams', 'places'].flatMap((kind) => JSON.parse(readFileSync(new URL(`${kind}.json`, GAME), 'utf8')).map(({ id, name, location, blurb, lat, lng }) => ({ id, name, location, blurb, lat, lng, kind })))

export function readSites(path = SITES) {
  const { sites, maps, unsettled = [] } = JSON.parse(readFileSync(path, 'utf8'))
  return { sites, unsettled, maps: maps.map((map) => ({ half: LEVELS[map.level].half, turn: 0, within: null, ...map })) }
}

export function writeSites({ sites, maps, unsettled }, path = SITES) {
  const short = ({ half: _, turn, within, ...map }) => ({ ...map, ...(turn ? { turn } : {}), ...(within ? { within } : {}) })
  const lines = (list) => list.map((each) => `    ${JSON.stringify(each).replaceAll('":', '": ').replaceAll(',"', ', "').replaceAll('},{', '}, {')}`).join(',\n')
  writeFileSync(path, `{\n  "unsettled": ${JSON.stringify(unsettled).replaceAll(',', ', ')},\n  "sites": [\n${lines(sites)}\n  ],\n  "maps": [\n${lines(maps.map(short))}\n  ]\n}\n`)
}

/** What a line of the private list begins with that names a dream by its id: the owner has looked at what it is called, and it may stay. */
const ALLOWED = /^allowed:\s*/i
/** Each line that has something on it, with its number in the file. */
const linesOf = (path) => readFileSync(path, 'utf8').split('\n').map((line, i) => ({ line: line.trim(), n: i + 1 })).filter(({ line }) => line)
const allowedIn = (path) => (path === undefined ? [] : linesOf(path).filter(({ line }) => ALLOWED.test(line)).map(({ line, n }) => ({ id: line.replace(ALLOWED, ''), n })))

/** The dreams that the private list allows their names. Which they are is as private as the rest of it. Any other is refused for a name that is nearly on the list. */
export const readAllowed = (path) => new Set(allowedIn(path).map(({ id }) => id))
/** The numbers of the lines that allow what is no dream, as a slip of the pen does. Nothing but the number is told. */
export const strangeAllowed = (path, known = pins()) => allowedIn(path).filter(({ id }) => !known.some((each) => each.id === id && each.kind !== 'places')).map(({ n }) => n)

/** Reads the private list: a name to a line, or a name, a latitude and a longitude with commas between. A list that was asked for and is not there, or is empty, or has a position that cannot be read, stops everything. */
export function readHidden(path) {
  if (path === undefined) return []
  if (!existsSync(path)) throw new Error('The private list is not where you say')
  const lines = linesOf(path)
  if (lines.every(({ line }) => ALLOWED.test(line))) throw new Error('The private list is empty')
  return lines.flatMap(({ line, n }) => {
    if (ALLOWED.test(line)) return []
    const [, name, lat, lng] = /^(.*?)(?:,\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?))?$/.exec(line)
    // told by its number alone, as what is on the list is told to nobody
    const placed = lat !== undefined
    if (/\d\.\d|°|\d,\d+\D+\d+,\d+\D*$/.test(name) || (placed && (!name.trim() || Math.abs(lat) > 90 || Math.abs(lng) > 180))) throw new Error(`Line ${n} of the private list has a position that cannot be read. Write a name, a latitude and a longitude, with commas between`)
    return [{ name, lat: placed ? Number(lat) : NaN, lng: placed ? Number(lng) : NaN }]
  })
}

/** How much the private list can guard, without a word of what is on it. */
export function toldOfHidden(hidden) {
  const placed = hidden.filter(({ lat }) => Number.isFinite(lat)).length
  return `The private list has ${hidden.length} entries, and ${placed} of them say where they are. ${placed < hidden.length ? `The other ${hidden.length - placed} are only looked for by name: a place beside one is not noticed.` : ''}`.trim()
}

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
  if (isBare(site) !== Boolean(six[5].plain)) throw new Error(`${site.id} is not on the right sort of map`)
  return six
}

/** About this near to where the small globe has a private home whose real spot nobody has settled, no nearest map is made: it might show the home. */
const UNSURE = 15_000
/** Metres from a private home to its pin on the small globe, at the most. The pin has two decimals. */
const PIN = 1000

export function listFaults({ sites, maps, unsettled = [] }, { hidden, allowed = new Set(), known = pins() } = {}) {
  const homes = sites.filter(({ home }) => home)
  // the other places are inns and clubs that go by their real names, as the owner decided, so only the dreams are read for private ones
  const found = [...sites.flatMap((site) => siteFaults(site, { hidden })), ...maps.flatMap((map) => mapFaults(map, homes)), ...known.filter(({ kind }) => kind !== 'places').flatMap((each) => toldFaults(each, { hidden, named: allowed.has(each.id) }))]
  // its own name is not looked up anywhere, so this is all that would tell of a pin left behind
  for (const home of homes) {
    const pin = known.find(({ id }) => id === home.id)
    if (pin && Math.hypot(...fromEarth({ ...home, turn: 0 }, pin.lat, pin.lng)) > PIN) found.push(`${home.id} is not where the small globe has its pin`)
  }
  for (const id of unsettled) {
    const pin = known.find((each) => each.id === id)
    if (!pin) found.push(`"${id}" is said to be a private home, and the game does not know it`)
    else for (const map of maps) if (map.level === 6 && Math.hypot(...fromEarth({ ...map, turn: 0 }, pin.lat, pin.lng)) < UNSURE) found.push(`${map.id} may show ${id}, a private home: settle where that is first`)
    if (sites.some((site) => site.id === id)) found.push(`${id} is on the list, and is said not to be settled`)
  }
  for (const list of [sites, maps]) for (const [i, { id }] of list.entries()) if (list.findIndex((each) => each.id === id) !== i) found.push(`${id} is there twice`)
  for (const site of sites) try {
    mapsFor(site, maps)
  } catch (error) {
    found.push(error.message)
  }
  return found
}
