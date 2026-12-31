// Downloads whole regions of OpenStreetMap, as its public query server is not for work like this, and takes from each what the
// maps in it need.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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
  if (!existsSync(path)) writeFileSync(`${path}.from`, await bringLarge(`https://download.geofabrik.de/${region}-latest.osm.pbf`, path, { ask, most: MOST }))
  return path
}

/** `wanted` are { map, sites } that lie in the same region or regions, such as "europe/denmark". A small country and its neighbour are two. */
export async function outlinesFrom(regions, wanted, { shelf, ask }) {
  const lacking = wanted.filter(({ map, sites }) => !shelf.has(map.id, 'osm') || sites.some(({ id }) => !shelf.has(id, 'pin')))
  if (!lacking.length) return []
  const boxes = lacking.map(({ map, sites }) => boxAbout({ ...map, margin: sites.find(({ margin }) => margin)?.margin }))
  const seen = new Set()
  let all
  for (const region of regions) {
    const path = await bringRegion(region, { shelf, ask })
    const { osm3s, elements } = readExtract(path, boxes)
    all ??= { osm3s: { timestamp_osm_base: osm3s.timestamp_osm_base ?? dayIn(readFileSync(`${path}.from`, 'utf8')) }, elements: [] }
    for (const each of elements) {
      const id = `${each.type}/${each.id}`
      if (!seen.has(id)) all.elements.push(each) // what lies on a border is in both
      seen.add(id)
    }
  }
  for (const { map, sites } of lacking) {
    await shelf.words(map.id, 'osm', () => Buffer.from(JSON.stringify(aboutMap(map, all))))
    for (const site of sites) shelf.note(site.id, 'pin', Buffer.from(JSON.stringify(thingBy(site.near.id, all))))
  }
  return lacking.map(({ map }) => map.id)
}

/** The day in the address of an extract: scotland-261230.osm.pbf is of 30 December 2026. */
export const dayIn = (address) => address.replace(/^.*-(\d\d)(\d\d)(\d\d)\.osm\.pbf$/s, '20$1-$2-$3')
