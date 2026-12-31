// Bakes the maps of any place on Earth. See README.md beside this file.
//   node tools/world/bake/bake.mjs plan                      chooses the middles of the maps for sites.json, sharing where it can
//   node tools/world/bake/bake.mjs ready [site ...]          says whether they can be made here, or need finished maps from elsewhere
//   node tools/world/bake/bake.mjs bring --to <folder> [site ...]    downloads the regions of OpenStreetMap that the sites lie in
//   node tools/world/bake/bake.mjs outlines --to <folder> [site ...] takes from them what the maps need
//   node tools/world/bake/bake.mjs pins --to <folder>         says which sites are not where OpenStreetMap has what they are named for
//   node tools/world/bake/bake.mjs gather --to <folder> [site ...]   fetches: mostly waiting, so it may run beside other work
//   node tools/world/bake/bake.mjs make --to <folder> [site ...]     makes maps and site packs from what was gathered
//   node tools/world/bake/bake.mjs archive --to <folder> --name world-<region>-<n>.tar [--instead <the one before>] [site ...]
// `--also` is a folder of tiles to read from first, `--standing` a folder of finished maps to build on, `--hidden` the private list, `--instead` an
// archive that the new one takes the place of. An archive needs the list, or `--no-hidden-list` from somebody who knows that there is none.
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { open } from '../../../src/world/maps/pack.ts'
import { readLock } from '../check.mjs'
import { extractFile } from '../extract.mjs'
import { APPROVED } from '../sources.mjs'
import { named, writeArchive } from '../pack.mjs'
import { offered } from './osm.mjs'
import { plotFaults, withoutHouses } from './estates.mjs'
import { creditFaults, pinFaults } from './faults.mjs'
import { gather, outlinedFor } from './gather.mjs'
import { clearOf, isBare } from './homes.mjs'
import { listFaults, mapsFor, pins, readHidden, readSites, writeSites } from './list.mjs'
import { planMaps } from './plan.mjs'
import { shelfIn, spotOf } from './shelf.mjs'
import { weightFaults } from './weigh.mjs'
import { folderFor } from './where-to.mjs'

const { positionals: [what, ...ids], values } = parseArgs({
  allowPositionals: true,
  options: { to: { type: 'string' }, also: { type: 'string' }, hidden: { type: 'string' }, standing: { type: 'string' }, name: { type: 'string' }, instead: { type: 'string' }, 'no-hidden-list': { type: 'boolean' }, again: { type: 'boolean' }, dry: { type: 'boolean' } },
})
const list = readSites()
const homes = list.sites.filter(isBare)
const estates = list.sites.filter(({ estate }) => estate)
const hidden = orStop(() => readHidden(values.hidden))
const chosen = ids.length ? ids.map((id) => list.sites.find((site) => site.id === id) ?? stop(`There is no "${id}" in sites.json`)) : list.sites

function stop(why) {
  console.error(why)
  process.exit(1)
}

/** What a check gives, or its reason for refusing, told plainly. */
function orStop(check) {
  try {
    return check()
  } catch (error) {
    return stop(error.message)
  }
}

/** The maps a site has already, unless it is new or has moved out of one of them. */
function sixOf(site) {
  try {
    return [[site.id, mapsFor(site, list.maps).map(({ id }) => id)]]
  } catch {
    return null
  }
}

/** Settled maps stay where they are, so that a new place never moves an old one's maps. */
function plan() {
  const others = pins().filter(({ id }) => !list.sites.some((site) => site.id === id))
  const kept = list.maps.filter(({ kept }) => kept)
  const settled = new Map(values.again ? [] : list.sites.flatMap((site) => sixOf(site) ?? []))
  const { maps, uses } = planMaps({ sites: list.sites, others, standing: values.again ? kept : list.maps, settled })
  const all = [...maps, ...kept.filter(({ id }) => !maps.some((map) => map.id === id))]
  console.log(`${list.sites.length} sites use ${maps.length} maps`)
  for (const level of [1, 2, 3, 4, 5, 6]) console.log(`  level ${level}: ${maps.filter((map) => map.level === level).length}`)
  const everything = planMaps({ sites: [...list.sites, ...others], standing: values.again ? kept : list.maps, settled })
  console.log(`All ${list.sites.length + others.length} places would use ${everything.maps.length}`)
  if (!values.dry) writeSites({ unsettled: list.unsettled, sites: list.sites.map(({ on: _, ...site }) => ({ ...site, on: uses.get(site.id)[5] })), maps: all })
}

