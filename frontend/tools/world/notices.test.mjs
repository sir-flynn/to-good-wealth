import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { NO_BACKING } from '../../src/world/credits/words.ts'
import { open } from '../../src/world/maps/pack.ts'
import { checkArchive, checkFile, checkLock, hashOf } from './check.mjs'
import { extractFile, mergeExtracts } from './extract.mjs'
import { bring } from './fetch.mjs'
import { mapFile, siteFile } from './fixtures.mjs'
import { LICENCES, drawnFromMap, extractOf, mapNotices } from './notices.mjs'
import { named, packSite, writeArchive } from './pack.mjs'
import { again, relicensed, sameMaps } from './relicence.mjs'
import { APPROVED } from './sources.mjs'
import { readTar, writeTar } from './tar.mjs'

const ODBL = APPROVED.openstreetmap.terms
const answer = (day, ...elements) => ({ osm3s: { timestamp_osm_base: day }, elements })
const way = (id, more) => ({ type: 'way', id, ...more })
const extract = extractFile('isle', mergeExtracts([answer('2026-12-29', way(1), way(2))]), ['isle-1', 'isle'])

/** A made-up place whose data is said to come from real sources. */
const mixedSite = () => packSite({
  id: 'isle', maps: ['world', 'isle-1'], lat: 1, lng: 2, turn: 0,
  layers: { osm: { sources: ['openstreetmap'], data: { buildings: [[1, 2]] } }, survey: { sources: ['scotland-lidar', 'openstreetmap'], data: { datum: 3 } }, canopy: { sources: ['terrain-tiles'], data: [] } },
})
const place = () => [mapFile({ level: 0 }), mapFile({ sources: ['openstreetmap', 'sentinel-2-2017'] }), mixedSite()].map(named)

let folder
let lockPath
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'tgw-notices-'))
  lockPath = join(folder, 'world.lock.json')
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))
const write = (files, more) => writeArchive({ name: 'isle.tar', files, folder, read: { all: '2026-12-31' }, lockPath, ...more })
const lockNow = () => JSON.parse(readFileSync(lockPath, 'utf8'))

it('puts every credit, licence and address in an archive, and says what may be shared under the licence of OpenStreetMap', () => {
  write([...place(), extract])
  const files = readTar(readFileSync(join(folder, 'isle.tar')))
  const text = files.find(({ name }) => name === LICENCES).bytes.toString()
  for (const id of ['openstreetmap', 'sentinel-2-2017', 'scotland-lidar', 'terrain-tiles']) for (const field of ['wording', 'licence', 'terms', 'address']) expect(text).toContain(APPROVED[id][field])
  expect(text).toMatch(/isle-site-[0-9a-f]{16}\.bin: its layers "osm" and "survey"/)
  expect(text).toContain('isle-openstreetmap.json: all of it')
  expect(text).toContain(NO_BACKING)
})

it('adds no licences to an archive of nothing but the invented land', () => {
  expect(write([named(siteFile())]).files.map(({ name }) => name)).not.toContain(LICENCES)
})

it('checks a notice by its size and hash, and keeps it out of the page', async () => {
  const listed = write([...place(), extract])
  const tar = readFileSync(join(folder, 'isle.tar'))
  expect(checkArchive(tar, listed)).toHaveLength(5)
  const wrong = { ...listed, files: listed.files.map((file) => (file.name === LICENCES ? { ...file, sha256: '0'.repeat(64) } : file)) }
  expect(() => checkArchive(tar, wrong)).toThrow(`"${LICENCES}" is not the file that was listed`)
  const to = join(folder, 'maps')
  await bring({ lock: lockNow(), from: folder, to })
  expect(readdirSync(to).sort()).toEqual(place().map(({ name }) => name).sort())
})

