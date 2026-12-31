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

/** `wanted` are { map, sites } that lie in one region, such as "europe/denmark". */
export async function outlinesFrom(region, wanted, { shelf, ask }) {
  if (!/^[a-z-]+(\/[a-z-]+){1,3}$/.test(region)) throw new Error(`"${region}" is not the name of a region`)
  const lacking = wanted.filter(({ map, sites }) => !shelf.has(map.id, 'osm') || sites.some(({ id }) => !shelf.has(id, 'pin')))
  if (!lacking.length) return []
  const path = join(shelf.root, 'extracts', `${region.replaceAll('/', '-')}.osm.pbf`)
  if (!existsSync(path)) writeFileSync(`${path}.from`, await bringLarge(`https://download.geofabrik.de/${region}-latest.osm.pbf`, path, { ask, most: MOST }))
  const all = readExtract(path, lacking.map(({ map, sites }) => boxAbout({ ...map, margin: sites.find(({ margin }) => margin)?.margin })))
  all.osm3s.timestamp_osm_base ??= dayIn(readFileSync(`${path}.from`, 'utf8'))
  for (const { map, sites } of lacking) {
    await shelf.words(map.id, 'osm', () => Buffer.from(JSON.stringify(aboutMap(map, all))))
    for (const site of sites) shelf.note(site.id, 'pin', Buffer.from(JSON.stringify(thingBy(site.near.id, all))))
  }
  return lacking.map(({ map }) => map.id)
}

/** The day in the address of an extract: scotland-261230.osm.pbf is of 30 December 2026. */
export const dayIn = (address) => address.replace(/^.*-(\d\d)(\d\d)(\d\d)\.osm\.pbf$/s, '20$1-$2-$3')
