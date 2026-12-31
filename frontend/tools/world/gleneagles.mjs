// Puts the maps and outlines the owner approved at Gleneagles into world-scotland-2.tar, exactly as they are:
//   node tools/world/gleneagles.mjs --from <mock-up-2> --light <folder made by smaller.mjs> --to <folder for archives>
//     --extract <answer from OpenStreetMap> --extract <another>
// These maps are never baked again without the owner seeing old and new side by side.
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { extractFile, mergeExtracts } from './extract.mjs'
import { drawnFromMap } from './notices.mjs'
import { named, packMap, packSite, writeArchive } from './pack.mjs'

const NAME = 'world-scotland-2.tar' // the first had no licences in it
const PLACE = 'the-gleneagles-hotel' // as in places.json
const READ = { all: '2026-12-31' }
const NO_HOMES = () => true // a hotel, with no home of the game's near it
/** From tool/globe/tiles.mjs of the mock-up. The maps lie along the National Grid, as the model of the hotel does. */
const MIDDLE = { lat: 56.283400238677444, lng: -3.7524101114158688, turn: 1.4580854752647199 }
/** From src/globe/load.js of the mock-up. */
const STEEP = [26, 14, 9, 5, 3.2, 2.4, 1.1]
const WORLD_HALF = 2.1e7

/** NASA's pictures are in every level: each takes its light and its sea from the one round it. */
const ALL = ['blue-marble', 'black-marble', 'terrain-tiles']
/** What each level was made from, by tool/globe/raw.mjs and bake.mjs. */
const SOURCES = [
  [...ALL, 'viirs-clouds', 'natural-earth'],
  [...ALL, 'natural-earth'],
  [...ALL, 'natural-earth', 'sentinel-2-2017'],
  [...ALL, 'natural-earth', 'sentinel-2-2017'],
  [...ALL, 'natural-earth', 'sentinel-2-2017'],
  [...ALL, 'sentinel-2-2017'],
  [...ALL, 'sentinel-2-2017', 'openstreetmap', 'scotland-lidar'],
]

function maps(folder, about, detail) {
  return STEEP.map((steep, level) => {
    const was = level || 'w'
    const { half = WORLD_HALF, grid, step, span } = about[was]
    const read = (name) => readFileSync(join(folder, `${was}-${name}`))
    const names = ['colour', 'water', 'lights', 'relief', ...(level ? [] : ['cloud'])]
    const middle = level ? MIDDLE : { lat: 0, lng: 0, turn: 0 }
    return packMap({
      id: level ? `gleneagles-${level}` : 'world', detail, level, half, ...middle, steep, span, sources: SOURCES[level],
      pictures: Object.fromEntries(names.map((name) => [name, read(`${name}.webp`)])),
      land: { grid, step, content: read('land.bin') },
    })
  })
}

/** Takes the outlines apart by where each came from. site.ts puts them together again. */
export function layersOf({ datum, cx, cz, h, trees, buildings, water, areas, lines, hedges }) {
  const MEASURED = 5 // the first numbers of a building are heights, and the rest its outline
  return {
    osm: { sources: ['openstreetmap'], data: { buildings: buildings.map((each) => each.slice(MEASURED)), water: water.map(({ rings }) => rings), areas, lines, hedges } },
    // the ground was lowered under water, and the crowns and roofs were found inside outlines, so the map had a part in it too
    survey: { sources: ['scotland-lidar', 'terrain-tiles', 'openstreetmap'], data: { datum, cx, cz, h, trees, buildings: buildings.map((each) => each.slice(0, MEASURED)), water: water.map(({ y }) => y) } },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values: { from, light, to, extract } } = parseArgs({ options: { from: { type: 'string' }, light: { type: 'string' }, to: { type: 'string' }, extract: { type: 'string', multiple: true } } })
  const load = async (path) => (await import(pathToFileURL(resolve(from, path)).href)).default
  const about = await load('src/globe/about.js')
  const site = packSite({ id: PLACE, maps: ['world', 1, 2, 3, 4, 5, 6].map((each) => (each === 'world' ? each : `gleneagles-${each}`)), ...MIDDLE, layers: layersOf(await load('src/places/gleneagles-data.js')) })
  const made = [...maps(resolve(from, 'src/globe/data'), about, 'fine'), ...maps(resolve(light), about, 'light'), site].map(named)
  const files = [...made, extractFile('gleneagles', mergeExtracts(extract.map((path) => JSON.parse(readFileSync(resolve(path), 'utf8')))), drawnFromMap(made), { clear: NO_HOMES })]
  mkdirSync(resolve(to), { recursive: true })
  const { bytes, sha256 } = writeArchive({ name: NAME, files, folder: resolve(to), read: READ })
  for (const { name, bytes: { length } } of files) console.log(`${name}: ${length}`)
  console.log(`${NAME}: ${bytes} bytes, ${sha256}`)
}
