// The studio: draws one place built by hand, with no map at all, so that whoever builds it sees what they do.
//   npm run world:studio -- my-place --new                    makes its folder, with a small house to begin from
//   npm run world:studio -- top-table                         the arrival, in its own light and by day
//   npm run world:studio -- top-table --views                 and all its other views
//   npm run world:studio -- top-table --view door,porch       only these
//   npm run world:studio -- top-table --round --moods dusk    turned by hand all the way round from the arrival, far off and half as near
//   npm run world:studio -- top-table --turn -60 --tilt 4 --zoom 0.45    any other spot: degrees round and up from a view, and how much nearer
//   npm run world:studio -- top-table --level high            low, medium (the usual), high, ultra, phone, or all
//   npm run world:studio -- top-table --keep <folder>         where the pictures go, never in the repository if they show true land. Several of them are also laid out on one sheet
//   npm run world:studio -- top-table --parts                 what costs the most triangles; --pace times the pictures on the card,
//                                                              and --without "trees broad2,jets" says what those parts cost
//   npm run world:studio -- top-table --size 1366x768 --moods dusk
// WORLD_DIR=<folder> with the maps of the place in it draws its true land, and any place, built by hand or not. SMOKE_ANGLE=d3d11 (Windows)
// or metal (Mac) draws on the graphics card, and only then do its times mean anything; without it the processor works everything out.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { begin, readSites } from './places/begin.mjs'
import { unhooked } from './places/hooked.mjs'
import { isInside, isPlain } from './places/names.mjs'
import { openStudio } from './places/studioPage.mjs'
import { tripped } from './places/tripwire.mjs'
import { frontend, workFolder } from './serve.mjs'
import { readLock } from './world/check.mjs'
import { listWorld, missingFrom } from './world/plugin.mjs'

const { values: { level, views, view, keep, size, moods, pace, without, parts, round, turn, tilt, zoom, new: fresh }, positionals: [id] } = parseArgs({
  args: process.argv.slice(2).flatMap((each, i, all) => (/^-\d/.test(each) ? [] : [/^-\d/.test(all[i + 1] ?? '') && each.startsWith('--') ? `${each}=${all[i + 1]}` : each])), // --turn -60 means what it says
  allowPositionals: true,
  options: { level: { type: 'string', default: 'medium' }, views: { type: 'boolean' }, view: { type: 'string' }, keep: { type: 'string' }, size: { type: 'string' }, moods: { type: 'string', default: 'dusk,day' }, pace: { type: 'boolean' }, without: { type: 'string' },
    parts: { type: 'boolean' }, round: { type: 'boolean' }, turn: { type: 'string', default: '0' }, tilt: { type: 'string', default: '0' }, zoom: { type: 'string', default: '1' }, new: { type: 'boolean' } },
})
const built = join(frontend, 'src/world/places/built')
const { WORLD_DIR: maps } = process.env
if (fresh) {
  console.log(`Made ${begin(id)}. Draw it with: npm run world:studio -- ${id}`)
  process.exit(0)
}
assert(isPlain(id ?? '') && (maps || existsSync(join(built, id, 'making.ts'))), `Say which place: npm run world:studio -- <id>, with its folder in src/world/places/built`)
const amiss = tripped() // what is in a folder runs here, with all that the browser may do
assert(!amiss.length, `Nothing is drawn while a folder holds what no place needs. See docs/PLACES.md:\n${amiss.join('\n')}`)
const bare = unhooked(frontend)
if (bare) console.log(bare)
const LEVELS = ['low', 'medium', 'high', 'ultra', 'phone']
const MOODS = ['dusk', 'day']
const levels = level === 'all' ? LEVELS : level.split(',')
for (const each of levels) assert(LEVELS.includes(each), `--level is one of ${LEVELS.join(', ')}, or all`)
for (const each of moods.split(',')) assert(MOODS.includes(each), `--moods are ${MOODS.join(' and ')}`)
/** Without maps only its latitude is taken from the list, for the sake of the sun. For a home that is of a plot somewhere in that part of the country, and no folder may say so much. */
const listed = readSites().find((site) => site.id === id)
const PATIENCE = 300_000
const MB = 1e6
const began = Date.now()
const seconds = () => ((Date.now() - began) / 1000).toFixed(0)
const folder = resolve(keep ?? join(tmpdir(), 'tgw-studio', id))
const only = [id]
if (maps) { // said now, and not after minutes of waiting for a page that cannot have them
  assert(!isInside(folder), 'Pictures of true land stay out of the repository, which is public: give --keep a folder elsewhere')
  const there = listWorld(resolve(maps), readLock(), only)
  assert(there.sites.some((site) => site.id === id), `There is no file ${id}-site-….bin in ${maps}`)
  for (const detail of new Set(levels.map((each) => (['low', 'phone'].includes(each) ? 'light' : 'fine')))) {
    const missing = missingFrom(there, id, detail)
    assert(!missing.length, `${id} lies in maps that are not in ${maps}: ${missing.map((name) => `${name}-${detail}`).join(', ')}`)
  }
}
mkdirSync(folder, { recursive: true })

