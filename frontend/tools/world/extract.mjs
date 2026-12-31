// The OpenStreetMap data that maps were drawn from, as it has to be offered with them: every answer we had, put together in one file.
import { EXTRACT } from './notices.mjs'
import { APPROVED } from './sources.mjs'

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
  const { licence, terms, wording, address } = APPROVED.openstreetmap
  return {
    licence, terms, wording, address, taken: answers.map(({ osm3s }) => osm3s.timestamp_osm_base),
    changes: 'Several answers were put together, each thing once. Nothing else was changed.', elements: [...things.values()],
  }
}

/** Ready for an archive. `covers` are the ids of the maps and places that were made from it. */
export const extractFile = (place, extract, covers) => ({ name: `${place}${EXTRACT}`, kind: 'notice', covers, bytes: Buffer.from(`${JSON.stringify(extract)}\n`), sources: ['openstreetmap'] })
