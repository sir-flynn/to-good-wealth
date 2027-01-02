import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { NO_BACKING } from '../../src/world/credits/words.ts'
import { open } from '../../src/world/maps/pack.ts'
import { checkArchive, checkFile, checkLock, hashOf } from './check.mjs'
import { checkExtract, extractFile, mergeExtracts, reworded } from './extract.mjs'
import { bring } from './fetch.mjs'
import { mapFile, siteFile } from './fixtures.mjs'
import { LICENCES, drawnFromMap, extractOf, isNotice, licencesFile, mapNotices } from './notices.mjs'
import { named, packSite, writeArchive } from './pack.mjs'
import { again, relicensed, renew, sameMaps } from './relicence.mjs'
import { APPROVED } from './sources.mjs'
import { readTar, writeTar } from './tar.mjs'

const RELEASE = 'https://github.com/sir-flynn/to-good-wealth/releases/download/world-1/'
const PUBLISHED = `${RELEASE}isle.tar`
const ODBL = APPROVED.openstreetmap.terms
const answer = (day, ...elements) => ({ osm3s: { timestamp_osm_base: day }, elements })
const way = (id, more) => ({ type: 'way', id, geometry: [{ lat: 1, lon: id }, { lat: 1, lon: id + 0.001 }], ...more })
const anywhere = { clear: () => true }
const extract = extractFile('isle', mergeExtracts([answer('2026-12-29', way(1), way(2))]), ['isle-1', 'isle'], anywhere)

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
    lock.archives[0].address = PUBLISHED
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
    lock.archives[0].address = `${RELEASE}${lock.archives[0].name}`
    return lock
  }
  expect(() => checkLock(publish(...place(), ...reef, extract))).toThrow('without the OpenStreetMap data behind reef-6')
  const other = extractFile('reef', mergeExtracts([answer('2026-12-30', way(3))]), drawnFromMap(reef), anywhere)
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
  lock.archives[0].address = PUBLISHED
  expect([world, map, site].map((name) => extractOf(name, lock))).toEqual([undefined, PUBLISHED, PUBLISHED])
})

