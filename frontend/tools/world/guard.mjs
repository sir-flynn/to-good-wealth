// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
import { execFileSync } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MAGIC } from '../../src/world/maps/pack.ts'

const INVENTED = 'frontend/world/test/'
const UNPACKED = 'frontend/.world'
/** Ground plans for the towns, drawn by us. tools/towns/make.test.mjs holds each to the sketch it is made from, so no other file is let by, not even in their folder. */
const PLANS = new Set(['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'].flatMap((kind) => [1, 2].map((n) => `frontend/src/scene/town/plans/${kind}-${n}.json`)))
const SURVEY = /\.(tiff?|las|laz|copc|osm|pbf|geojson|gpkg|shp|hgt|asc|mbtiles|pmtiles)$/i
const WRITTEN = /\.(js|mjs|ts|json)$/
/** Outlines as lists of numbers, or as OpenStreetMap and others hand them out. */
const OUTLINES = /"?\w+"?:\s*\[\s*\[\s*(-?\d+(\.\d+)?,\s*){7}|Overpass\sAPI|"type":\s*"FeatureCollection"/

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

export const tracked = (root) => execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean)

/** The files that must not be in git, each with why. */
export function strays(root, names = tracked(root)) {
  return names.flatMap((name) => {
    const path = join(root, name)
    if (name.startsWith(INVENTED) || !existsSync(path)) return []
    if (SURVEY.test(name)) return [`${name}: survey or map data`]
    if (name.startsWith(UNPACKED)) return [`${name}: from the folder of unpacked maps`]
    if (beginning(path) === MAGIC) return [`${name}: a packed map`]
    if (PLANS.has(name)) return []
    if (WRITTEN.test(name) && OUTLINES.test(readFileSync(path, 'utf8'))) return [`${name}: the outlines of a place`]
    return []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = strays(fileURLToPath(new URL('../../..', import.meta.url)))
  for (const each of found) console.error(each)
  console.log(found.length ? 'These belong in an archive: see LICENSE-MAPS.md.' : 'No map or survey data is in git, apart from the invented land.')
  if (found.length) process.exitCode = 1
}
