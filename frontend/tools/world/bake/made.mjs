// What each finished file was made from. A finished file is kept only while all of that is as it was: the place on the list, the private
// homes about it, what was gathered, the map round it and the baker's own way of drawing. An old map beside a newer one, or beside newer
// data of OpenStreetMap, would show what those leave out, and so where a private home is.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { estatesOn, plotFaults } from './estates.mjs'
import { CROWNS, gather, outlinedFor } from './gather.mjs'
import { homesOn, isBare, withoutHomes } from './homes.mjs'
import { spotOf } from './shelf.mjs'

/** Of the baker, what has no say in how a finished file looks. Anything new counts until it is named here. */
const NO_SAY = /\.test\.mjs$|^(bake|extracts|faults|clearway|list|made|net|pbf|pieces|plan|quiet|shelf|spots|weigh|where-to)\.mjs$/
/** The files that say how everything is drawn and packed, with the versions of the packages that do it. */
export const recipeFiles = () => [
  ...readdirSync(new URL('.', import.meta.url)).filter((name) => name.endsWith('.mjs') && !NO_SAY.test(name)).sort().map((name) => `./${name}`),
  './package-lock.json', '../pack.mjs', '../../../src/world/maps/pack.ts', '../../../src/world/maps/where.ts',
]

const sumOf = (...parts) => parts.reduce((sum, part) => sum.update(part), createHash('sha256')).digest('hex')
let recipe
const recipeNow = () => (recipe ??= sumOf(...recipeFiles().map((name) => `${name}\n${readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r', '')}`)))

/** One short mark for anything: a change to the least part of it makes another. */
export const markOf = (what) => sumOf(recipeNow(), JSON.stringify(what, function (key, value) {
  const own = this[key] // as a Buffer turns itself into a list first
  return ArrayBuffer.isView(own) ? `${own.constructor.name} ${sumOf(Buffer.from(own.buffer, own.byteOffset, own.byteLength))}` : value
}))

/** What a map is made with now, for make, and the mark of all that. Whatever else make is ever given belongs in `options` too. */
export async function mapJob(map, { shelf, sites, homes, estates, up, size }) {
  const { osm, ...rest } = await gather(map, { shelf, sites, picture: map.picture, still: true, size })
  const options = { from: { ...rest, ...(osm && { osm: withoutHomes(osm, homes) }) }, up, homes: homesOn(map, homes), estates: estatesOn(map, estates), cloudy: map.cloudy, mend: map.mend, size }
  return { options, mark: markOf({ map, options }) }
}

/** The same for a site pack, for makeSite. `six` are its maps, the widest first, and `sites` all the places on the nearest of them. */
export async function siteJob(site, { shelf, six, sites, homes, estates }) {
  const still = { still: true }
  const layers = []
  const surveys = new Set()
  for (const map of six.slice(3).reverse()) {
    const work = shelf.of(map.id, spotOf(map), still)
    layers.push({ map, height: await work.numbers('height', Float32Array), cover: await work.numbers('cover', Uint8Array) })
    for (const survey of await work.words('surveys')) surveys.add(survey)
  }
  const osm = isBare(site) ? null : withoutHomes(await shelf.of(six[5].id, outlinedFor(six[5], sites), still).words('osm'), homes)
  const crowns = isBare(site) ? null : await shelf.of(site.id, spotOf(site), still).numbers('crowns', Uint8Array)
  const misplaced = osm ? plotFaults(site, osm) : []
  if (misplaced.length) throw new Error(misplaced.join('; '))
  const about = { lat: site.lat, lng: site.lng, half: CROWNS }
  const options = { maps: six.map(({ id }) => id), layers, surveys: [...surveys].sort(), osm, crowns, homes: homesOn(about, homes), estates: estatesOn(about, estates) }
  return { options, mark: markOf({ site, options }) }
}
