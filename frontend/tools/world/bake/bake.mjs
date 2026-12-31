// Bakes the maps of any place on Earth. See README.md beside this file.
//   node tools/world/bake/bake.mjs plan                      chooses the middles of the maps for sites.json, sharing where it can
//   node tools/world/bake/bake.mjs bring --to <folder> [site ...]    downloads the regions of OpenStreetMap that the sites lie in
//   node tools/world/bake/bake.mjs outlines --to <folder> [site ...] takes from them what the maps need
//   node tools/world/bake/bake.mjs pins --to <folder>         says which sites are not where OpenStreetMap has what they are named for
//   node tools/world/bake/bake.mjs gather --to <folder> [site ...]   fetches: mostly waiting, so it may run beside other work
//   node tools/world/bake/bake.mjs make --to <folder> [site ...]     makes maps and site packs from what was gathered
//   node tools/world/bake/bake.mjs archive --to <folder> --name world-<region>-<n>.tar [site ...]
// `--also` is a folder of tiles to read from first, `--hidden` the private list, `--standing` a folder of finished maps to build on.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { open } from '../../../src/world/maps/pack.ts'
import { APPROVED } from '../sources.mjs'
import { named, writeArchive } from '../pack.mjs'
import { gzipSync } from 'node:zlib'
import { fromEarth } from '../../../src/world/maps/where.ts'
import { HUSH } from './closest.mjs'
import { offered } from './osm.mjs'
import { pinFaults } from './faults.mjs'
import { gather } from './gather.mjs'
import { listFaults, mapsFor, pins, readHidden, readSites, writeSites } from './list.mjs'
import { planMaps } from './plan.mjs'
import { shelfIn } from './shelf.mjs'

const { positionals: [what, ...ids], values } = parseArgs({
  allowPositionals: true,
  options: { to: { type: 'string' }, also: { type: 'string' }, hidden: { type: 'string' }, standing: { type: 'string' }, name: { type: 'string' }, again: { type: 'boolean' }, dry: { type: 'boolean' } },
})
const list = readSites()
const hidden = readHidden(values.hidden)
const chosen = ids.length ? ids.map((id) => list.sites.find((site) => site.id === id) ?? stop(`There is no "${id}" in sites.json`)) : list.sites

function stop(why) {
  console.error(why)
  process.exit(1)
}

/** Settled maps stay where they are, so that a new place never moves an old one's maps. */
function plan() {
  const others = pins().filter(({ id }) => !list.sites.some((site) => site.id === id))
  const kept = list.maps.filter(({ kept }) => kept)
  const { maps, uses } = planMaps({ sites: list.sites, others, standing: values.again ? kept : list.maps })
  const all = [...maps, ...kept.filter(({ id }) => !maps.some((map) => map.id === id))]
  console.log(`${list.sites.length} sites use ${maps.length} maps`)
  for (const level of [1, 2, 3, 4, 5, 6]) console.log(`  level ${level}: ${maps.filter((map) => map.level === level).length}`)
  const everything = planMaps({ sites: [...list.sites, ...others], standing: values.again ? kept : list.maps })
  console.log(`All ${list.sites.length + others.length} places would use ${everything.maps.length}`)
  if (!values.dry) writeSites({ sites: list.sites.map(({ on: _, ...site }) => ({ ...site, on: uses.get(site.id)[5] })), maps: all })
}

async function bring() {
  const { bringRegion } = await import('./extracts.mjs')
  const shelf = shelfOf()
  for (const region of new Set(chosen.flatMap(({ extract }) => extract ?? []))) try {
    await bringRegion(region, { shelf })
    console.log(`${region} is here`)
  } catch (error) {
    console.error(`${region}: ${error.message}`)
    process.exitCode = 1
  }
}

/** Takes streets, roofs and water from downloaded extracts, each read once for all the maps in it. */
async function outlines() {
  const { outlinesFrom } = await import('./extracts.mjs')
  const shelf = shelfOf()
  const regions = new Map()
  for (const map of mapsOf(chosen).filter(({ level, plain }) => level === 6 && !plain)) {
    const sites = nearest(map)
    const region = sites.find(({ extract }) => extract)?.extract ?? stop(`${map.id} does not say which extract it is in`)
    const key = [region].flat().join(' ')
    regions.set(key, [...(regions.get(key) ?? []), { map, sites }])
  }
  for (const [region, wanted] of regions) try {
    const start = Date.now()
    const done = await outlinesFrom(region.split(' '), wanted, { shelf })
    if (done.length) console.log(`${region}: ${done.join(', ')}, in ${Math.round((Date.now() - start) / 1000)} s`)
  } catch (error) {
    console.error(`${region}: ${error.message}`)
    process.exitCode = 1
  }
}

function checkPins() {
  const shelf = shelfOf()
  const wanted = chosen.filter(({ home }) => !home)
  const faults = wanted.flatMap((site) => {
    if (!shelf.has(site.id, 'pin')) return [`${site.id}: its extract has not been read yet`]
    return pinFaults(site, JSON.parse(readFileSync(join(shelf.root, 'work', site.id, 'pin'), 'utf8')))
  })
  console.log(faults.length ? faults.join('\n') : `All ${wanted.length} are where they should be. ${chosen.length - wanted.length} private homes are not looked up.`)
  if (faults.length) process.exitCode = 1
}

