// The OpenStreetMap data that maps were drawn from, as it has to be offered with them: every answer we had, put together in one file.
import { isDeepStrictEqual } from 'node:util'
import { EXTRACT } from './notices.mjs'
import { APPROVED } from './sources.mjs'

const KINDS = ['node', 'way', 'relation']
/** The words that go in the data itself, as the licence wants. */
const wordsOfToday = () => {
  const { licence, terms, wording, address } = APPROVED.openstreetmap
  return { licence, terms, wording, address }
}

/** Every spot a thing touches. One that does not say where it is cannot be offered, as nobody could tell whose home it is near. */
function spotsOf({ type, id, lat, lon, geometry, members }) {
  const spots = type === 'node' ? [{ lat, lon }] : (geometry ?? members?.flatMap((each) => each.geometry ?? [{ lat: each.lat, lon: each.lon }]) ?? [])
  if (!spots.length || !spots.every((spot) => Number.isFinite(spot?.lat) && Number.isFinite(spot?.lon))) throw new Error(`${type} ${id} does not say where all of it is`)
  return spots
}

/** Each thing once, in the order it came, and otherwise as it was. Answers from different days that disagree are not mixed. */
export function mergeExtracts(answers) {
  const things = new Map()
  for (const { elements } of answers) {
    for (const each of elements) {
      const id = `${each.type} ${each.id}`
      if (things.has(id) && JSON.stringify(things.get(id)) !== JSON.stringify(each)) throw new Error(`The answers from OpenStreetMap disagree about ${id}`)
      things.set(id, each)
    }
  }
  return {
    ...wordsOfToday(), taken: answers.map(({ osm3s }) => osm3s.timestamp_osm_base),
    changes: 'Several answers were put together, each thing once. Nothing else was changed.', elements: [...things.values()],
  }
}

const packed = (extract) => Buffer.from(`${JSON.stringify(extract)}\n`)

/**
 * Ready for an archive. `covers` are the ids of the maps and places that were made from it. `clear(lat, lng)` says whether a spot is far
 * enough from every private home. It has to be given, even where there is no such home: whoever compares the data with a map that leaves
 * something out would find the home.
 */
export function extractFile(place, extract, covers, { clear } = {}) {
  if (typeof clear !== 'function') throw new Error(`Say which spots of "${place}" are clear of private homes`)
  const elements = extract.elements.filter((each) => spotsOf(each).every(({ lat, lon }) => clear(lat, lon)))
  const offered = elements.length === extract.elements.length ? extract : { ...extract, elements, leftOut: true, changes: `${extract.changes} But what lies near a private home was left out.` }
  return { name: `${place}${EXTRACT}`, kind: 'notice', covers, bytes: packed(offered), sources: ['openstreetmap'] }
}

/** Throws unless a file really is data from OpenStreetMap, with the words of today in it. */
export function checkExtract({ name, bytes }) {
  let extract
  try {
    extract = JSON.parse(bytes)
  } catch {
    throw new Error(`"${name}" cannot be read`)
  }
  const { elements, licence, terms, wording, address } = extract ?? {}
  if (!Array.isArray(elements) || !elements.length || !elements.every((each) => KINDS.includes(each?.type) && Number.isInteger(each.id))) throw new Error(`"${name}" does not hold data from OpenStreetMap`)
  if (!isDeepStrictEqual({ licence, terms, wording, address }, wordsOfToday())) throw new Error(`"${name}" does not carry the licence of OpenStreetMap as it should by now. Make the archive again under a new name: see relicence.mjs`)
}

/** The same data, with the words of today. */
export const reworded = (bytes) => packed({ ...JSON.parse(bytes), ...wordsOfToday() })
