import { execFileSync, spawnSync } from 'node:child_process'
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
import { strays, straysSince } from './guard.mjs'
import { outlineIn } from './outlines.mjs'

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
/** The same points as they are written in other ways, which each hid them from an earlier check. */
const hidden = (points) => [
  ['in a string', `export const LINE = '${points.map((point) => point.join()).join(' ')}'`],
  ['as a path', `<path d="M${points.map((point) => point.join(' ')).join('L')}Z"/>`],
  ['as well-known text', `${['POLY', 'GON'].join('')}((${points.map((point) => point.join(' ')).join(', ')}))`],
  ['with every number in quotes', JSON.stringify(points.map((point) => point.map(String)))],
  ['with four numbers each', JSON.stringify(points.map((point) => [...point, 0, 1]))],
  ['with something beside each', JSON.stringify(points.map(([x, z], i) => ({ id: `n${i}`, x, z })))],
  ['with something between', JSON.stringify(points.map(([x, z], i) => ({ x, name: `n${i}`, z })))],
  ['as calls', `[${points.map(([x, y]) => `new Vector2(${x}, ${y})`).join(', ')}]`],
  ['with exponents', JSON.stringify(points).replace(/[\d.]+/g, (number) => (+number).toExponential())],
  ['with a remark on each', `[\n${points.map((point, i) => `  ${JSON.stringify(point)}, // the ${i}th`).join('\n')}\n]`],
  ['in a table with names', `name,x,y\n${points.map((point, i) => `n${i},${point.join()}`).join('\n')}`],
]
/** As Google and others write a line, in letters. */
const encoded = (points) => points.map((point, i) => point.map((v, k) => Math.round(v * 1e5) - (i ? Math.round(points[i - 1][k] * 1e5) : 0))).flat().map((step) => {
  let [left, letters] = [step < 0 ? ~(step << 1) : step << 1, '']
  for (; left >= 32; left >>= 5) letters += String.fromCharCode((32 | (left & 31)) + 63)
  return letters + String.fromCharCode(left + 63)
}).join('')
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
  ...hidden(ring(300, 1, 40)).map(([how, text]) => [`forty points, ${how}`, text]),
  ...hidden(degrees).map(([how, text]) => [`a dozen points in degrees, ${how}`, text]),
  ['two hundred short outlines', JSON.stringify(Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7)))],
  ['two hundred short outlines, each in one list', JSON.stringify(Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7).flat()))],
  ['seven of one and seven of the other', JSON.stringify({ up: degrees.slice(0, 7).map(([x]) => x), along: degrees.slice(0, 7).map(([, y]) => y) })],
  ['a line in letters', JSON.stringify({ line: encoded(degrees) })],
  ['the arcs of a small topology', JSON.stringify({ type: ['Topo', 'logy'].join(''), arcs: [[[1, 2], [3, 4]]] })],
  ['rows of a table with no end to the last', `x,y\n${ring(3, 1).slice(0, 8).map((point) => point.join(',')).join('\n')}`],
  ['rows of a table with names', `name,x,y\n${ring(3, 1).map(([x, y], i) => `"The place, ${i}",${x},${y}`.replace(', ', ' ')).join('\n')}\n`],
  ['rows of a table', `x,y\n${ring(3, 1).map((point) => point.join(',')).join('\n')}\n`],
])('finds the outline of a place written as %s', (_, text) => {
  const names = [put('docs/isle.json', text), put('docs/isle.txt', text), put('frontend/src/isle.ts', text), put('backend/isle.go', text)]
  expect(strays(root, names)).toEqual(names.map((name) => expect.stringContaining(`${name}: the outlines of a place`)))
})

