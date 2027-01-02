// Fails when map or survey data has got into git: npm run world:guard. Everything of that sort travels in an archive, with its licence beside it.
//   --since <commit>   also looks at every file of every commit since then, as what was added and taken out again can still be fetched, and at
//                      what those commits and their tags say of themselves
//   --to <commit>      the last of them, where that is not the one that is checked out
//   --onto-main        fails for a private home that one of those commits has more closely than the list may, or elsewhere than it does now, and does
//                      not only remark on it. Bring such work to main as one new commit, as a merge would take the old ones along
//   --remote <name>    before a push there: fails for a commit that none of its branches has yet, if that puts a private home more closely than
//                      a kilometre, and for a name on the owner's own list (see unsaid.mjs)
//   --ref <name>       with --since, what is being pushed, as refs/tags/v1: its name is always read, and the words of a tag, even where the commit is
//                      on main already
//   --in <folder>      another repository than this one
// Of a position or a name it says the file and the line, and never the position or the name.
// On GitHub, where anybody reads what it says, it tells neither which commit has such a thing nor what is the matter with it.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { MAGIC, open } from '../../src/world/maps/pack.ts'
import { besides } from './nearby.mjs'
import { EXTRACT, onlyInvented } from './notices.mjs'
import { copiedIn, outlineIn } from './outlines.mjs'
import { otherIn, picturesIn, saidIn } from './pictures.mjs'
import { readUnsaid, unsaidIn } from './unsaid.mjs'

const INVENTED = 'frontend/world/test/'
const UNPACKED = 'frontend/.world'
/** Ground plans for the towns, drawn by us. tools/towns/make.test.mjs holds each to the sketch it is made from, so no other file is let by, not even in their folder. */
const PLANS = new Set(['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'].flatMap((kind) => [1, 2].map((n) => `frontend/src/scene/town/plans/${kind}-${n}.json`)))
const STILLS = 'frontend/src/scene/world/stills/'
/** The table in the sky, which is drawn by its own scene. It is held to the same: no picture in it but those approved. */
const DINNER = 'frontend/src/scene/skyDinner/stills/'
/**
 * Pictures of places that players see without any map. A real map would look no different to this guard, so each is let by for its SHA-256
 * alone, once somebody has seen it drawn from the invented land. An icon, a PDF, a film or a sound that the guard does not read is let by in the
 * same way, with a remark on what it is and who needs it. There is none yet, as our sounds carry nothing besides the sound.
 */