it('lets each archive have a LICENCES.txt, but no map pass as a notice, and no other kind', () => {
  write([...place(), extract])
  write([named(mapFile({ level: 2, sources: ['terrain-tiles'] }))], { name: 'reef.tar' })
  expect(() => checkLock(lockNow())).not.toThrow()
  const spoil = (change) => {
    const lock = lockNow()
    change(lock.archives[0].files)
    return () => checkLock(lock)
  }
  expect(spoil((files) => { files[0].kind = 'notice' })).toThrow('cannot be a notice')
  expect(spoil((files) => { files[0].kind = 'other' })).toThrow('unknown kind')
  expect(spoil((files) => { files.push(files.at(-1)) })).toThrow('listed twice')
  expect(spoil((files) => { delete files.at(-1).kind })).toThrow('does not hold its hash')
})

it('lets no archive be published without its licences and the OpenStreetMap data behind it', () => {
  write([...place(), extract])
  const publish = (without) => {
    const lock = lockNow()
    lock.archives[0].address = 'https://github.com/x/y'
    lock.archives[0].files = lock.archives[0].files.filter(({ name }) => name !== without)
    return () => checkLock(lock)
  }
  expect(publish()).not.toThrow()
  expect(publish(LICENCES)).toThrow('without LICENCES.txt')
  expect(publish('isle-openstreetmap.json')).toThrow('without the OpenStreetMap data')
})

it('wants an extract behind every place, and says in the licences which one is behind which', () => {
  const reef = [named(mapFile({ id: 'reef-6', level: 6, sources: ['openstreetmap'] })), named(mapFile({ id: 'reef-6', level: 6, detail: 'light', sources: ['openstreetmap'] }))]
  const publish = (...files) => {
    write(files, { name: `isles-${files.length}.tar`, instead: 'isles-6.tar' })
    const lock = lockNow()
    lock.archives[0].address = 'https://github.com/x/y'
    return lock
  }
  expect(() => checkLock(publish(...place(), ...reef, extract))).toThrow('without the OpenStreetMap data behind reef-6')
  const other = extractFile('reef', mergeExtracts([answer('2026-12-30', way(3))]), drawnFromMap(reef))
  const lock = publish(...place(), ...reef, extract, other)
  expect(() => checkLock(lock)).not.toThrow()
  const text = readTar(readFileSync(join(folder, 'isles-7.tar'))).find(({ name }) => name === LICENCES).bytes.toString()
  expect(text).toContain('isle-openstreetmap.json: all of it. It is the whole extract that isle-1 and isle were made from.')
  expect(text).toContain('reef-openstreetmap.json: all of it. It is the whole extract that reef-6 was made from.')
})

it('refuses an archive whose licences are not the words of today, though its hashes are right', () => {
  const listed = write([...place(), extract])
  const files = readTar(readFileSync(join(folder, 'isle.tar')))
  const again = (change) => {
    const now = files.flatMap((file) => change(file) ?? [])
    const tar = writeTar(now)
    const about = now.map(({ name, bytes }) => ({ ...listed.files.find((each) => each.name === name), bytes: bytes.length, sha256: hashOf(bytes) }))
    return () => checkArchive(tar, { ...listed, bytes: tar.length, sha256: hashOf(tar), files: about })
  }
  expect(again((file) => file)).not.toThrow()
  const old = (bytes) => Buffer.from(bytes.toString().replace(APPROVED['sentinel-2-2017'].wording, 'Sentinel-2 cloudless by EOX'))
  expect(again((file) => (file.name === LICENCES ? { ...file, bytes: old(file.bytes) } : file))).toThrow('does not say what it should by now')
  expect(again((file) => (file.name === LICENCES ? null : file))).toThrow('does not say what it should by now')
})

it('leads from a file of the page to the archive with its OpenStreetMap data, once that is published', () => {
  write([...place(), extract])
  const lock = lockNow()
  const [world, map, site] = place().map(({ name }) => name)
  expect(extractOf(site, lock)).toBeUndefined()
  lock.archives[0].address = 'https://github.com/x/y'
  expect([world, map, site].map((name) => extractOf(name, lock))).toEqual([undefined, 'https://github.com/x/y', 'https://github.com/x/y'])
})

