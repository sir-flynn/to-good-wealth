// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
import { execFileSync } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MAGIC, open } from '../../src/world/maps/pack.ts'

const INVENTED = 'frontend/world/test/'
const UNPACKED = 'frontend/.world'
const SURVEY = /\.(tiff?|las|laz|copc|osm|pbf|geojson|gpkg|shp|hgt|asc|mbtiles|pmtiles)$/i
/** Whatever is packed cannot be looked into here, and the maps travel in archives of this kind. */
const ARCHIVE = /\.(tar|tgz|gz|bz2|xz|zst|zip|7z|rar)$/i
/** Heights without a description, or a map that no longer begins as one. Nothing else of ours ends like this. */
const RAW = /\.bin$/i
/** The maps are painted in this format. These are the folders of our own pictures in it. */
const PAINTED = /\.webp$/i
const OUR_PICTURES = ['frontend/public/dreams/', 'frontend/src/scene/textures/', 'docs/images/']
const WRITTEN = /\.(js|mjs|ts|tsx|json)$/
/** Outlines as lists of numbers, or as OpenStreetMap and others hand them out. */
const OUTLINES = /"?\w+"?:\s*\[\s*\[\s*(-?\d+(\.\d+)?,\s*){7}|Overpass\sAPI|"type":\s*"FeatureCollection"/
const PAIR = String.raw`\[\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\]`
const RINGS = new RegExp(String.raw`[:=]\s*\[\s*\[\s*(?:${PAIR}\s*,?\s*){4,}`, 'g')
/** Rings of pairs. The curves our models are turned from look the same, but stay within a few units, as metres and degrees do not. */
const hasRings = (text) => [...text.matchAll(RINGS)].some(([ring]) => ring.match(/\d+(\.\d+)?/g).some((number) => number >= 10))
const isOutlines = (text) => OUTLINES.test(text) || hasRings(text)

function beginning(path) {
  const start = Buffer.alloc(MAGIC.length)
  const file = openSync(path)
  try {
    readSync(file, start)
    return start.toString('latin1')
  } finally {
    closeSync(file)
  }
}

/** What is wrong with a file among the invented land, where every one has to say for itself that it is made up. */
function notInvented(path) {
  try {
    const { sources } = open(readFileSync(path)).told
    return sources.length === 1 && sources[0] === 'invented' ? null : `made from ${sources.join(', ')}`
  } catch (error) {
    return error.message
  }
}

export const tracked = (root) => execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean)

/** The files that must not be in git, each with why. */
export function strays(root, names = tracked(root)) {
  return names.flatMap((name) => {
    const path = join(root, name)
    if (!existsSync(path)) return []
    if (name.startsWith(INVENTED)) {
      const problem = notInvented(path)
      return problem ? [`${name}: not the invented land (${problem})`] : []
    }
    if (SURVEY.test(name)) return [`${name}: survey or map data`]
    if (ARCHIVE.test(name)) return [`${name}: an archive, which may hold maps`]
    if (name.startsWith(UNPACKED)) return [`${name}: from the folder of unpacked maps`]
    if (beginning(path) === MAGIC) return [`${name}: a packed map`]
    if (RAW.test(name)) return [`${name}: raw numbers, such as heights`]
    if (PAINTED.test(name) && !OUR_PICTURES.some((folder) => name.startsWith(folder))) return [`${name}: a picture as maps are painted, outside the folders of our own`]
    if (WRITTEN.test(name) && isOutlines(readFileSync(path, 'utf8'))) return [`${name}: the outlines of a place`]
    return []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = strays(fileURLToPath(new URL('../../..', import.meta.url)))
  for (const each of found) console.error(each)
  console.log(found.length ? 'These belong in an archive: see LICENSE-MAPS.md.' : 'No map or survey data is in git, apart from the invented land.')
  if (found.length) process.exitCode = 1
}
