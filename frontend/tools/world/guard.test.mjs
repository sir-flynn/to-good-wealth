import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MOST, tooLarge } from './bundleSize.mjs'
import { readLock } from './check.mjs'
import { NO_BACKING } from '../../src/world/credits/words.ts'
import { mapFile } from './fixtures.mjs'
import { writeTar } from './tar.mjs'
import { strays } from './guard.mjs'

const REPOSITORY = fileURLToPath(new URL('../../..', import.meta.url))
let root
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'tgw-guard-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))

function put(name, content) {
  mkdirSync(dirname(join(root, name)), { recursive: true })
  writeFileSync(join(root, name), content)
  return name
}

it('finds map and survey data however it was brought in, and leaves the invented land alone', () => {
  // made up, and put together here so that this file is not a find itself
  const line = Array.from({ length: 10 }, (_, i) => i * 1.5 - 4)
  const outlines = `export default {"cx":[1,2],"lines":${JSON.stringify([line])}}`
  const names = [
    put('frontend/src/world/places/isle-data.js', outlines),
    put('frontend/world/isle.bin', mapFile()),
    put('docs/isle.png', mapFile()),
    put('survey/NN91.tif', 'II*'),
    put('frontend/reference.json', JSON.stringify({ generator: ['Overpass', 'API', 'by hand'].join(' ') })),
    put('frontend/.world/a.bin', 'x'),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
  const fine = [put('frontend/world/test/isle.bin', mapFile()), put('frontend/src/scene/board.ts', 'const SIZES: [[1, 2], [3, 4]]')]
  expect(strays(root, fine)).toEqual([])
})

it('lets by the twelve ground plans we drew for the towns, and nothing else in their folder', () => {
  const at = 'frontend/src/scene/town/plans/'
  const outlines = JSON.stringify({ blocks: [Array.from({ length: 10 }, (_, i) => i * 3)] })
  expect(strays(root, [put(`${at}harbour-1.json`, outlines), put(`${at}market-2.json`, outlines)])).toEqual([])
  const others = [put(`${at}harbour-3.json`, outlines), put(`${at}real.json`, outlines), put('docs/harbour-1.json', outlines), put(`${at}hill-1.json`, mapFile())]
  expect(strays(root, others)).toHaveLength(others.length)
})

it('lets by the approved stills alone, and only as they were approved', () => {
  const at = 'frontend/src/scene/world/stills/'
  const real = 'the-gleneagles-hotel.webp'
  const bytes = readFileSync(join(REPOSITORY, at, real))
  expect(strays(root, [put(at + real, bytes)])).toEqual([])
  const names = [put(`${at}another.webp`, bytes), put(`${at}more/${real}`, bytes)]
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: not one of the approved stills`))
  bytes[bytes.length - 1] ^= 1
  expect(strays(root, [put(at + real, bytes)])).toEqual([`${at}${real}: not one of the approved stills`])
})

it('finds an archive of maps, and data from OpenStreetMap by its name or by what is in it, even beside the invented land', () => {
  const data = JSON.stringify({ licence: 'any', elements: [{ type: 'way', id: 1 }] })
  const names = [
    put('world-isle-2.tar', 'x'), put('docs/isle.TAR.gz', 'x'), put('frontend/world/test/isle.tgz', 'x'),
    put('isle-openstreetmap.json', '{}'), put('frontend/world/test/isle-openstreetmap.json.gz', 'x'), put('docs/renamed.json', data),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

it('lets nothing but the invented land into its folder, whatever it is called', () => {
  const at = 'frontend/world/test/'
  const names = [put(`${at}real.bin`, mapFile({ sources: ['invented', 'openstreetmap'] })), put(`${at}notes.json`, '{}'), put(`${at}broken.bin`, 'TGWP')]
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: not the invented land`))
})

it('finds an archive by how it begins and data by what is in it, under any other name', () => {
  const data = JSON.stringify({ elements: [{ type: 'way', id: 1 }] })
  const names = [
    put('docs/a.json.gz', 'x'), put('docs/a.zip', 'x'), put('docs/isle.bak', 'x'), put('docs/a.txt', data), put('docs/raw.JSON', data),
    put('docs/a.dat', writeTar([{ name: 'a.bin', bytes: Buffer.from('x') }])), put('docs/b.dat', 'PK\x03\x04'), put('docs/c.dat', Buffer.from([0x1f, 0x8b, 8])),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

it('keeps archives and extracts from being added to git by accident', () => {
  const ignored = (name) => spawnSync('git', ['check-ignore', '--quiet', '--no-index', name], { cwd: REPOSITORY }).status === 0
  for (const name of ['world-isle-2.tar', 'frontend/world/isle.tar.gz', 'docs/isle.tgz', 'frontend/isle-openstreetmap.json', 'isle-openstreetmap.json.gz', 'a.laz', 'survey/a.tif', 'scotland.osm.pbf', 'a.geojson', 'docs/a.zip', 'isle.bak']) expect(ignored(name), name).toBe(true)
  expect(ignored('frontend/world/world.lock.json')).toBe(false)
})

it('fails a bundle of more than 300 MB, well before the server would refuse it', () => {
  put('page/index.html', 'x')
  expect(tooLarge(root)).toBeNull()
  put('page/assets/world/much.bin', '')
  truncateSync(join(root, 'page/assets/world/much.bin'), MOST)
  expect(tooLarge(root)).toMatch('more than the 300 MB we allow')
})

const licence = (name) => readFileSync(join(REPOSITORY, name), 'utf8')

it('gives the words every source asks for, with its licence, in LICENSE-MAPS.md, and the other licences point there', () => {
  const maps = licence('LICENSE-MAPS.md')
  const { sources } = readLock()
  for (const [id, { wording, licence: name, terms }] of Object.entries(sources)) {
    expect(maps, id).toContain(wording)
    expect(maps, id).toContain(name)
    expect(maps, id).toContain(terms)
  }
  expect(maps).toContain(NO_BACKING)
  for (const other of ['LICENSE.md', 'LICENSE-ASSETS.md', 'LICENSE-MODELS.md']) expect(licence(other), other).toContain('(LICENSE-MAPS.md)')
})