export const APPROVED = new Map([
  [`${STILLS}the-gleneagles-hotel.webp`, 'e5b26a437daf2c678f92791002367fbb55ef46baf27a80ce06c4fbdcc3cb3aa6'],
  [`${DINNER}city.webp`, 'dc35462e3ffb6bc3faaaea16cd22f43f2d8f4aea2ceedcf08bd3ac6c12504cf8'],
  [`${DINNER}table.webp`, '5803c0ac12a2c3df95f9d429c39bd3d1f068640fbb840148a7b9353d8efa68ed'],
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
/** A photograph or a screenshot of a real map looks like any other picture, so there are only a few folders for them, and one picture beside the page. */
const PHOTOGRAPH = /\.(jpe?g|png)$/i
const OUR_PHOTOGRAPHS = ['docs/images/', 'design/', 'frontend/public/icons/', 'frontend/public/dreams/', 'frontend/src/scene/textures/']
const BESIDE_THE_PAGE = 'frontend/public/social.jpg'
/** The places built by hand, each in a folder of its own, by many people. */
const BUILT = 'frontend/src/world/places/built/'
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

const isApproved = (name, bytes) => APPROVED.get(name) === createHash('sha256').update(bytes).digest('hex')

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
function whyNot(name, beginning, all, beside) {
  if (name.startsWith(INVENTED)) return isInvented(all()) ? null : 'not the invented land'
  if (name.startsWith(STILLS) || name.startsWith(DINNER)) return isApproved(name, all()) ? null : 'not one of the approved stills'
  if (SURVEY.test(name)) return 'survey or map data'
  if (name.startsWith(UNPACKED)) return 'from the folder of unpacked maps'
  const start = beginning()
  if (start.startsWith(MAGIC)) return 'a packed map'
  if (isPacked(start)) return 'an archive'
  if (RAW.test(name)) return 'raw numbers, such as heights'
  if (PAINTED.test(name) && !OUR_PICTURES.some((folder) => name.startsWith(folder))) return 'a picture as maps are painted, outside the folders of our own'
  if (PHOTOGRAPH.test(name) && name !== BESIDE_THE_PAGE && !OUR_PHOTOGRAPHS.some((folder) => name.startsWith(folder))) return 'a picture outside the folders of our own'
  const said = saidIn(start, all)
  if (said) return `a picture that carries ${said}, which may say where it was taken`
  const other = otherIn(start, all)
  if (other && !isApproved(name, all())) return other
  const words = wordsOf(start, all)
  for (const { line, bytes } of words ? picturesIn(words) : []) {
    const why = whyNot('', () => bytes.subarray(0, 8192).toString('latin1'), () => bytes, beside)
    if (why) return { line, why: `a picture written into it: ${why.why ?? why}` }
  }
  const line = words && !PLACES.has(name) ? beside(words)[0] : 0 // in our own lists each spot has its name, and they are looked at below
  if (line) return { line, why: BESIDE }
  if (PLANS.has(name)) return null
  if (words && /"home"\s*:\s*\{\s*"(lat|lng)"\s*:\s*-?\d/.test(words)) return 'where a private home is'
  const found = words && (outlineIn(words, { places: PLACES.has(name), drawn: DRAWN.has(name) }) || (!SKETCHES.has(name) && hasRings(words) && 'rings of pairs') || (name.startsWith(BUILT) && copiedIn(words)))
  return found ? `the outlines of a place (${found})` : null
}
const BESIDE = 'a private home, or a spot beside one that the list does not have'
/** The private files of names and positions, whatever they are called. */
const PRIVATE = /(^|\/)(private-places\.txt|homes-private\.md|quiet-round-homes\.json)$/i
const byName = (name) => (PRIVATE.test(name) ? 'a private file' : ARCHIVE.test(name) ? 'an archive' : name.toLowerCase().includes(EXTRACT) ? 'data from OpenStreetMap' : null)

/** The files that must not be in git, each with why. */
export function strays(root, names = tracked(root)) {
  const homes = homesIn(root)
  const beside = besides(homes)
  const ids = homes.map(({ id }) => id)
  return names.flatMap((name) => {
    const path = join(root, name)
    const why = byName(name) ?? (existsSync(path) ? whyNot(name, () => beginning(path), () => readFileSync(path), beside) : null)
      ?? (PINS.has(name) && existsSync(path) && tellsClosely(readFileSync(path, 'utf8'), ids) ? 'a private home, placed more closely than a kilometre' : null)
    if (why?.line) return [`${name}:${why.line}: ${why.why}`]
    return why ? [`${name}: ${why}`] : []
  })
}

/** What we have of where the private homes are, and of the maps about them. */
const SITES = 'frontend/world/sites.json'
const PINS = new Set([SITES, 'backend/internal/game/content/dreams.json', 'frontend/src/reel/moments.json'])
/** The private homes whose real neighbourhood is on the list. The one on an estate has an invented spot, which may be told. */
const homesOf = (list) => (list.sites ?? []).filter(({ home, estate }) => home && !estate)
function readList(text) {
  const list = parsed(text)
  if (!list) throw new Error(`${SITES} cannot be read, so nobody knows where the private homes are`) // what JSON.parse says would repeat some of it
  return list
}
const homesIn = (root) => (existsSync(join(root, SITES)) ? homesOf(readList(readFileSync(join(root, SITES), 'utf8'))) : [])
/** Whether anything in one of those files puts a private home, or the middle of its maps, closer than two decimals do. */
export function tellsClosely(text, homes) {
  let told
  try {
    told = JSON.parse(text)
  } catch {
    return false
  }
  const close = (value) => (String(value).split('.')[1]?.length ?? 0) > 2
  const look = (each) => Boolean(each) && typeof each === 'object' && ((homes.some((id) => each.id === id || (typeof each.id === 'string' && each.id.startsWith(`${id}-`))) && (close(each.lat) || close(each.lng))) || Object.values(each).some(look))
  return look(told)
}

const git = (root, args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1024 * 1024 * 1024 })
/** Bytes of files to hold at a time. */
const AT_ONCE = 64 * 1024 * 1024

/** The commits up to one that no branch of a remote has yet, as far as this clone knows. */
const unpushed = (remote, to) => [to, '--not', `--remotes=${remote}`]
/** Each version of each file that these commits brought in, with the first commit that did. What a merge took from either side came with that side. */
function broughtIn(root, commits) {
  const told = git(root, ['log', '--reverse', '--topo-order', '--raw', '-c', '-z', '--no-abbrev', '--no-renames', '--format=%H', ...commits, '--']).toString().split('\0')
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
export function straysSince(root, since, to = 'HEAD') {
  const files = broughtIn(root, [`${since}..${to}`])
  const beside = besides(homesOf(listAt(root, to)))
  const found = files.filter(({ name }) => byName(name))
  for (const { bytes, ...file } of bytesOf(root, files.filter(({ name }) => !byName(name)))) {
    const why = whyNot(file.name, () => bytes.subarray(0, 8192).toString('latin1'), () => bytes, beside)
    if (why) found.push({ ...file, line: why.line })
  }
  return found.map(({ commit, name, line }) => ({ commit, name, ...(line && { line }) }))
}

const isTag = (root, id) => git(root, ['cat-file', '-t', id]).toString().trim() === 'tag'
/** All that a tag says, and the tag it may stand on. One without words says nothing. */
function saidByTag(root, id) {
  let said = ''
  for (let at = id; isTag(root, at);) {
    const words = git(root, ['cat-file', 'tag', at]).toString()
    said += `${words}\n`
    at = words.match(/^object (\w+)/)[1]
  }
  return said
}
/** What a branch or a tag is called, without the folder that git keeps it in. */
const calledIn = (ref) => ref.replace(/^refs\/(heads|tags)\//, '')

/**
 * The tags of these commits, each with its name and its words. `to` may be one that has no name here yet. `ref` is what is being pushed, and is there
 * whatever it stands at. Before a push `to` is what it will stand at, as it may be called something else here.
 */
function tagsOf(root, since, to, ref = '') {
  const inRange = new Set(git(root, ['rev-list', `${since}..${to}`, '--']).toString().split('\n').filter(Boolean))
  const named = git(root, ['for-each-ref', '--format=%(objectname) %(objecttype) %(*objectname) %(objectname:short) %(refname:strip=2)', 'refs/tags']).toString().split('\n').filter(Boolean).map((line) => line.split(' '))
  const tags = named.filter(([id, type, commit]) => inRange.has(type === 'tag' ? commit : id)).map(([id, , , , name]) => ({ id, name }))
  const pushed = ref.startsWith('refs/tags/')
  const id = git(root, ['rev-parse', '--verify', pushed && to === 'HEAD' ? ref : to]).toString().trim()
  const name = pushed ? calledIn(ref) : ''
  if ((pushed || isTag(root, id)) && !tags.some((each) => each.id === id && (!name || each.name === name))) tags.push({ id, name })
  return tags.map((each) => ({ what: `the tag ${each.id.slice(0, 8)}`, words: `${each.name}\n${saidByTag(root, each.id)}` }))
}

/** What the commits since another say of themselves that no file may say either, and their tags, each with the line. So may not what is being pushed, `ref`. */
export function toldSince(root, since, to = 'HEAD', ref = '') {
  const beside = besides(homesOf(listAt(root, to)))
  const commits = git(root, ['log', '-z', '--format=%H%n%B', `${since}..${to}`, '--']).toString().split('\0').filter(Boolean)
  const all = [...commits.map((each) => ({ what: each.slice(0, 8), words: each.slice(41) })), ...tagsOf(root, since, to, ref), ...(ref.startsWith('refs/tags/') ? [] : [{ what: 'the name of the branch', words: calledIn(ref) }])]
  return all.flatMap(({ what, words }) => {
    const lines = beside(words)
    return lines.length ? lines.map((line) => ({ what, line })) : outlineIn(words, {}) || hasRings(words) ? [{ what, line: 1 }] : []
  })
}

/** Our lists, and any copy of one under another name. */
const LISTS = (name) => PINS.has(name) || (/\.json$/i.test(name) && !/(^|\/)(package-lock|world\.lock)\.json$/.test(name))
const parsed = (text) => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/**
 * Whether anything in a list has one of these homes, or a map named after it, elsewhere than `now` does, which is the list as it is today. The middle
 * of such a map is the spot of its home.
 */
export function tellsElsewhere(told, homes, now) {
  const at = new Map([...(now.sites ?? []), ...(now.maps ?? [])].map(({ id, lat, lng }) => [id, `${lat} ${lng}`]))
  const ofHome = (id) => typeof id === 'string' && homes.some((home) => id === home || (id.startsWith(`${home}-`) && /^\d$/.test(id.slice(home.length + 1))))
  const look = (each) => Boolean(each) && typeof each === 'object' && ((ofHome(each.id) && Number.isFinite(each.lat) && at.get(each.id) !== `${each.lat} ${each.lng}`) || Object.values(each).some(look))
  return look(told)
}

/** The list as a commit has it, or as it is checked out where that has none, as on a branch from before there was one. */
function listAt(root, commit) {
  const there = git(root, ['ls-tree', '--name-only', commit, '--', SITES]).toString().trim()
  const text = there ? git(root, ['show', `${commit}:${SITES}`]).toString() : existsSync(join(root, SITES)) ? readFileSync(join(root, SITES), 'utf8') : '{}'
  return readList(text)
}

/** Every version of our lists since a commit that puts a private home more closely than the list may, or elsewhere than it does at the last of them. */
export const oldSpotsSince = (root, since, to = 'HEAD') => oldSpots(root, [`${since}..${to}`], to).map(({ commit, name, why }) => ({ commit, name, why }))
/** The same in what a push would bring to a remote, and only those that put a home more closely, or that nobody can read. */
export const closeSpots = (root, remote, to = 'HEAD') => oldSpots(root, unpushed(remote, to), to).filter(({ close }) => close).map(({ commit, name, why }) => ({ commit, name, why }))

function oldSpots(root, commits, to) {
  const brought = broughtIn(root, commits).filter(({ name }) => LISTS(name))
  if (!brought.length) return []
  const now = listAt(root, to)
  const files = [...bytesOf(root, brought)].map(({ bytes, ...file }) => {
    const text = bytes.toString('utf8')
    return { ...file, text, told: parsed(text) }
  })
  // one that has gone from the list, or is no longer marked, is a private home all the same. What was ever one on an estate has an invented spot
  const sites = [now, ...files.filter(({ name }) => name === SITES).map(({ told }) => told)].flatMap((list) => list?.sites ?? [])
  const invented = new Set(sites.filter(({ estate }) => estate).map(({ id }) => id))
  const homes = [...new Set(sites.filter(({ home, id }) => home && !invented.has(id)).map(({ id }) => id))]
  return files.flatMap(({ commit, name, text, told }) => {
    const why = told === undefined ? (PINS.has(name) ? 'cannot be read, so nobody knows' : null) : tellsClosely(text, homes) ? 'more closely than a kilometre' : tellsElsewhere(told, homes, now) ? ELSEWHERE : null
    return why ? [{ commit, name, why, close: why !== ELSEWHERE }] : []
  })
}
const ELSEWHERE = 'elsewhere than the list has it now'

/** Where a push to a remote would say one of these names: in a file, in the name of one, in what a commit says of itself, in a tag, or in what the tag or the branch, `ref`, is called there. */
export function unsaidSince(root, remote, names, to = 'HEAD', ref = '') {
  const look = unsaidIn(names)
  const found = []
  const files = broughtIn(root, unpushed(remote, to))
  for (const { bytes, commit, name } of bytesOf(root, files)) {
    // a name that is itself the find is not said again
    if (look(name).length) found.push(`the name of a file in ${commit.slice(0, 8)}`)
    else for (const line of look(wordsOf(bytes.subarray(0, 8192).toString('latin1'), () => bytes) ?? '')) found.push(`${name}:${line} in ${commit.slice(0, 8)}`)
  }
  const said = git(root, ['log', '-z', '--format=%H%n%B', ...unpushed(remote, to), '--']).toString().split('\0').filter(Boolean)
  for (const each of said) for (const line of look(each.slice(41))) found.push(`line ${line} of what ${each.slice(0, 8)} says of itself`)
  for (const line of look(saidByTag(root, to))) found.push(`line ${line} of the tag`)
  if (look(calledIn(ref)).length) found.push('the name of the tag or the branch')
  return found
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values: { since, to, 'onto-main': ontoMain, remote, ref, in: folder } } = parseArgs({ options: { since: { type: 'string' }, to: { type: 'string' }, 'onto-main': { type: 'boolean' }, remote: { type: 'string' }, ref: { type: 'string' }, in: { type: 'string' } } })
  const root = folder ? resolve(folder) : fileURLToPath(new URL('../../..', import.meta.url))
  const inPublic = Boolean(process.env.GITHUB_ACTIONS) // everybody can read what is said there
  const found = strays(root).map((each) => (inPublic ? each.replace(/: (a private|where a private).*/, ': may not be here') : each))
  const at = (name, line) => (line ? `${name}:${line}` : name)
  if (since) for (const { commit, name, line } of straysSince(root, since, to)) found.push(inPublic ? `${at(name, line)}, as it was in an earlier commit` : `${at(name, line)}, as it was in ${commit.slice(0, 8)}`)
  if (since) for (const { what, line } of toldSince(root, since, to, ref)) found.push(inPublic ? 'what an earlier commit, a tag or the name of a branch says of itself: may not be here' : `line ${line} of what ${what} says of itself`)
  if (found.length) console.error(`${found.join('\n')}\nMaps belong in an archive, see LICENSE-MAPS.md${inPublic ? '' : ', and nothing closer than a kilometre may be said of a private home'}.`)
  const told = (all) => all.map(({ commit, name, why }) => `  ${name} in ${commit.slice(0, 8)}: ${why}`).join('\n')
  const close = remote ? closeSpots(root, remote, to) : []
  if (close.length) console.error(`Nothing was pushed, as what is pushed once stays public. These commits put a private home more closely than a kilometre:\n${told(close)}`)
  const names = remote ? readUnsaid(root) : null
  const said = names ? unsaidSince(root, remote, names, to, ref) : []
  if (said.length) console.error(`Nothing was pushed, as a name that is never said is in it:\n${said.map((each) => `  ${each}`).join('\n')}`)
  const old = since ? oldSpotsSince(root, since, to) : []
  if (old.length) {
    const how = 'This must come to main as one new commit, never by a merge.'
    if (inPublic) console.log(`::${ontoMain ? 'error' : 'warning'}::${how}`)
    else console[ontoMain ? 'error' : 'log'](`${how} ${old.length} versions of our lists since then have a private home where it may not be said to be:\n${told(old)}`)
  }
  if (found.length || close.length || said.length || (old.length && ontoMain)) process.exitCode = 1
  else console.log('No map or survey data is in git, apart from the invented land.')
}