const shelfOf = () => shelfIn(orStop(() => folderFor(values.to ?? stop('Say where with --to'))))
/** The maps of the chosen sites, widest first, each once and with the sites that it is the nearest for. */
function mapsOf(sites) {
  const all = new Map()
  for (const site of sites) for (const map of mapsFor(site, list.maps)) all.set(map.id, map)
  return [...all.values()].filter(({ kept }) => !kept).sort((a, b) => a.level - b.level)
}
const nearest = (map) => (map.level === 6 ? list.sites.filter((site) => mapsFor(site, list.maps)[5].id === map.id) : [])

/** Finished maps that were made elsewhere, by what they are. */
const standing = values.standing ? orStop(() => readdirSync(resolve(values.standing))) : []
const standingPath = (what) => {
  const name = standing.find((each) => each.startsWith(`${what}-`))
  return name && join(resolve(values.standing), name)
}

/** Some places lie in maps that were made elsewhere. Without those, nothing nearer can take its light from them. */
function ready() {
  const lacking = chosen.flatMap((site) => {
    const out = mapsFor(site, list.maps).filter(({ id, kept }) => kept && !standingPath(`${id}-fine`))
    return out.length ? [`${site.id} lies in ${out.map(({ id }) => id).join(', ')}, made elsewhere: give the folder that has them with --standing`] : []
  })
  if (lacking.length) stop(lacking.join('\n'))
}

async function bring() {
  const { bringRegion } = await import('./extracts.mjs')
  const shelf = shelfOf()
  for (const region of new Set(chosen.flatMap(({ extract }) => extract ?? []))) await each(region, async () => {
    await bringRegion(region, { shelf })
    return 'is here'
  })
}

