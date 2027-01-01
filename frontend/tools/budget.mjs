// Fails when the code that comes with the first page, the board, the world, the towns or the table has grown past its limit: npm run budget [folder of a build]
// The build needs its list of files, which npm run build -- --manifest writes. A release is built without it.
import { existsSync, readFileSync } from 'node:fs'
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
 * The table may have 25 KB while it is being built, 12 of them for emblems, and 5 KB once all of it is there.
 */
export const PARTS = [
  { name: 'The board', from: BOARD, most: BOARD_WAS + 15 * KB },
  { name: 'The world', from: ['src/world/index.ts', 'src/scene/world/World.tsx'], most: 120 * KB },
  { name: 'The towns', from: ['src/scene/town/Towns.tsx', 'src/scene/town/TownLife.tsx'], most: 90 * KB },
  { name: 'The finish of Medium and above', from: ['src/scene/effects/composeFinish.ts', 'src/scene/effects/smoother.ts'], most: 52 * KB },
  { name: 'The table', from: 'src/ui/Hud.tsx', most: TABLE_WAS + 25 * KB },
  { name: 'The cards', from: ['src/ui/table/stages/cards.tsx', 'src/ui/turn/Welcome.tsx'], most: 28.5 * KB }, // all that is dealt, with its pictures: by itself since 1 January 2027, fetched as soon as a game opens, and no more than a tenth over what it weighed
  { name: 'The list of a last turn', from: 'src/ui/race/LastBuys.tsx', most: 2.5 * KB }, // on the last lap alone
  { name: 'What moves on the table', from: 'src/ui/table/moving/Movement.tsx', most: 4.6 * KB }, // 1 January 2027: everything is there without it, so it comes when it comes
  { name: 'The end of a game', from: ['src/ui/closing/LastQuestion.tsx', 'src/ui/over/WinScreen.tsx', 'src/ui/over/Ended.tsx'], most: 20 * KB }, // by itself since 1 January 2027, and fetched while the game is played
  { name: 'The first page', from: PAGE, most: PAGE_WAS + 8 * KB },
]

/** Everything that comes with a part before any of it can run: what it imports, its styles and its workers. What a worker fetches later is not in it. */
function filesOf(manifest, ...from) {
  const files = new Set()
  const seen = new Set()
  const walk = (key) => {
    if (seen.has(key)) return
    seen.add(key)
    const { file, css = [], assets = [], imports = [] } = manifest[key]
    for (const name of [file, ...css, ...assets]) if (/\.(js|css)$/.test(name)) files.add(name)
    imports.forEach(walk)
  }
  from.forEach(walk)
  return files
}

/** What each part of a build adds to what is already there when it is fetched, and what is wrong with it, if anything. */
export function weigh(build, parts = PARTS, source = fileURLToPath(new URL('..', import.meta.url))) {
  const manifest = JSON.parse(readFileSync(join(build, '.vite/manifest.json'), 'utf8'))
  const already = filesOf(manifest, PAGE)
  const sizeOf = (files) => [...files].reduce((sum, file) => sum + gzipSync(readFileSync(join(build, file)), { level: 9 }).length, 0)
  const held = (name, bytes, most) => [{ name, bytes, most, problem: bytes > most ? `${inKB(bytes - most)} over the limit` : null }]
  return parts.flatMap(({ name, from, most }) => {
    if (from === PAGE) return held(name, sizeOf(filesOf(manifest, PAGE)), most) // all of it, as nothing was there before
    const made = [from].flat().filter((file) => existsSync(join(source, file)))
    if (!made.length) return []
    const within = made.find((file) => !manifest[file]?.isDynamicEntry)
    if (within) return [{ name, bytes: 0, most, problem: `${within} is not a download of its own, so it comes with something else` }]
    const own = [...filesOf(manifest, ...made)].filter((file) => !already.has(file))
    for (const file of own) already.add(file) // the board is there before the world and the towns are asked for
    return held(name, sizeOf(own), most)
  })
}

const inKB = (bytes) => `${(bytes / KB).toFixed(1)} KB`

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = weigh(resolve(process.argv[2] ?? 'dist'))
  for (const { name, bytes, most, problem } of found) console.log(`${name}: ${inKB(bytes)} gzipped, of ${inKB(most)}${problem ? `: ${problem}` : ''}`)
  if (found.some(({ problem }) => problem)) process.exitCode = 1
}
