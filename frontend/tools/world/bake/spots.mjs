// Draws by chance where the list has the private homes that stand alone, all of them at once, and sets every pin of theirs to it. What is drawn
// stands: run it again only if the whole lot is to be drawn again, and never for the look of a spot. See "Private homes" in README.md.
//   node tools/world/bake/spots.mjs --to <folder> --homes <private file>
// The folder is that of the baker, with the maps about the homes gathered as the list has them until now. Nothing it says tells of a position, nor
// of how many there were to choose from. Afterwards: plan, gather and make.
import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { fromEarth, toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { reader } from './fields.mjs'
import { isBare } from './homes.mjs'
import { mapsFor, readSites, writeSites } from './list.mjs'
import { AWAY, apart, isSpot, readHomes } from './quiet.mjs'
import { shelfIn, spotOf } from './shelf.mjs'
import { folderFor } from './where-to.mjs'

const ROOT = fileURLToPath(new URL('../../../..', import.meta.url))
const PINS = ['backend/internal/game/content/dreams.json', 'frontend/src/reel/moments.json'].map((name) => resolve(ROOT, name))

/** Ground that suits a building has no water within so many metres, and is no steeper than that it rises so much from one side of them to the other. */
const PLOT = { metres: 50, rise: 20 }
const key = ({ lat, lng }) => `${Number(lat).toFixed(2)} ${Number(lng).toFixed(2)}`

/** The ground of a map, `height` and `cover` as they were gathered, by latitude and longitude. */
export function groundOn(map, height, cover) {
  const size = Math.sqrt(height.length)
  const metres = reader(height, size, size)
  const dot = (lat, lng) => {
    const [x, up] = fromEarth({ turn: 0, ...map }, lat, lng)
    return [(x / map.half + 1) * 0.5 * size - 0.5, (1 - up / map.half) * 0.5 * size - 0.5]
  }
  const within = (value) => Math.min(size - 1, Math.max(0, Math.round(value)))
  return { metres: (lat, lng) => metres(...dot(lat, lng)), wet: (lat, lng) => { const [x, y] = dot(lat, lng); return cover[within(y) * size + within(x)] === KIND.water } }
}

/** Whether a building could stand at a spot, by its heights and its water alone. */
export function suits(spot, ground) {
  let [least, most] = [Infinity, -Infinity]
  for (let x = -PLOT.metres; x <= PLOT.metres; x += 10) for (let up = -PLOT.metres; up <= PLOT.metres; up += 10) {
    if (Math.hypot(x, up) > PLOT.metres) continue
    const [lat, lng] = toEarth({ ...spot, turn: 0 }, x, up)
    if (ground.wet(lat, lng)) return false
    const metres = ground.metres(lat, lng)
    least = Math.min(least, metres)
    most = Math.max(most, metres)
  }
  return most - least <= PLOT.rise
}

/** Every spot with two decimals that a home may have on the list: as far off as quiet.mjs says, never one that has been listed, and on ground that suits. */
export function permitted(home, { listed = new Set(), fits = () => true } = {}) {
  const found = []
  const [lat0, lng0] = [home.lat, home.lng].map((value) => Math.round(value * 100))
  const wide = Math.ceil(3 / Math.cos((home.lat * Math.PI) / 180))
  for (let i = -3; i <= 3; i++) for (let j = -wide; j <= wide; j++) {
    const spot = { lat: (lat0 + i) / 100, lng: (lng0 + j) / 100 }
    const far = apart(home, spot)
    if (far >= AWAY.least && far <= AWAY.most && !listed.has(key(spot)) && fits(spot)) found.push(spot)
  }
  return found
}

/** Every spot that a text has ever given for a home, or for the middle of a map named after it. */
export function spotsIn(text, id) {
  const number = String.raw`["']?\s*:\s*(-?\d+(?:\.\d+)?)`
  const each = new RegExp(String.raw`["']?id["']?\s*:\s*["']${id}(?:-\d)?["'](?:[^{}]|\{[^{}]*\})*?["']?lat${number}\s*,\s*["']?lng${number}`, 'g')
  return [...text.matchAll(each)].map(([, lat, lng]) => key({ lat, lng }))
}

/** For each home, all that any commit on any branch here has had for it. Fetch every branch first. */
export function listedBefore(root, ids) {
  const git = (args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1024 * 1024 * 1024 })
  if (git(['rev-parse', '--is-shallow-repository']).toString().trim() === 'true') throw new Error('This clone does not have every commit, so an old spot could be drawn again: git fetch --unshallow')
  const blobs = git(['rev-list', '--all', '--objects']).toString().split('\n').map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)])
    .filter(([blob, name]) => blob && /\.(json|[mc]?[jt]sx?|go|md|txt)$/.test(name) && !/(^|\/)(package-lock|world\.lock)\.json$/.test(name)).map(([blob]) => blob)
  const found = new Map(ids.map((id) => [id, new Set()]))
  for (let from = 0; from < blobs.length; from += 1000) {
    const some = blobs.slice(from, from + 1000)
    const all = git(['cat-file', '--batch'], some.join('\n'))
    for (let at = 0, i = 0; i < some.length; i++) {
      const start = all.indexOf(10, at) + 1
      const end = start + Number(all.toString('latin1', at, start).split(' ')[2])
      const text = all.toString('utf8', start, end)
      for (const id of ids) if (text.includes(id)) for (const spot of spotsIn(text, id)) found.get(id).add(spot)
      at = end + 1
    }
  }
  return found
}