it('says on the site where the OpenStreetMap data is, once it is published', () => {
  write([...place(), extract])
  const lock = lockNow()
  lock.archives[0].address = PUBLISHED
  expect(mapNotices(lock).join()).toMatch(/OpenStreetMap data behind them is in https:\/\/github\.com\/sir-flynn\/\S+\/isle\.tar[^]*None of these/)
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

/** An archive with one file changed and every hash put right again, as a tool with a fault in it would make one. */
function remade(listed, name, change) {
  const files = readTar(readFileSync(join(folder, listed.name))).map((file) => (file.name === name ? { ...file, bytes: change(file.bytes) } : file))
  const others = files.filter((file) => file.name !== LICENCES).map((file) => ({ ...listed.files.find((each) => each.name === file.name), bytes: file.bytes }))
  const now = [...others, licencesFile(others)]
  const tar = writeTar(now)
  return () => checkArchive(tar, { ...listed, bytes: tar.length, sha256: hashOf(tar), files: now.map((file) => ({ ...file, bytes: file.bytes.length, sha256: hashOf(file.bytes) })) })
}

it('opens the data from OpenStreetMap in an archive, and refuses it if it is empty, something else or has old words in it', () => {
  const listed = write([...place(), extract])
  const spoil = (change) => remade(listed, extract.name, (bytes) => Buffer.from(JSON.stringify(change(JSON.parse(bytes)))))
  expect(spoil((all) => all)).not.toThrow()
  for (const nothing of [{}, null, [], { elements: [] }]) expect(spoil(() => nothing)).toThrow('does not hold data from OpenStreetMap')
  expect(spoil((all) => ({ ...all, elements: [{ type: 'Feature', id: 1 }] }))).toThrow('does not hold data from OpenStreetMap')
  for (const field of ['licence', 'terms', 'wording', 'address']) expect(spoil((all) => ({ ...all, [field]: 'old' })), field).toThrow('as it should by now')
  expect(() => checkExtract({ name: 'a-openstreetmap.json', bytes: Buffer.from('<html>') })).toThrow('cannot be read')
})

it('lets an extract claim only what is in its archive and was drawn from OpenStreetMap', () => {
  const claim = (...covers) => () => write([...place(), { ...extract, covers }], { name: 'claim.tar' })
  expect(claim('isle-1', 'isle', 'typo-9')).toThrow('behind "typo-9"')
  expect(claim('isle-1', 'isle', 'world')).toThrow('behind "world"')
  expect(claim()).toThrow('does not say which maps')
})

it('takes nothing for a notice but the licences and the data from OpenStreetMap', () => {
  for (const name of ['notes.txt', 'places.json', 'openstreetmap.json']) expect(() => isNotice({ name, kind: 'notice' }), name).toThrow('cannot be a notice')
})

it('leaves what is near a private home out of the data, says so, and has to be told where that is', () => {
  const home = { type: 'relation', id: 9, members: [{ geometry: [{ lat: 1, lon: 1 }] }, { geometry: [{ lat: 5, lon: 5 }] }] } // touches it with one corner
  const all = mergeExtracts([answer('2026-12-29', way(1), home, { type: 'node', id: 3, lat: 5, lon: 5 })])
  expect(() => extractFile('isle', all, ['isle'])).toThrow('clear of private homes')
  const file = extractFile('isle', all, ['isle-1', 'isle'], { clear: (lat, lng) => lat < 4 && lng < 4 })
  const offered = JSON.parse(file.bytes)
  expect(offered.elements).toEqual([way(1)])
  expect(offered.changes).toContain('near a private home was left out')
  expect(licencesFile([...place(), file]).bytes.toString()).toContain('less what lies near a private home')
  expect(() => extractFile('isle', { elements: [{ type: 'way', id: 4, nodes: [1] }] }, ['isle'], anywhere)).toThrow('way 4 does not say where')
  // both ends of the road are far from the home that it passes
  const passes = { ...anywhere, clearLine: (line) => !(line[0][1] < 2.0005 && line.at(-1)[1] > 2.0005) }
  expect(JSON.parse(extractFile('isle', mergeExtracts([answer('2026-12-29', way(1), way(2))]), ['isle'], passes).bytes)).toMatchObject({ elements: [way(1)], leftOut: true })
})

it('makes an archive of two places again with the words of today, each extract still behind its own place, on the days they were read', async () => {
  const reef = named(mapFile({ id: 'reef-6', level: 6, sources: ['openstreetmap'] }))
  const old = (file) => ({ ...file, bytes: Buffer.from(file.bytes.toString().replaceAll(APPROVED.openstreetmap.wording, 'OpenStreetMap')) })
  const other = extractFile('reef', mergeExtracts([answer('2026-12-30', way(3))]), ['reef-6'], anywhere)
  write([...place(), reef, old(extract), old(other)], { read: { all: '2026-12-31', openstreetmap: '2026-12-29' } })
  const { entry, same } = await renew({ from: join(folder, 'isle.tar'), to: join(folder, 'isle-2.tar'), lockPath })
  expect(same).toHaveLength(3)
  expect(entry.files.filter(({ covers }) => covers).map(({ name, covers }) => [name, covers])).toEqual([[extract.name, extract.covers], [other.name, other.covers]])
  const files = checkArchive(readFileSync(join(folder, 'isle-2.tar')), entry)
  for (const each of [extract, other]) expect(files.find(({ name }) => name === each.name).bytes).toEqual(each.bytes)
  const lock = lockNow()
  expect(lock.archives.map(({ name }) => name)).toEqual(['isle-2.tar'])
  expect(lock.sources).toMatchObject({ openstreetmap: { read: '2026-12-29' }, 'sentinel-2-2017': { read: '2026-12-31' } })
})

it('makes an archive again that has nothing from OpenStreetMap, but not one that is not in the list', async () => {
  write([named(mapFile({ sources: ['terrain-tiles'] }))])
  const from = join(folder, 'isle.tar')
  expect((await renew({ from, to: join(folder, 'isle-2.tar'), lockPath })).entry.files.map(({ name }) => name)).toContain(LICENCES)
  await expect(renew({ from, to: join(folder, 'isle-3.tar'), lockPath })).rejects.toThrow('not the archive in the list')
})

// If this has to change, every archive that has been published is refused until it is made again under a new name and published: see relicence.mjs.
it('writes LICENCES.txt exactly like this', () => {
  const files = [named(mapFile({ sources: ['openstreetmap', 'natural-earth'] })), { ...extract, covers: ['isle-1'] }]
  expect(licencesFile(files).bytes.toString()).toBe(`The maps in this archive were made for the game To Good Wealth from other people's work. Pictures and heights were cropped, resampled
and recoloured. Each source has a licence of its own, and asks for these words.

Natural Earth coastlines, 1:10m
Coasts: Made with Natural Earth
Public domain: https://www.naturalearthdata.com/about/terms-of-use/
https://www.naturalearthdata.com

OpenStreetMap
Map data © OpenStreetMap contributors, available under the Open Database License (ODbL)
Open Database Licence 1.0: https://opendatacommons.org/licenses/odbl/1-0/
https://www.openstreetmap.org/copyright

You may have these, change them and pass them on under the Open Database Licence 1.0, https://opendatacommons.org/licenses/odbl/1-0/:

- isle-openstreetmap.json: all of it. It is the whole extract that the maps and places were made from.

The database in each of these layers is offered under that licence. Material in it from ESA WorldCover and the High Resolution Canopy Height Maps also stays under CC BY 4.0, and material from Open Government Licence sources also stays under that licence. Keep their credits. CC BY 4.0 does not allow a technical lock on its material.

The nearest pictures, and the heights in the same files, contain information from OpenStreetMap, which is made available under the Open Database Licence. The data behind them is in the files ending in -openstreetmap.json.

None of these organisations has approved or sponsors this game.

No key or lock is used on any file. How to read them: https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md
`)
})

it('keeps what people wrote in OpenStreetMap about houses out of an old extract, and leaves one that has none of it as it was', () => {
  const at = { type: 'node', id: 1, lat: 1, lon: 2 }
  const old = Buffer.from(JSON.stringify({ changes: 'Several answers were put together, each thing once. Nothing else was changed.', elements: [{ ...at, tags: { building: 'house', 'addr:housename': 'Dunroamin', email: 'somebody@example.com' } }, { ...at, id: 2 }] }))
  const now = reworded(old)
  expect(JSON.parse(now).elements).toEqual([{ ...at, tags: { building: 'house' } }, { ...at, id: 2 }])
  expect(now.toString()).not.toMatch(/Dunroamin|somebody/)
  expect(JSON.parse(now).changes).toMatch(/^Several.*no names, addresses or notes\.$/)
  expect(reworded(now).equals(now)).toBe(true)
})