const shelfOf = () => shelfIn(resolve(values.to ?? stop('Say where with --to')))
/** The maps of the chosen sites, widest first, each once and with the sites that it is the nearest for. */
function mapsOf(sites) {
  const all = new Map()
  for (const site of sites) for (const map of mapsFor(site, list.maps)) all.set(map.id, map)
  return [...all.values()].filter(({ kept }) => !kept).sort((a, b) => a.level - b.level)
}
const nearest = (map) => (map.level === 6 ? list.sites.filter((site) => mapsFor(site, list.maps)[5].id === map.id) : [])
const pictureOf = (map) => map.picture ?? undefined

async function gatherAll() {
  const { tileShelf } = await import('./tiles.mjs')
  const shelf = shelfOf()
  const tiles = tileShelf({ folder: shelf.tiles, also: values.also && resolve(values.also) })
  for (const map of mapsOf(chosen)) {
    const start = Date.now()
    try {
      await gather(map, { shelf, tiles, sites: nearest(map), picture: pictureOf(map) })
      console.log(`${map.id}: gathered in ${Math.round((Date.now() - start) / 1000)} s`)
    } catch (error) {
      console.error(`${map.id}: ${error.message}`)
      process.exitCode = 1
    }
  }
}

async function makeAll() {
  const { make } = await import('./make.mjs')
  const { makeSite } = await import('./site.mjs')
  const shelf = shelfOf()
  const nowhere = { sampler() { throw new Error('is not gathered yet') } }
  const homes = list.sites.filter(({ home }) => home)
  const upFor = ({ within }) => {
    const path = shelf.find(`${within}-fine`) ?? (values.standing && join(resolve(values.standing), readdirSync(resolve(values.standing)).find((name) => name.startsWith(`${within}-fine-`)) ?? stop(`${within} is not made yet`)))
    return readFileSync(path ?? stop(`${within} is not made yet`))
  }
  for (const map of mapsOf(chosen)) {
    if (shelf.find(`${map.id}-fine`) && !values.again) continue
    const start = Date.now()
    try {
      const from = await gather(map, { shelf, tiles: nowhere, ask: () => { throw new Error('is not gathered yet') }, sites: nearest(map), picture: pictureOf(map) })
      const { files, faults } = await make(map, { from, up: map.within ? upFor(map) : null, homes, cloudy: map.cloudy, mend: map.mend })
      if (faults.length) throw new Error(faults.join('; '))
      const sizes = Object.values(files).map((file) => `${Math.round(shelf.finish(file).bytes / 1000)} KB`)
      console.log(`${map.id}: ${sizes.join(' and ')}, in ${Math.round((Date.now() - start) / 1000)} s`)
    } catch (error) {
      console.error(`${map.id}: ${error.message}`)
      process.exitCode = 1
    }
  }
  for (const site of chosen) {
    if (shelf.find(`${site.id}-site`) && !values.again) continue
    try {
      const six = mapsFor(site, list.maps)
      const layers = []
      for (const map of six.slice(3).reverse()) layers.push({ map, height: await shelf.numbers(map.id, 'height', Float32Array, missing), cover: await shelf.numbers(map.id, 'cover', Uint8Array, missing) })
      const surveys = [...new Set((await Promise.all(six.slice(3).map(({ id }) => shelf.words(id, 'surveys', missing)))).flat())].sort()
      const osm = site.home ? null : await shelf.words(six[5].id, 'osm', missing)
      const crowns = site.home ? null : await shelf.numbers(site.id, 'crowns', Uint8Array, missing)
      const { bytes } = shelf.finish(makeSite(site, { maps: six.map(({ id }) => id), layers, surveys, osm, crowns, homes }))
      console.log(`${site.id}: a pack of ${Math.round(bytes / 1000)} KB`)
    } catch (error) {
      console.error(`${site.id}: ${error.message}`)
      process.exitCode = 1
    }
  }
}
function missing() {
  throw new Error('is not gathered yet')
}

async function archive() {
  const shelf = shelfOf()
  const today = new Date().toISOString().slice(0, 10)
  const files = [...mapsOf(chosen).flatMap(({ id }) => [`${id}-fine`, `${id}-light`]), ...chosen.map(({ id }) => `${id}-site`)].map((what_) => {
    const file = readFileSync(shelf.find(what_) ?? stop(`${what_} is not made yet`))
    for (const source of open(file).told.sources) if (!APPROVED[source]) stop(`${what_} was made from "${source}", which is not approved`)
    return named(file)
  })
  const { name, bytes, sha256 } = writeArchive({ name: values.name ?? stop('Say which with --name'), files, folder: shelf.root, read: { all: today } })
  const homes = list.sites.filter(({ home }) => home)
  const drawnFrom = {}
  for (const map of mapsOf(chosen).filter(({ level, plain }) => level === 6 && !plain)) drawnFrom[map.id] = offered(await shelf.words(map.id, 'osm', missing), (lat, lng) => homes.every((home) => Math.hypot(...fromEarth(home, lat, lng)) >= HUSH))
  writeFileSync(join(shelf.root, name.replace(/\.tar$/, '-openstreetmap.json.gz')), gzipSync(JSON.stringify(drawnFrom)))
  console.log(`${name}: ${files.length} files, ${bytes} bytes, ${sha256}`)
}

const jobs = { plan, bring, outlines, pins: checkPins, gather: gatherAll, make: makeAll, archive }
if (!jobs[what]) stop(`Say what to do: ${Object.keys(jobs).join(', ')}`)
if (what !== 'plan') {
  const faults = listFaults(list, { hidden })
  if (faults.length) stop(faults.join('\n'))
}
await jobs[what]()