it('takes no small shape of our own for a place, and finds nothing in the whole repository', () => {
  const models = [ring(3, 2, 20), ring(40, 1, 7), [0, 1, 2, 2, 1, 3, 3, 1, 0, 0, 2, 3, 1, 1, 0, 2, 3, 3], { lat: 1.234567, lng: 2.345678 }]
  expect(strays(root, models.map((model, i) => put(`frontend/src/model-${i}.ts`, `const MODEL = ${JSON.stringify(model)}`)))).toEqual([])
  expect(strays(REPOSITORY)).toEqual([])
}, 60_000)

it('looks into every kind of file that has words in it, and refuses those that are only ever maps by their names', () => {
  const text = JSON.stringify(degrees)
  const written = ['go', 'svg', 'md', 'html', 'css', 'py', 'yaml', 'yml', 'xml', 'ndjson', 'tsv', 'sh', 'toml', 'anything'].map((kind) => put(`docs/isle.${kind}`, text))
  expect(strays(root, [...written, put('docs/isle', text)])).toHaveLength(written.length + 1)
  expect(strays(root, [put('docs/wide.txt', Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]))])).toHaveLength(1)
  const maps = ['gpx', 'kml', 'KMZ', 'gml', 'wkt', 'topojson', 'geojsonl', 'shp', 'dbf'].map((kind) => put(`docs/isle.${kind}`, 'x'))
  expect(strays(root, maps)).toEqual(maps.map((name) => `${name}: survey or map data`))
})

it('lets by our own lists of where the places in the game are, and no shape of a place among them', () => {
  const name = 'backend/internal/game/content/places.json'
  const single = degrees.map(([lat, lng], i) => ({ id: `n${i}`, lat, lng }))
  expect(strays(root, [put(name, JSON.stringify(single))])).toEqual([])
  expect(strays(root, [put('docs/places.json', JSON.stringify(single))])).toHaveLength(1)
  for (const shape of [degrees, degrees.flat(), ring(300, 1)]) expect(strays(root, [put(name, JSON.stringify({ single, shape }))])).toHaveLength(1)
})

it('lets by the few points of a house we modelled by hand, and still finds a place written into the same files', () => {
  const name = 'frontend/src/world/places/gleneagles/house/measures.ts'
  const wing = JSON.stringify(ring(120, 1))
  expect(strays(root, [put(name, `const WING = ${wing}`)])).toEqual([])
  expect(strays(root, [put('frontend/src/world/places/gleneagles/house/wing.ts', `const WING = ${wing}`)])).toHaveLength(1)
  for (const shape of [degrees, degrees.flat(), ring(300, 1, 40), Array.from({ length: 200 }, (_, i) => ring(150 + i / 2, 0, 7))]) {
    expect(strays(root, [put(name, `const WING = ${wing}\nconst SHAPE = ${JSON.stringify(shape)}`)])).toHaveLength(1)
  }
})

it('is quick, whatever it is given', () => {
  const inside = (depth) => Array.from({ length: depth }).reduce((all) => ({ all }), ring(9, 1, 7))
  const texts = [
    ...[1, 2, 3, 8].flatMap((depth) => [2, 4].map((wide) => JSON.stringify(inside(depth), null, wide))),
    ...['7', '1.', '1,', '1 ', ' ', '\n', '[', '[1,', '[1 ', '{x:1', '{"x":1,', '(', '-', '/*', '/*/', '//', '# ', '"', '`a', 'a', 'x:', '_', '~', '"~', 'M1', 'POINT(', ',;', '1e5', '"1"'].map((piece) => piece.repeat(200_000 / piece.length)),
  ]
  for (const text of texts) {
    const start = performance.now()
    outlineIn(text)
    expect(performance.now() - start, JSON.stringify(text.slice(0, 30))).toBeLessThan(2000)
  }
}, 60_000)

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

