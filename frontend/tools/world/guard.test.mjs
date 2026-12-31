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

// Made up, and worked out here rather than written down, so that this file is not a find itself.
const ring = (size, fine, points = 12) => Array.from({ length: points }, (_, i) => [size * Math.cos(i), size * Math.sin(i) + 0.5].map((v) => +v.toFixed(fine)))
const degrees = ring(0.01, 6).map(([x, y]) => [x + 1.000001, y + 2.000001].map((v) => +v.toFixed(6)))
const named = (points, x, y) => points.map(([a, b]) => ({ [x]: a, [y]: b }))
it.each([
  ['one list of numbers', JSON.stringify({ line: ring(300, 1).flat() })],
  ['one list with no name', `export default ${JSON.stringify(ring(40, 1).flat())}`],
  ['one list over many lines', JSON.stringify(ring(300, 0).flat(), null, 2)],
  ['a short list in degrees', JSON.stringify(degrees.slice(0, 5).flat())],
  ['points in pairs', `const LINE = ${JSON.stringify(ring(300, 1))}`],
  ['points in pairs over many lines', JSON.stringify({ line: ring(300, 1) }, null, 2)],
  ['points with their height', JSON.stringify(ring(300, 1).map((point) => [...point, 12]))],
  ['a few points in degrees', JSON.stringify(degrees.slice(0, 5))],
  ['many points close together', JSON.stringify(ring(40, 1, 30))],
  ['points with names', JSON.stringify(named(ring(300, 1), 'x', 'z'))],
  ['points with names in degrees', JSON.stringify(named(degrees, 'lat', 'lon'))],
  ['a bare geometry', JSON.stringify({ type: 'Polygon', coordinates: [ring(3, 1, 5)] })],
  ['one feature', JSON.stringify({ type: 'Feature', geometry: { type: 'LineString', coordinates: ring(3, 1, 3) } })],
  ['a geometry in code', `export const isle = { type: 'Point', ${'coordinates'}: [1, 2] }`],
  ['rows of a table', `x,y\n${ring(3, 1).map((point) => point.join(',')).join('\n')}\n`],
])('finds the outline of a place written as %s', (_, text) => {
  const names = [put('docs/isle.json', text), put('docs/isle.txt', text), put('frontend/src/isle.ts', text)]
  expect(strays(root, names)).toEqual(names.map((name) => `${name}: the outlines of a place`))
})

it('takes no small shape of our own for a place, and finds nothing in the whole repository', () => {
  const models = [ring(3, 2, 20), ring(40, 1, 7), [0, 1, 2, 2, 1, 3, 3, 1, 0, 0, 2, 3, 1, 1, 0, 2, 3, 3], { lat: 1.234567, lng: 2.345678 }]
  expect(strays(root, models.map((model, i) => put(`frontend/src/model-${i}.ts`, `const MODEL = ${JSON.stringify(model)}`)))).toEqual([])
  expect(strays(REPOSITORY)).toEqual([])
}, 60_000)

it('lets by the twelve ground plans we drew for the towns, and nothing else in their folder', () => {
  const at = 'frontend/src/scene/town/plans/'
  const outlines = JSON.stringify({ blocks: [Array.from({ length: 10 }, (_, i) => i * 3)] })
  expect(strays(root, [put(`${at}harbour-1.json`, outlines), put(`${at}market-2.json`, outlines)])).toEqual([])
  const others = [put(`${at}harbour-3.json`, outlines), put(`${at}real.json`, outlines), put('docs/harbour-1.json', outlines), put(`${at}hill-1.json`, mapFile())]
  expect(strays(root, others)).toHaveLength(others.length)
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
