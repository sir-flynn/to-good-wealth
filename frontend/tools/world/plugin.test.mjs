import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { build } from 'vite'
import { hashOf, readLock } from './check.mjs'
import { mapFile, place, siteFile } from './fixtures.mjs'
import { named } from './pack.mjs'
import { listWorld, missingFrom, world } from './plugin.mjs'

const CATALOGUE = fileURLToPath(new URL('../../src/world/maps/catalogue.ts', import.meta.url))
vi.setConfig({ testTimeout: 30_000 }) // each builds a page or two

let work
let maps
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'tgw-plugin-'))
  maps = join(work, 'maps')
  mkdirSync(maps)
})
afterEach(() => rmSync(work, { recursive: true, force: true }))

const put = (files) => { for (const { name, bytes } of files) writeFileSync(join(maps, name), bytes) }

/** Builds a page that knows of the maps, and returns its code and the folder it is in. */
async function buildPage(folder) {
  const page = join(work, 'page')
  writeFileSync(join(work, 'main.js'), `import { catalogue } from ${JSON.stringify(CATALOGUE)}\nconsole.log(catalogue)\n`)
  writeFileSync(join(work, 'index.html'), '<script type="module" src="./main.js"></script>')
  mkdirSync(join(page, 'assets/old'), { recursive: true })
  const { output } = await build({ root: work, configFile: false, logLevel: 'silent', plugins: [world({ folder })], build: { outDir: page, emptyOutDir: true } })
  return { page, code: output.map(({ code = '' }) => code).join('') }
}

it('lists what is there, and puts it beside the page once the old page has been cleared away', async () => {
  const files = place()
  put(files)
  const { page, code } = await buildPage(maps)
  expect(readdirSync(join(page, 'assets/world')).sort()).toEqual(files.map(({ name }) => name).sort())
  expect(existsSync(join(page, 'assets/old'))).toBe(false)
  for (const { name } of files) expect(code).toContain(name)
  expect(code).toContain('An invented map')
})

it('tells the page where the OpenStreetMap data behind a file is, as the list of archives has it', () => {
  const files = [siteFile({ sources: ['openstreetmap'] })].map(named)
  put(files)
  const list = files.map(({ name, bytes, sources }) => ({ name, sources, sha256: hashOf(bytes) }))
  const extracts = (address) => listWorld(maps, { ...readLock(), archives: [{ address, files: list }] }).sites.map(({ extract }) => extract)
  expect(extracts('https://github.com/sir-flynn/to-good-wealth/releases/download/world-1/isle.tar')).toEqual(['https://github.com/sir-flynn/to-good-wealth/releases/download/world-1/isle.tar'])
  expect(extracts(null)).toEqual([undefined])
})

it('has an empty list and serves nothing when there are no maps', async () => {
  for (const folder of [maps, join(work, 'nowhere')]) {
    expect(listWorld(folder, readLock())).toEqual({ maps: [], sites: [], credits: {} })
    const { page, code } = await buildPage(folder)
    expect(existsSync(join(page, 'assets/world'))).toBe(false)
    expect(code).not.toContain('.bin')
  }
})

it('tells the board only whether there is a map of the whole world', async () => {
  const there = async (folder) => (await world({ folder }).load('\0virtual:world-there')).replace('export default ', '')
  expect(JSON.parse(await there(maps))).toEqual({ fine: false, light: false, trial: false })
  put(place())
  const { maps: listed } = listWorld(maps, readLock())
  const whole = (detail) => listed.some((map) => map.level === 0 && map.detail === detail)
  expect(whole('fine') || whole('light')).toBe(true)
  expect(JSON.parse(await there(maps))).toEqual({ fine: whole('fine'), light: whole('light'), trial: true }) // all of it is invented
})

it('will not build with a real map that is not on the list, such as one left from an old bake', () => {
  const [old] = [mapFile({ sources: ['openstreetmap'] })].map(named)
  put([old])
  expect(() => listWorld(maps, readLock())).toThrow('is not on the list')
  const lock = readLock()
  const listed = { name: old.name, sha256: hashOf(old.bytes), sources: ['openstreetmap'] }
  expect(listWorld(maps, { ...lock, archives: [{ files: [listed] }] }).maps).toHaveLength(1)
  expect(() => listWorld(maps, { ...lock, archives: [{ files: [{ ...listed, sha256: hashOf('another') }] }] })).toThrow('not the file that was listed')
  expect(() => listWorld(maps, { ...lock, archives: [{ files: [{ ...listed, sources: ['invented'] }] }] })).toThrow('other sources')
})

it('will not build with a map that has been changed', async () => {
  const [{ name, bytes }] = place()
  bytes[bytes.length - 1] ^= 1
  put([{ name, bytes }])
  await expect(buildPage(maps)).rejects.toThrow('does not match the hash in its name')
})

it('will not list a map whose source nobody has described', () => {
  put(place())
  expect(() => listWorld(maps, { sources: {}, archives: [] })).toThrow('does not describe')
})

it('brings a place the maps that it borrows from a neighbour, and says which of them are missing', () => {
  const site = named(siteFile({ id: 'cove', maps: ['world', 'bay-1', 'cove-2'] }))
  const [whole, borrowed, own, stranger] = [{ level: 0 }, { id: 'bay-1' }, { id: 'cove-2', level: 2 }, { id: 'hill-1' }].map((about) => named(mapFile(about)))
  put([site, whole, borrowed, own, stranger, named(siteFile({ id: 'cove-2', maps: ['hill-1'] }))])
  const list = listWorld(maps, readLock(), ['cove'])
  expect(list.sites.map(({ id, maps: within }) => [id, within])).toEqual([['cove', ['world', 'bay-1', 'cove-2']]])
  expect(list.maps.map(({ id }) => id).sort()).toEqual(['bay-1', 'cove-2', 'world'])
  expect(missingFrom(list, 'cove', 'fine')).toEqual([])
  expect(missingFrom(list, 'cove', 'light')).toEqual(['world', 'bay-1', 'cove-2'])
  rmSync(join(maps, borrowed.name))
  expect(missingFrom(listWorld(maps, readLock(), ['cove']), 'cove', 'fine')).toEqual(['bay-1'])
})
