// Fails when the code that comes with the first page, the board, the world, the towns or the table has grown past its limit: npm run budget [folder of a build]
// The build needs its list of files, which npm run build -- --manifest writes. A release is built without it.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

const KB = 1024
const BOARD_WAS = 446.7 * KB // 31 December 2026
const TABLE_WAS = 117.2 * KB // 1 January 2027, before "Things on the table". All that is drawn over the board in a game
const PAGE_WAS = 125.2 * KB // and the first page on the same day
const PAGE = 'index.html'
const BOARD = 'src/scene/GameCanvas.tsx'

/**
 * What each part may weigh, gzipped. The board may grow by 15 KB from what it was before the world was begun. When other work
 * makes it larger with good reason, move BOARD_WAS in a commit that says so, and leave the 15 KB to the world.
 * The table may have 30 KB more than it had: 12 of them for emblems, and 5 for how near everybody is, the ways to look, news that
 * goes once it is read, the unread post and the ticket to a real place, which came after the first real game.
 */
export const PARTS = [
  { name: 'The board', from: BOARD, most: BOARD_WAS + 15 * KB },
  { name: 'The world', from: ['src/world/index.ts', 'src/scene/world/World.tsx'], most: 130 * KB }, // 9 of them are the list of all maps, which only a build with the real ones has
  { name: 'The towns', from: ['src/scene/town/Towns.tsx', 'src/scene/town/TownLife.tsx'], most: 90 * KB },
  { name: 'The finish of Medium and above', from: ['src/scene/effects/composeFinish.ts', 'src/scene/effects/smoother.ts'], most: 52 * KB },
  { name: 'The table', from: 'src/ui/Hud.tsx', most: TABLE_WAS + 30 * KB },
  { name: 'The cards', from: ['src/ui/table/stages/cards.tsx', 'src/ui/turn/Welcome.tsx'], most: 28.6 * KB }, // all that is dealt, with its pictures: by itself since 1 January 2027, fetched as soon as a game opens, and no more than a tenth over what it weighed, and 0.1 for the door to a dinner in the sky
  { name: 'The sheets that are seldom opened', from: 'src/ui/table/sheets/rare.ts', most: 3.5 * KB },
  { name: 'The list of a last turn', from: 'src/ui/race/LastBuys.tsx', most: 2.5 * KB }, // on the last lap alone
  { name: 'What moves on the table', from: 'src/ui/table/moving/Movement.tsx', most: 4.6 * KB }, // 1 January 2027: everything is there without it, so it comes when it comes
  { name: 'The end of a game', from: ['src/ui/closing/LastQuestion.tsx', 'src/ui/over/WinScreen.tsx', 'src/ui/over/Ended.tsx'], most: 20 * KB }, // by itself since 1 January 2027, and fetched while the game is played
  { name: 'A table in the sky', from: 'src/scene/skyDinner/Dinner.tsx', most: 31 * KB }, // for the few games that have one, and fetched only for somebody who is asked. The contract hoped for 26, without the looks of nine guests
  { name: 'The words of the dinner', from: 'src/ui/dinner/AtDinner.tsx', most: 6.5 * KB }, // 1 of them is when a board may be left, which the journeys use too,
  { name: 'The first page', from: PAGE, most: PAGE_WAS + 8 * KB },
]

const HERE = fileURLToPath(new URL('..', import.meta.url))
const readManifest = (build) => JSON.parse(readFileSync(join(build, '.vite/manifest.json'), 'utf8'))
const sizeOf = (build, files) => files.reduce((sum, file) => sum + gzipSync(readFileSync(join(build, file)), { level: 9 }).length, 0)

/** Everything that comes with a part before any of it can run: what it imports, its styles and its workers. What a worker fetches later is not in it: see MAKERS. */
function filesOf(manifest, ...from) {
  const files = new Set()
  const seen = new Set()
  const workers = new Map(Object.entries(manifest).filter(([, { isWorker }]) => isWorker).map(([key, { file }]) => [file, key]))
  const walk = (key) => {
    if (seen.has(key)) return
    seen.add(key)
    const { file, css = [], assets = [], imports = [] } = manifest[key]
    for (const name of [file, ...css, ...assets]) if (/\.(js|css)$/.test(name)) files.add(name)
    for (const name of assets) if (workers.has(name)) walk(workers.get(name)) // what a worker imports comes with it
    imports.forEach(walk)
  }
  from.forEach(walk)
  return files
}