/** What is drawn: a view as it is, or turned, lifted and come nearer by hand. */
const turns = [0, 45, 90, 135, 180, -135, -90, -45]
const shots = (names) => (round ? [1, 0.45].flatMap((zoom) => turns.map((turn) => ({ name: 'door', turn, tilt: +tilt, zoom }))) : names.map((name) => ({ name, turn: +turn, tilt: +tilt, zoom: +zoom })))
const called = ({ name, turn, tilt, zoom }) => [name, ...(turn || tilt || zoom !== 1 ? [`${turn}`, `${tilt}`, `${zoom}`] : [])].join('_')
const save = (file, picture) => writeFileSync(file, Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'))
const work = workFolder('tgw-studio-')
process.on('exit', work.remove) // however it ends
const studio = await openStudio({ work: work.path, maps, only, patience: PATIENCE })
try {
  const problems = []
  for (const each of levels) {
    const tab = await studio.tab(problems)
    const told = await tab.evaluate((ask) => window.studio.open(ask), { id, level: each, lat: listed?.lat ?? 40, mapped: Boolean(maps), look: listed?.look, width: listed?.width })
    const { bytes, triangles } = told
    assert(told.views.every(isPlain), `Names of views are letters, digits and dashes: ${told.views.join(', ')}`)
    console.log(`${id} at ${each}${maps ? ' on its true land' : ''}: ready in ${(told.ms / 1000).toFixed(1)} s, ${triangles.whole} triangles in all, ${(bytes.shapes / MB).toFixed(1)} MB of shapes, ${(bytes.pictures / MB).toFixed(1)} MB of pictures, ${(bytes.drawn / MB).toFixed(1)} MB of mirrors and corners, ${(bytes.shadows / MB).toFixed(1)} MB of shadows`)
    const [width, height] = (size ?? (each === 'phone' ? '390x844' : '1366x768')).split('x').map(Number)
    const pictures = []
    for (const mood of moods.split(',')) for (const shot of shots(view ? view.split(',') : views ? told.views : ['door'])) {
      assert(told.views.includes(shot.name), `Its views are ${told.views.join(', ')}`)
      const drawn = await tab.evaluate((ask) => window.studio.draw(...ask), [shot, mood, width, height])
      const file = join(folder, `${each}-${mood}-${called(shot)}.jpg`)
      save(file, drawn.picture)
      pictures.push({ label: `${called(shot)}, ${mood}`, picture: drawn.picture })
      console.log(`  ${called(shot)}, ${mood}: ${drawn.triangles} triangles in ${drawn.calls} goes, ${drawn.ms} ms, the camera ${drawn.under} m above what is under it: ${file}`)
    }
    if (pictures.length > 1) save(join(folder, `${each}-sheet.jpg`), await tab.evaluate((all) => window.studio.sheet(all), pictures))
    if (parts) console.log((await tab.evaluate(() => window.studio.parts())).map(({ name, triangles }) => `  ${String(triangles).padStart(8)}  ${name}`).join('\n'))
    if (pace) console.log(`  ${(await tab.evaluate(() => window.studio.pace())).toFixed(1)} ms for each picture while it moves`)
    for (const name of without?.split(',') ?? []) { // each by turns with the whole, as a busy computer is never twice the same
      const [whole, less] = await tab.evaluate((name) => [window.studio.pace(), window.studio.without(name)], name)
      console.log(`  ${whole.toFixed(1)} ms with and ${less.toFixed(1)} ms without "${name}"`)
    }
    assert.equal(await tab.evaluate(() => window.studio.error()), 0, 'The graphics card complained')
    await tab.close()
  }
  assert.deepEqual(problems, [], 'The console')
  console.log(`Done in ${seconds()} s.`)
} finally {
  await studio.close()
}
