// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
//   --since <commit>   also looks at every file of every commit since then, as what was added and taken out again can still be fetched
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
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
/**
 * Earlier versions of two of our own tests, as git names their content. Their made-up samples of two or three points are written the way a map is, and
 * somebody has looked at each. Nothing else in the commits before now is let by.
 */
const LOOKED_AT = new Set([
  'a75d5eceab75fc1764011b23de13d4aab88bf92c',
  '9f6f967c31604a01cc90ee2894ed5eb96f594147',
  '3c989af1b90b86474077a8fe45d3aaeaafc81c7a',
  '829f90680e97c8608d2b2e94a436884b8ef4bf0f',
  '7dcdad168546f201a6c597e7e0df27b3587ba8bb',
  '07f27741c7daf571e2e0f5982e67af8189730765',
  '40529308de3237dafdb28fb04be2ec09a963bc6d',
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
function wordsOf(start, all) {
  if (start.startsWith('\xff\xfe')) return all().toString('utf16le')
  return start.includes('\0') ? null : all().toString('utf8')
}

const isPacked = (start) => PACKED.some((says) => start.startsWith(says)) || start.startsWith(TAR.says, TAR.at)

const isApproved = (name, bytes) => APPROVED.get(name.slice(STILLS.length)) === createHash('sha256').update(bytes).digest('hex')

/** Whether a file is a map or place of the invented land, and of nothing else. */
function isInvented(bytes) {
  try {
    return onlyInvented([open(bytes).told])
  } catch {
    return false
  }
}

export const tracked = (root) => execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean)

/** Why a file must not be in git, or null. `beginning` is its first bytes, and `all` gives every one: most files are told by less. */
function whyNot(name, beginning, all) {
  if (name.startsWith(INVENTED)) return isInvented(all()) ? null : 'not the invented land'
  if (name.startsWith(STILLS)) return isApproved(name, all()) ? null : 'not one of the approved stills'
  if (SURVEY.test(name)) return 'survey or map data'
  if (name.startsWith(UNPACKED)) return 'from the folder of unpacked maps'
  const start = beginning()
  if (start.startsWith(MAGIC)) return 'a packed map'
  if (isPacked(start)) return 'an archive'
  if (RAW.test(name)) return 'raw numbers, such as heights'
  if (PAINTED.test(name) && !OUR_PICTURES.some((folder) => name.startsWith(folder))) return 'a picture as maps are painted, outside the folders of our own'
  if (PLANS.has(name)) return null
  const words = wordsOf(start, all)
  const found = words && (outlineIn(words, { places: PLACES.has(name), drawn: DRAWN.has(name) }) || (!SKETCHES.has(name) && hasRings(words) && 'rings of pairs'))
  return found ? `the outlines of a place (${found})` : null
}
const byName = (name) => (ARCHIVE.test(name) ? 'an archive' : name.toLowerCase().includes(EXTRACT) ? 'data from OpenStreetMap' : null)

/** The files that must not be in git, each with why. */
export function strays(root, names = tracked(root)) {
  return names.flatMap((name) => {
    const path = join(root, name)
    const why = byName(name) ?? (existsSync(path) ? whyNot(name, () => beginning(path), () => readFileSync(path)) : null)
    return why ? [`${name}: ${why}`] : []
  })
}

const git = (root, args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1024 * 1024 * 1024 })
/** Bytes of files to hold at a time. */
const AT_ONCE = 64 * 1024 * 1024

/** Each version of each file that a commit since then brought in, with the first commit that did. What a merge took from either side came with that side. */
function broughtIn(root, since) {
  const told = git(root, ['log', '--reverse', '--topo-order', '--raw', '-c', '-z', '--no-abbrev', '--no-renames', '--format=%H', `${since}..HEAD`, '--']).toString().split('\0')
  const found = new Map()
  let commit
  for (let i = 0; i < told.length; i++) {
    const words = told[i].trim()
    if (!words.startsWith(':')) {
      if (words) commit = words
      continue
    }
    const name = told[++i]
    const parents = words.match(/^:+/)[0].length
    const fields = words.slice(parents).split(' ')
    const [mode, blob] = [fields[parents], fields[2 * parents + 1]]
    if (/^0+$/.test(blob) || mode === '160000' || LOOKED_AT.has(blob)) continue // it was taken out, belongs to another repository, or is known
    const key = `${blob} ${name}`
    if (!found.has(key)) found.set(key, { commit, name, blob })
  }
  return [...found.values()]
}

/** Gives the bytes of each of these, a few at a time, from one git for all of them. */
function* bytesOf(root, files) {
  const sizes = git(root, ['cat-file', '--batch-check=%(objectsize)'], files.map(({ blob }) => blob).join('\n')).toString().split('\n').map(Number)
  for (let from = 0; from < files.length;) {
    let [to, sum] = [from, 0]
    do sum += sizes[to++]; while (to < files.length && sum + sizes[to] < AT_ONCE)
    const some = files.slice(from, to)
    const all = git(root, ['cat-file', '--batch'], some.map(({ blob }) => blob).join('\n'))
    let at = 0
    for (const [i, file] of some.entries()) {
      const start = all.indexOf(10, at) + 1 // after a line that names it
      const end = start + sizes[from + i]
      yield { ...file, bytes: all.subarray(start, end) }
      at = end + 1
    }
    from = to
  }
}

/** Every file that must not have been in the commits since another, each with the commit that brought it in. What it is, is not said to everybody who reads the log. */
export function straysSince(root, since) {
  const files = broughtIn(root, since)
  const found = files.filter(({ name }) => byName(name))
  for (const { bytes, ...file } of bytesOf(root, files.filter(({ name }) => !byName(name)))) {
    if (whyNot(file.name, () => bytes.subarray(0, 8192).toString('latin1'), () => bytes)) found.push(file)
  }
  return found.map(({ commit, name }) => ({ commit, name }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values: { since } } = parseArgs({ options: { since: { type: 'string' } } })
  const root = fileURLToPath(new URL('../../..', import.meta.url))
  const found = strays(root)
  if (since) for (const { commit, name } of straysSince(root, since)) found.push(`${name}, as it was in ${commit.slice(0, 8)}`)
  for (const each of found) console.error(each)
  console.log(found.length ? 'These belong in an archive: see LICENSE-MAPS.md.' : 'No map or survey data is in git, apart from the invented land.')
  if (found.length) process.exitCode = 1
}