/** What each part of a build adds to what is already there when it is fetched, and what is wrong with it, if anything. */
export function weigh(build, parts = PARTS, source = HERE) {
  const manifest = readManifest(build)
  const already = filesOf(manifest, PAGE)
  const held = (name, bytes, most) => [{ name, bytes, most, problem: bytes > most ? `${inKB(bytes - most)} over the limit` : null }]
  return parts.flatMap(({ name, from, most }) => {
    if (from === PAGE) return held(name, sizeOf(build, [...filesOf(manifest, PAGE)]), most) // all of it, as nothing was there before
    const made = [from].flat().filter((file) => existsSync(join(source, file)))
    if (!made.length) return []
    const within = made.find((file) => !manifest[file]?.isDynamicEntry)
    if (within) return [{ name, bytes: 0, most, problem: `${within} is not a download of its own, so it comes with something else` }]
    const own = [...filesOf(manifest, ...made)].filter((file) => !already.has(file))
    for (const file of own) already.add(file) // the board is there before the world and the towns are asked for
    return held(name, sizeOf(build, own), most)
  })
}

/** Where a file is listed. What only a worker fetches is under the name of the file that it is written to. */
const keysOf = (manifest) => new Map(Object.entries(manifest).map(([key, { src }]) => [src ?? key, key]))

const BUILT = 'src/world/places/built'
const WORKER = 'src/world/places/load/placeWorker.ts'
/**
 * What a place built by hand may add, gzipped: what the page needs of it beyond the world, and what its worker does beyond the worker itself.
 * Nobody fetches either but for that place.
 */
export const PLACES = [
  { name: 'what the page needs', file: 'shown.ts', after: [PAGE, BOARD, ...PARTS[1].from], most: 8 * KB },
  { name: 'what is built', file: 'making.ts', after: [WORKER], most: 40 * KB },
]

/** What the worker fetches by itself before it makes a place, which would else be counted nowhere: each at what it weighed on 1 January 2027, and a tenth more. */
export const MAKERS = [
  { name: 'What makes any place on its land', file: 'src/world/places/plain/making.ts', was: 32.1 },
  { name: 'The hotel at Gleneagles', file: 'src/world/places/gleneagles/making.ts', was: 26.7 },
].map(({ was, ...each }) => ({ ...each, most: was * KB * 1.1 }))

/** What each of those adds to the worker. */
export function weighMakers(build, makers = MAKERS, source = HERE) {
  const manifest = readManifest(build)
  const keys = keysOf(manifest)
  const already = filesOf(manifest, ...[WORKER].map((each) => keys.get(each)).filter(Boolean))
  return makers.filter(({ file }) => existsSync(join(source, file))).map(({ name, file, most }) => {
    const key = keys.get(file)
    const bytes = key ? sizeOf(build, [...filesOf(manifest, key)].filter((each) => !already.has(each))) : 0
    return { name, bytes, most, problem: !key ? 'it was not found' : bytes > most ? `${inKB(bytes - most)} over the limit` : null }
  })
}

/** The heaviest of all the places built by hand, of either kind, with all that is fetched for it. Each of their folders has to be found. */
export function weighPlaces(build, kinds = PLACES, source = HERE) {
  const manifest = readManifest(build)
  const keys = keysOf(manifest)
  const ids = existsSync(join(source, BUILT)) ? readdirSync(join(source, BUILT), { withFileTypes: true }).filter((each) => each.isDirectory()).map(({ name }) => name) : []
  return !ids.length ? [] : kinds.map(({ name, file, after, most }) => {
    const found = ids.map((id) => ({ id, key: keys.get(`${BUILT}/${id}/${file}`) }))
    const lost = found.filter(({ key }) => !key).map(({ id }) => id)
    const already = filesOf(manifest, ...after.map((each) => keys.get(each)).filter(Boolean))
    const weights = found.filter(({ key }) => key).map(({ id, key }) => ({ id, bytes: sizeOf(build, [...filesOf(manifest, key)].filter((each) => !already.has(each))) }))
    const { id, bytes } = weights.reduce((most, each) => (each.bytes > most.bytes ? each : most), { id: 'none', bytes: 0 })
    const problem = lost.length ? `nothing of it was found for ${lost.join(', ')}` : bytes > most ? `${inKB(bytes - most)} over the limit` : null
    return { name: `Of any one place, ${name} (the heaviest of ${weights.length} is ${id})`, bytes, most, problem }
  })
}

const inKB = (bytes) => `${(bytes / KB).toFixed(1)} KB`

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const build = resolve(process.argv[2] ?? 'dist')
  const found = [...weigh(build), ...weighMakers(build), ...weighPlaces(build)]
  for (const { name, bytes, most, problem } of found) console.log(`${name}: ${inKB(bytes)} gzipped, of ${inKB(most)}${problem ? `: ${problem}` : ''}`)
  if (found.some(({ problem }) => problem)) process.exitCode = 1
}