it('finds what was added and taken out again, in any commit since another, and says no more than where', () => {
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Ada', '-c', 'user.email=ada@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' }).trim()
  const commit = (words) => { git('add', '--all', '--force'); git('commit', '--quiet', '--allow-empty', '-m', words); return git('rev-parse', 'HEAD') }
  const take = (name) => rmSync(join(root, name))
  git('init', '--quiet', '--initial-branch=main')
  put('docs/before.tif', 'II*')
  commit('Before')
  take('docs/before.tif')
  const start = commit('The start')
  put('docs/ours.md', 'Nothing much.')
  commit('Ours')
  const [map, line] = [put('docs/a map.bin', mapFile()), put('frontend/src/isle.ts', `const LINE = ${JSON.stringify(degrees)}`)]
  const first = commit('A map')
  take(map)
  put(line, 'const LINE = []')
  commit('No map')
  git('checkout', '--quiet', '-b', 'side', start)
  put('docs/theirs.md', 'Nothing either.')
  commit('Theirs')
  git('checkout', '--quiet', 'main')
  git('merge', '--quiet', '--no-commit', 'side')
  const zip = put('docs/isle.zip', 'x') // which neither side had
  const merge = commit('Both')
  take(zip)
  commit('Neither')
  expect(strays(root, ['docs/ours.md', 'docs/theirs.md', line])).toEqual([])
  const found = straysSince(root, start)
  const inOrder = (all) => all.map(({ commit: at, name }) => `${name} ${at}`).sort()
  expect(inOrder(found)).toEqual(inOrder([{ commit: first, name: map }, { commit: first, name: line }, { commit: merge, name: zip }]))
  expect(Object.keys(found[0]).sort()).toEqual(['commit', 'name'])
  expect(straysSince(root, 'HEAD')).toEqual([])
  expect(() => straysSince(root, 'nowhere')).toThrow()
})

it('keeps archives and extracts from being added to git by accident', () => {
  const ignored = (name) => spawnSync('git', ['check-ignore', '--quiet', '--no-index', name], { cwd: REPOSITORY }).status === 0
  for (const name of ['world-isle-2.tar', 'frontend/world/isle.tar.gz', 'docs/isle.tgz', 'frontend/isle-openstreetmap.json', 'isle-openstreetmap.json.gz', 'a.laz', 'survey/a.tif', 'scotland.osm.pbf', 'a.geojson', 'docs/a.zip', 'isle.bak']) expect(ignored(name), name).toBe(true)
  expect(ignored('frontend/world/world.lock.json')).toBe(false)
})

it('finds an archive, a painted map, raw heights and outlines written as pairs', () => {
  const ring = JSON.stringify([Array.from({ length: 5 }, (_, i) => [i * 5.5 - 4, i])])
  const names = [
    put('world-isle-1.tar', 'x'), put('frontend/isle.tgz', 'x'),
    put('frontend/world/6-colour.webp', 'x'), put('docs/6-land.bin', 'x'),
    put('frontend/src/isle.ts', `export const buildings = ${ring}`), put('frontend/src/isle.json', `{"buildings": ${ring}}`),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
  expect(strays(root, [put('frontend/public/dreams/cabin.webp', 'x'), put('frontend/src/scene/textures/deck.webp', 'x')])).toEqual([])
})

it('lets nothing hide among the invented land', () => {
  const names = [
    put('frontend/world/test/real.bin', mapFile({ sources: ['openstreetmap'] })),
    put('frontend/world/test/mixed.bin', mapFile({ sources: ['invented', 'openstreetmap'] })),
    put('frontend/world/test/6-land.bin', 'x'), put('frontend/world/test/world-isle-1.tar', 'x'),
  ]
  expect(strays(root, names)).toHaveLength(names.length)
})

// It opens every file in git, which takes over half a minute on a busy laptop.
it('is satisfied with the repository as it is', { timeout: 120_000 }, () => {
  expect(strays(REPOSITORY)).toEqual([])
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
  expect(licence('LICENSE-MODELS.md')).toContain('Contains Scottish Public Sector LiDAR data, Crown copyright') // for what was measured from it
  for (const other of ['LICENSE.md', 'LICENSE-ASSETS.md', 'LICENSE-MODELS.md']) expect(licence(other), other).toContain('(LICENSE-MAPS.md)')
})
