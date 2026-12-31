// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MAGIC, open } from '../../src/world/maps/pack.ts'
import { EXTRACT, onlyInvented } from './notices.mjs'
import { outlineIn } from './outlines.mjs'

const INVENTED = 'frontend/world/test/'
const UNPACKED = 'frontend/.world'
/** Ground plans for the towns, drawn by us. tools/towns/make.test.mjs holds each to the sketch it is made from, so no other file is let by, not even in their folder. */
const PLANS = new Set(['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'].flatMap((kind) => [1, 2].map((n) => `frontend/src/scene/town/plans/${kind}-${n}.json`)))
/**
 * Pictures of places that players see without any map. A real map would look no different to this guard, so each is let by for its SHA-256
 * alone, once somebody has seen it drawn from the invented land.
 */
const STILLS = 'frontend/src/scene/world/stills/'
const APPROVED = new Map([
  ['the-gleneagles-hotel.webp', 'e5b26a437daf2c678f92791002367fbb55ef46baf27a80ce06c4fbdcc3cb3aa6'],
])
const SURVEY = /\.(tiff?|jp2|las|laz|zlas|copc|e57|osm|pbf|mvt|geojsonl?|geojsons|topojson|gpkg|shp|shx|dbf|kmz|kml|gpx|gml|wkt|wkb|fgb|hgt|asc|dem|mbtiles|pmtiles)$/i
const ARCHIVE = /\.((tar|tgz)(\.[a-z0-9]+)?|zip|7z|rar|gz|bz2|xz|zst|bak)$/i
/** How an archive begins, whatever it is called: zip, gzip and 7z. A tar says so further in. */
const PACKED = ['PK\x03\x04', '\x1f\x8b', '7z\xbc\xaf']
const TAR = { at: 257, says: 'ustar' }
/** Our own lists of where the places in the game are, one point for each. The shape of a place is not let by, even in these. */
const PLACES = new Set(['backend/internal/game/content/dreams.json', 'backend/internal/game/content/places.json', 'frontend/src/reel/moments.json', 'frontend/tools/places/journey.json', 'frontend/world/sites.json'])
/** The hotel we modelled by hand, in metres from its own middle, and invented figures for tests. Nothing in degrees and no line of many points is let by, even in these. */
const DRAWN = new Set(['fixtures.ts', 'gleneagles/garden/furniture.ts', 'gleneagles/grounds.ts', 'gleneagles/house/measures.ts', 'light/halo.test.ts'].map((name) => `frontend/src/world/places/${name}`))
/** Heights without a description, or a map that no longer begins as one. Nothing else of ours ends like this. */
const RAW = /\.bin$/i
/** The maps are painted in this format. These are the folders of our own pictures in it. */
const PAINTED = /\.webp$/i
const OUR_PICTURES = ['frontend/public/dreams/', 'frontend/src/scene/textures/', 'docs/images/']
/** Sketches of towns that we made up, from which those plans are worked out. */
const SKETCHES = new Set(['canal', 'garden', 'harbour'].map((kind) => `frontend/tools/towns/plans/${kind}.ts`))
const PAIR = String.raw`\[\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\]`
const RINGS = new RegExp(String.raw`[:=]\s*\[\s*\[\s*(?:${PAIR}\s*,?\s*){4,}`, 'g')
/** A list of rings of pairs, however short. The curves our models are turned from look the same, but stay within a few units, as metres and degrees do not. */
const hasRings = (text) => [...text.matchAll(RINGS)].some(([ring]) => ring.match(/\d+(\.\d+)?/g).some((number) => number >= 10))

function beginning(path) {
  const start = Buffer.alloc(8192)
  const file = openSync(path)
  try {
    return start.subarray(0, readSync(file, start)).toString('latin1')
  } finally {
    closeSync(file)
  }
}

/** The words of a file whatever it is called, or null for pictures, sounds and other such. Git tells them apart in the same way. */
function wordsOf(path, start) {
  if (start.startsWith('\xff\xfe')) return readFileSync(path, 'utf16le')
  return start.includes('\0') ? null : readFileSync(path, 'utf8')
}

const isPacked = (start) => PACKED.some((says) => start.startsWith(says)) || start.startsWith(TAR.says, TAR.at)

const isApproved = (name, path) => APPROVED.get(name.slice(STILLS.length)) === createHash('sha256').update(readFileSync(path)).digest('hex')

/** Whether a file is a map or place of the invented land, and of nothing else. */
function isInvented(path) {
  try {
    return onlyInvented([open(readFileSync(path)).told])
  } catch {
    return false
  }
}

export const tracked = (root) => execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean)

/** The files that must not be in git, each with why. */
export function strays(root, names = tracked(root)) {
  return names.flatMap((name) => {
    const path = join(root, name)
    if (ARCHIVE.test(name)) return [`${name}: an archive`]
    if (name.toLowerCase().includes(EXTRACT)) return [`${name}: data from OpenStreetMap`]
    if (!existsSync(path)) return []
    if (name.startsWith(INVENTED)) return isInvented(path) ? [] : [`${name}: not the invented land`]
    if (name.startsWith(STILLS)) return isApproved(name, path) ? [] : [`${name}: not one of the approved stills`]
    if (SURVEY.test(name)) return [`${name}: survey or map data`]
    if (name.startsWith(UNPACKED)) return [`${name}: from the folder of unpacked maps`]
    const start = beginning(path)
    if (start.startsWith(MAGIC)) return [`${name}: a packed map`]
    if (isPacked(start)) return [`${name}: an archive`]
    if (RAW.test(name)) return [`${name}: raw numbers, such as heights`]
    if (PAINTED.test(name) && !OUR_PICTURES.some((folder) => name.startsWith(folder))) return [`${name}: a picture as maps are painted, outside the folders of our own`]
    if (PLANS.has(name)) return []
    const words = wordsOf(path, start)
    const found = words && (outlineIn(words, { places: PLACES.has(name), drawn: DRAWN.has(name) }) || (!SKETCHES.has(name) && hasRings(words) && 'rings of pairs'))
    return found ? [`${name}: the outlines of a place (${found})`] : []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = strays(fileURLToPath(new URL('../../..', import.meta.url)))
  for (const each of found) console.error(each)
  console.log(found.length ? 'These belong in an archive: see LICENSE-MAPS.md.' : 'No map or survey data is in git, apart from the invented land.')
  if (found.length) process.exitCode = 1
}