/** Does one thing out of many and says how it went. What goes wrong with it does not stop the others. */
async function each(what_, job) {
  const start = Date.now()
  try {
    const said = await job()
    if (said) console.log(`${what_}: ${said}, in ${Math.round((Date.now() - start) / 1000)} s`)
  } catch (error) {
    console.error(`${what_}: ${error.message}`)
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
  for (const [region, wanted] of regions) await each(region, async () => (await outlinesFrom(region.split(' '), wanted, { shelf })).join(', '))
}

async function checkPins() {
  const { pinOf } = await import('./extracts.mjs')
  const shelf = shelfOf()
  const wanted = chosen.filter(({ home }) => !home)
  const faults = []
  for (const site of wanted) {
    const pin = pinOf(site, shelf)
    faults.push(...(pin.has('pin') ? pinFaults(site, await pin.words('pin')) : [`${site.id}: its extract has not been read yet`]))
  }
  console.log(faults.length ? faults.join('\n') : `All ${wanted.length} are where they should be. ${chosen.length - wanted.length} private homes are not looked up.`)
  if (faults.length) process.exitCode = 1
}

async function gatherAll() {
  const { tileShelf } = await import('./tiles.mjs')
  const shelf = shelfOf()
  const tiles = tileShelf({ folder: shelf.tiles, also: values.also && resolve(values.also) })
  for (const map of mapsOf(chosen)) await each(map.id, async () => {
    await gather(map, { shelf, tiles, sites: nearest(map), picture: map.picture })
    return 'gathered'
  })
}

/** Whether a finished file is of the thing as the list has it now. */
const isStill = (path, wanted) => {
  if (!path) return false
  const { told } = open(readFileSync(path))
  return Object.entries(wanted).every(([key, value]) => JSON.stringify(told[key]) === JSON.stringify(value))
}

async function makeAll() {
  ready()
  const { make } = await import('./make.mjs')
  const { makeSite } = await import('./site.mjs')
  const shelf = shelfOf()
  const upFor = ({ within }) => readFileSync(shelf.find(`${within}-fine`) ?? standingPath(`${within}-fine`) ?? lacking(within))
  for (const map of mapsOf(chosen)) {
    const { id, half, lat, lng, turn } = map
    if (!values.again && ['fine', 'light'].every((detail) => isStill(shelf.find(`${id}-${detail}`), { half, lat, lng, turn }))) continue
    await each(id, async () => {
      const from = await gather(map, { shelf, sites: nearest(map), picture: map.picture, still: true })
      const { files, faults } = await make(map, { from, up: map.within ? upFor(map) : null, homes, estates, cloudy: map.cloudy, mend: map.mend })
      if (faults.length) throw new Error(faults.join('; '))
      return Object.values(files).map((file) => `${Math.round(shelf.finish(file).bytes / 1000)} KB`).join(' and ')
    })
  }
  for (const site of chosen) {
    const six = mapsFor(site, list.maps)
    const maps = six.map(({ id }) => id)
    const { lat, lng, look, width } = site
    if (!values.again && isStill(shelf.find(`${site.id}-site`), { lat, lng, look, width, maps: ['world', ...maps] })) continue
    await each(site.id, async () => {
      const still = { still: true }
      const layers = []
      const surveys = new Set()
      for (const map of six.slice(3).reverse()) {
        const work = shelf.of(map.id, spotOf(map), still)
        layers.push({ map, height: await work.numbers('height', Float32Array), cover: await work.numbers('cover', Uint8Array) })
        for (const survey of await work.words('surveys')) surveys.add(survey)
      }
      const osm = isBare(site) ? null : await shelf.of(six[5].id, outlinedFor(six[5], nearest(six[5])), still).words('osm')
      const crowns = isBare(site) ? null : await shelf.of(site.id, spotOf(site), still).numbers('crowns', Uint8Array)
      const misplaced = osm ? plotFaults(site, osm) : []
      if (misplaced.length) throw new Error(misplaced.join('; '))
      const { bytes } = shelf.finish(makeSite(site, { maps, layers, surveys: [...surveys].sort(), osm, crowns, homes, estates }))
      return `a pack of ${Math.round(bytes / 1000)} KB`
    })
  }
}
function lacking(id) {
  throw new Error(`${id} is not made yet`)
}

async function archive() {
  if (values.hidden === undefined && !values['no-hidden-list']) stop('Name the private list with --hidden, or say with --no-hidden-list that there is none')
  ready()
  const { cameFrom } = await import('./extracts.mjs')
  const shelf = shelfOf()
  const pathOf = (what_) => shelf.find(what_) ?? standingPath(what_) ?? stop(`${what_} is not made yet`)
  const weigh = (what_) => readFileSync(pathOf(what_)).length
  const own = mapsOf(chosen)
  const plain = new Set(own.filter((map) => map.plain).map(({ id }) => id))
  const faults = chosen.flatMap((site) => weightFaults(site, mapsFor(site, list.maps), weigh))
  const files = [...own.flatMap(({ id }) => [`${id}-fine`, `${id}-light`]), ...chosen.map(({ id }) => `${id}-site`)].map((what_) => {
    const file = readFileSync(pathOf(what_))
    const { told } = open(file)
    for (const source of told.sources) if (!APPROVED[source]) faults.push(`${what_} was made from "${source}", which is not approved`)
    faults.push(...creditFaults(told, { plain: plain.has(told.id) }))
    return named(file)
  })
  if (faults.length) stop(faults.join('\n'))
  // beside the maps, as its licence asks, all that was taken from OpenStreetMap for each nearest one and the places on it, less what they leave out near a private home
  for (const map of own.filter(({ level, plain: bare }) => level === 6 && !bare)) {
    const from = await shelf.of(map.id, outlinedFor(map, nearest(map)), { still: true }).words('osm')
    files.push(extractFile(map.id.replace(/-6$/, ''), offered(withoutHouses(from, estates)), [map.id, ...chosen.filter(({ on }) => on === map.id).map(({ id }) => id)], clearOf(homes)))
  }
  const extracts = [...new Set(chosen.flatMap(({ extract }) => extract ?? []))].sort().map((region) => cameFrom(region, shelf))
  const known = readLock().sources // those keep the day on which they were read
  const today = new Date().toISOString().slice(0, 10)
  const read = Object.fromEntries(files.flatMap(({ sources }) => sources).filter((id) => !known[id]).map((id) => [id, today]))
  const { name, bytes, sha256 } = writeArchive({ name: values.name ?? stop('Say which with --name'), files, folder: shelf.root, read, extracts, instead: values.instead })
  console.log(`${name}: ${files.length} files, ${bytes} bytes, ${sha256}`)
}

const jobs = { plan, ready, bring, outlines, pins: checkPins, gather: gatherAll, make: makeAll, archive }
if (!jobs[what]) stop(`Say what to do: ${Object.keys(jobs).join(', ')}`)
if (what !== 'plan') {
  const faults = listFaults(list, { hidden })
  if (faults.length) stop(faults.join('\n'))
}
await jobs[what]()