it('says on the site where the OpenStreetMap data is, once it is published', () => {
  write([...place(), extract])
  const lock = lockNow()
  lock.archives[0].address = 'https://github.com/x/y'
  expect(mapNotices(lock).join()).toMatch(/OpenStreetMap data behind them is in https:\/\/github\.com\/x\/y[^]*None of these/)
})

it('names the licence and the layers it covers in the file of a place, and refuses a place without', () => {
  const [file] = [mixedSite()].map(named)
  expect(open(file.bytes).told.licence).toMatchObject({ terms: ODBL, layers: ['osm', 'survey'] })
  expect(() => checkFile(file)).not.toThrow()
  expect(open(siteFile()).told).not.toHaveProperty('licence')
  expect(() => checkFile(named(bare(file.bytes)))).toThrow('does not carry the licence')
  const { licence } = open(file.bytes).told
  expect(() => checkFile(named(bare(file.bytes, licence)))).not.toThrow()
  for (const wrong of [{ wording: 'OpenStreetMap' }, { layers: ['osm'] }]) expect(() => checkFile(named(bare(file.bytes, { ...licence, ...wrong })))).toThrow('does not carry the licence')
})

/** The same file with another licence in its description, or with none, as it was made before places carried one. */
function bare(file, licence) {
  const { told } = open(file)
  const from = 8 + file.readUInt32LE(4)
  const text = Buffer.from(JSON.stringify({ ...told, licence }))
  const start = Buffer.from(file.subarray(0, 8))
  start.writeUInt32LE(text.length, 4)
  return Buffer.concat([start, text, file.subarray(from)])
}

it('puts the answers of OpenStreetMap together, each thing once, and does not mix two that disagree', () => {
  const both = mergeExtracts([answer('2026-12-29', way(1, { tags: { a: 'b' } }), way(2)), answer('2026-12-30', way(2), { type: 'relation', id: 1 })])
  expect(both).toMatchObject({ terms: ODBL, wording: APPROVED.openstreetmap.wording, taken: ['2026-12-29', '2026-12-30'], elements: [way(1, { tags: { a: 'b' } }), way(2), { type: 'relation', id: 1 }] })
  expect(() => mergeExtracts([answer('a', way(1)), answer('b', way(1, { tags: {} }))])).toThrow('disagree about way 1')
})

it('puts licences in an older archive without changing a map, or the data of a place', async () => {
  const [world, map, site] = place()
  const old = [world, map, named(bare(site.bytes))]
  const files = await again([...old, { name: LICENCES, bytes: Buffer.from('old') }])
  expect(files.slice(0, 2)).toEqual([world, map])
  expect(files[2]).toEqual(site)
  expect(sameMaps(old, files)).toHaveLength(2)
  expect(Buffer.from(open(await relicensed(old[2].bytes)).part.get('osm'))).toEqual(Buffer.from(open(old[2].bytes).part.get('osm')))
})

it('notices a map that is changed, missing or new', () => {
  const files = place()
  const changed = Buffer.from(files[0].bytes)
  changed[changed.length - 1] ^= 1
  expect(() => sameMaps(files, [{ ...files[0], bytes: changed }, files[1]])).toThrow('is not as it was')
  expect(() => sameMaps(files, files.slice(1))).toThrow('There were 2 maps, and now there are 1')
  expect(() => sameMaps(files, [...files, named(mapFile({ level: 3 }))])).toThrow('now there are 3')
})

it('never writes over another archive, and lets a new one take the place of an old one in the list', () => {
  write(place())
  expect(() => write([...place(), extract])).toThrow('There is another "isle.tar" already')
  write([...place(), extract], { name: 'isle-2.tar', instead: 'isle.tar' })
  expect(lockNow().archives.map(({ name }) => name)).toEqual(['isle-2.tar'])
  expect(readdirSync(folder)).toContain('isle.tar')
})

it('refuses two names that Windows takes for one', () => {
  const bytes = Buffer.from('x')
  expect(() => readTar(writeTar([{ name: 'LICENCES.txt', bytes }, { name: 'licences.txt', bytes }]))).toThrow('twice')
})
