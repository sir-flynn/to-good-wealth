import { mkdirSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { MOST, tooLarge } from './bundleSize.mjs'
import { readLock } from './check.mjs'
import { mapFile } from './fixtures.mjs'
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
  expect(licence('LICENSE-MODELS.md')).toContain('Contains Scottish Public Sector LiDAR data, Crown copyright') // for what was measured from it
  for (const other of ['LICENSE.md', 'LICENSE-ASSETS.md', 'LICENSE-MODELS.md']) expect(licence(other), other).toContain('(LICENSE-MAPS.md)')
})
