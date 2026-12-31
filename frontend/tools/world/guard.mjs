// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
import { execFileSync } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MAGIC, open } from '../../src/world/maps/pack.ts'
import { EXTRACT, onlyInvented } from './notices.mjs'

const INVENTED = 'frontend/world/test/'
const UNPACKED = 'frontend/.world'
/** Ground plans for the towns, drawn by us. tools/towns/make.test.mjs holds each to the sketch it is made from, so no other file is let by, not even in their folder. */
const PLANS = new Set(['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'].flatMap((kind) => [1, 2].map((n) => `frontend/src/scene/town/plans/${kind}-${n}.json`)))
const SURVEY = /\.(tiff?|jp2|las|laz|zlas|copc|e57|osm|pbf|geojson|gpkg|shp|hgt|asc|mbtiles|pmtiles)$/i
const ARCHIVE = /\.((tar|tgz)(\.[a-z0-9]+)?|zip|7z|rar|gz|bz2|xz|zst|bak)$/i
/** How an archive begins, whatever it is called: zip, gzip and 7z. A tar says so further in. */
const PACKED = ['PK\x03\x04', '\x1f\x8b', '7z\xbc\xaf']
const TAR = { at: 257, says: 'ustar' }
const WRITTEN = /\.([cm]?[jt]sx?|json|txt|csv)$/i
/** Outlines as lists of numbers, or as OpenStreetMap and others hand them out. */
const OUTLINES = /"?\w+"?:\s*\[\s*\[\s*(-?\d+(\.\d+)?,\s*){7}|Overpass\sAPI|"type":\s*"FeatureCollection"|"elements":\s*\[\s*\{\s*"type":\s*"(node|way|relation)"/

const NUMBER = String.raw`-?\d+(?:\.\d+)?`
/** Four decimals or more, which is how places are given in degrees and hardly ever how a shape is drawn by hand. */
const FINE = String.raw`-?\d+\.\d{4,}`
const list = (number, least) => String.raw`(?:${number}\s*,\s*){${least - 1},}${number}`
/** Points in brackets or braces, each of two numbers or three, with a name before each number or without. */
const points = (number, least) => {
  const each = String.raw`(?:["']?\w+["']?\s*:\s*)?${number}\s*`
  return String.raw`(?:[[{]\s*${each},\s*${each}(?:,\s*${each})?,?\s*[\]}]\s*,?\s*){${least},}`
}
const row = String.raw`[ \t]*${NUMBER}(?:[ \t]*[,;\t ][ \t]*${NUMBER})+[ \t]*\r?\n`
const GEOMETRY = /["']?coordinates["']?\s*:\s*\[\s*(\[|-?\d)/
const FINE_POINTS = new RegExp(`${list(FINE, 8)}|${points(FINE, 4)}`)
const ROWS = new RegExp(`^(?:${row}){8}`, 'm')
/** Runs of plain numbers and of points that are long enough to be a shape. Which of them could be a place, the numbers themselves say. */
const LISTS = new RegExp(list(NUMBER, 16), 'g')
const POINTS = new RegExp(points(NUMBER, 8), 'g')
/** More points than any shape in our own models has in one list. */
const MANY = 24

const numbersOf = (text) => text.match(new RegExp(`(?<![\\w.])${NUMBER}`, 'g')).map(Number)
/** Whether there is an outline of a place in a text: in one list, as points, as rows, or as GeoJSON has it. Models in metres of their own stay small, and a place does not. */
export function hasOutlines(text) {
  if (OUTLINES.test(text) || GEOMETRY.test(text) || FINE_POINTS.test(text) || ROWS.test(text)) return true
  if ((text.match(LISTS) ?? []).some((run) => new Set(numbersOf(run)).size >= 8)) return true // fewer than eight are the numbers of corners or of colours
  return (text.match(POINTS) ?? []).some((run) => run.match(/[[{]/g).length >= MANY || numbersOf(run).some((number) => Math.abs(number) >= 100))
}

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
    if (SURVEY.test(name)) return [`${name}: survey or map data`]
    if (name.startsWith(UNPACKED)) return [`${name}: from the folder of unpacked maps`]
    const start = beginning(path)
    if (start.startsWith(MAGIC)) return [`${name}: a packed map`]
    if (isPacked(start)) return [`${name}: an archive`]
    if (PLANS.has(name)) return []
    if (WRITTEN.test(name) && hasOutlines(readFileSync(path, 'utf8'))) return [`${name}: the outlines of a place`]
    return []
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = strays(fileURLToPath(new URL('../../..', import.meta.url)))
  for (const each of found) console.error(each)
  console.log(found.length ? 'These belong in an archive: see LICENSE-MAPS.md.' : 'No map or survey data is in git, apart from the invented land.')
  if (found.length) process.exitCode = 1
}