/** A file of ours with a home's pin set to a spot, and everything else in it as it was. One that names the home and still says what it did would leave the old spot there, which must not pass without a word. */
export function withPin(text, id, { lat, lng }) {
  const moved = text.replace(new RegExp(String.raw`("id":\s*"${id}"(?:[^{}]|\{[^{}]*\})*?"lat":\s*)-?[\d.]+(\s*,\s*"lng":\s*)-?[\d.]+`, 'g'), (_, before, between) => `${before}${lat}${between}${lng}`)
  if (moved === text && text.includes(`"${id}"`)) throw new Error(`The pin of ${id} was not moved in one of our files: it is written in a way that is not known here`)
  return moved
}

async function draw({ to, homes }) {
  const list = readSites()
  const shelf = shelfIn(folderFor(to))
  const told = readHomes(homes)
  const moving = list.sites.filter(isBare)
  const listed = listedBefore(ROOT, moving.map(({ id }) => id))
  const drawn = new Map()
  for (const site of moving) {
    const home = told[site.id]?.home
    if (!isSpot(home)) throw new Error(`${site.id} is not in the private file, or has no position there that can be read`)
    const map = mapsFor(site, list.maps)[4]
    const work = shelf.of(map.id, spotOf(map), { still: true })
    const ground = groundOn(map, await work.numbers('height', Float32Array), await work.numbers('cover', Uint8Array))
    const all = permitted(home, { listed: listed.get(site.id), fits: (spot) => suits(spot, ground) })
    if (!all.length) throw new Error(`${site.id} has no spot left that is permitted`)
    drawn.set(site.id, all[randomInt(all.length)])
  }
  // their own maps go too, as a middle left where it was would tell of the spot before
  const own = (map) => moving.some(({ id }) => map.id.startsWith(`${id}-`))
  writeSites({ ...list, sites: list.sites.map((site) => ({ ...site, ...drawn.get(site.id) })), maps: list.maps.filter((map) => !own(map)) })
  for (const path of PINS) writeFileSync(path, [...drawn].reduce((text, [id, spot]) => withPin(text, id, spot), readFileSync(path, 'utf8')))
  console.log('The private homes have new spots. Now plan, gather and make.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: { to: { type: 'string' }, homes: { type: 'string' } } })
  if (!values.to || !values.homes) throw new Error('Say where with --to, and name the private file with --homes')
  await draw(values)
}
