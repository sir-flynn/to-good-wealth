// Downloads whole regions of OpenStreetMap, as its public query server is not for work like this, and takes from each what the
// maps in it need.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { outlinedFor } from './gather.mjs'
import { join } from 'node:path'
import { bringLarge } from './net.mjs'
import { aboutMap, thingBy } from './osm.mjs'
import { readExtract } from './pbf.mjs'

const MOST = 1_500_000_000
const MARGIN = 5200 // metres each way: the nearest map, and enough beyond it to close the outlines that leave it

const boxAbout = ({ lat, lng, margin = MARGIN }) => {
  const up = margin / 111_320
  const across = up / Math.cos((lat * Math.PI) / 180)
  return { south: lat - up, north: lat + up, west: lng - across, east: lng + across }
}

const pathOf = (region, { root }) => join(root, 'extracts', `${region.replaceAll('/', '-')}.osm.pbf`)

/** Only downloads a region, if it is not here yet. */
export async function bringRegion(region, { shelf, ask }) {
  if (!/^[a-z-]+(\/[a-z-]+){1,3}$/.test(region)) throw new Error(`"${region}" is not the name of a region`)
  const path = pathOf(region, shelf)
  if (!existsSync(path)) {
    const { from, sha256 } = await bringLarge(`https://download.geofabrik.de/${region}-latest.osm.pbf`, path, { ask, most: MOST })
    writeFileSync(`${path}.from`, `${from}\n${sha256}\n`)
  }
  return path
}

/** Where a region really came from, and its sum, which is kept so that it can be told later which file a map was made from. */
export function cameFrom(region, shelf) {
  const [address, sha256] = readFileSync(`${pathOf(region, shelf)}.from`, 'utf8').split('\n')
  return { address, sha256 }
}

/** What a site was found by, kept as long as the site names the same thing. */
export const pinOf = (site, shelf) => shelf.of(site.id, site.near.id)

/** Those that say what they were found by. A private home does not, wherever it stands. */
const named = (sites) => sites.filter(({ near }) => near)

/** `wanted` are { map, sites } that lie in the same region or regions, such as "europe/denmark". A small country and its neighbour are two. */
export async function outlinesFrom(regions, wanted, { shelf, ask }) {
  const lacking = wanted.filter(({ map, sites }) => !shelf.of(map.id, outlinedFor(map, sites)).has('osm') || named(sites).some((site) => !pinOf(site, shelf).has('pin')))
  if (!lacking.length) return []
  const boxes = lacking.map(({ map, sites }) => boxAbout({ ...map, margin: sites.find(({ margin }) => margin)?.margin }))
  const seen = new Set()
  let all
  for (const region of regions) {
    const path = await bringRegion(region, { shelf, ask })
    const { osm3s, elements } = readExtract(path, boxes)
    all ??= { osm3s: { timestamp_osm_base: osm3s.timestamp_osm_base ?? dayIn(cameFrom(region, shelf).address) }, elements: [] }
    for (const each of elements) {
      const id = `${each.type}/${each.id}`
      if (!seen.has(id)) all.elements.push(each) // what lies on a border is in both
      seen.add(id)
    }
  }
  for (const { map, sites } of lacking) {
    await shelf.of(map.id, outlinedFor(map, sites)).words('osm', () => aboutMap(map, all, sites))
    for (const site of named(sites)) await pinOf(site, shelf).words('pin', () => thingBy(site.near.id, all))
  }
  return lacking.map(({ map }) => map.id)
}

/** The day in the address of an extract: scotland-261230.osm.pbf is of 30 December 2026. */
export const dayIn = (address) => address.replace(/^.*-(\d\d)(\d\d)(\d\d)\.osm\.pbf$/s, '20$1-$2-$3')
