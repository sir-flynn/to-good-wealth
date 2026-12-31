// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MAGIC, open } from '../../src/world/maps/pack.ts'
import { EXTRACT, onlyInvented } from './notices.mjs'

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
const SURVEY = /\.(tiff?|jp2|las|laz|zlas|copc|e57|osm|pbf|geojson|gpkg|shp|hgt|asc|mbtiles|pmtiles)$/i
const ARCHIVE = /\.((tar|tgz)(\.[a-z0-9]+)?|zip|7z|rar|gz|bz2|xz|zst|bak)$/i
/** How an archive begins, whatever it is called: zip, gzip and 7z. A tar says so further in. */
const PACKED = ['PK\x03\x04', '\x1f\x8b', '7z\xbc\xaf']
const TAR = { at: 257, says: 'ustar' }
const WRITTEN = /\.([cm]?[jt]sx?|json|txt|csv)$/i
/** Outlines as lists of numbers, or as OpenStreetMap and others hand them out. */
const OUTLINES = /"?\w+"?:\s*\[\s*\[\s*(-?\d+(\.\d+)?,\s*){7}|Overpass\sAPI|"type":\s*"FeatureCollection"|"elements":\s*\[\s*\{\s*"type":\s*"(node|way|relation)"/

function beginning(path) {
  const start = Buffer.alloc(TAR.at + TAR.says.length)
  const file = openSync(path)
  try {
    readSync(file, start)
    return start.toString('latin1')
  } finally {
    closeSync(file)
  }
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
