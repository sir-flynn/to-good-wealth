import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, expect, it } from 'vitest'
import { readLock } from '../check.mjs'
import { mapFile, siteFile } from '../fixtures.mjs'
import { creditFaults } from './faults.mjs'
import { outlinedFor } from './gather.mjs'
import { isBare } from './homes.mjs'
import { mapsFor, readAllowed, readHidden, readSites, strangeAllowed, toldOfHidden } from './list.mjs'
import { mapJob, siteJob } from './made.mjs'
import { bringLarge, get } from './net.mjs'
import { readExtract } from './pbf.mjs'
import { shelfIn, spotOf } from './shelf.mjs'
import { checked } from './tiles.mjs'
import { PLACE, weightFaults } from './weigh.mjs'
import { folderFor } from './where-to.mjs'

const work = mkdtempSync(join(tmpdir(), 'tgw-baker-'))
afterAll(() => rmSync(work, { recursive: true, force: true }))
const HERE = fileURLToPath(new URL('.', import.meta.url))

it('does work again for a map that has moved, and will not make one from what was gathered for another spot', async () => {
  const shelf = shelfIn(join(work, 'shelf'))
  const map = { lat: 1, lng: 2, half: 3125 }
  let done = 0
  const read = (spot, still) => shelf.of('isle-6', spotOf(spot), { still }).numbers('cover', Uint8Array, async () => Uint8Array.of(++done))
  expect([...await read(map), ...await read(map), ...await read(map, true)]).toEqual([1, 1, 1])
  const moved = { ...map, lat: 1.01 }
  await expect(read(moved, true)).rejects.toThrow('another spot')
  expect([...await read(moved), ...await read(moved, true)]).toEqual([2, 2])
  await expect(shelf.of('isle-6', spotOf(moved), { still: true }).words('surveys')).rejects.toThrow('not gathered yet')
  expect(await shelf.of('isle-6', '').numbers('none', Uint8Array, async () => null)).toBe(null)
  expect(await shelf.of('isle-6', '').numbers('none', Uint8Array)).toBe(null)
})

it('writes only outside a repository, or where git looks away', () => {
  expect(() => folderFor(HERE)).toThrow('never go into git')
  expect(() => folderFor(join(HERE, 'not-there-yet'))).toThrow('never go into git')
  const frontend = fileURLToPath(new URL('../../..', import.meta.url))
  expect(folderFor(join(frontend, '.world-places'))).toContain('.world-places')
  expect(folderFor(work)).toBe(work)
})

it('stops at a private list that is not there or is empty', () => {
  expect(readHidden()).toEqual([])
  expect(() => readHidden(join(work, 'mistyped.txt'))).toThrow('not where you say')
  const path = join(work, 'private.txt')
  writeFileSync(path, '\n \n')
  expect(() => readHidden(path)).toThrow('empty')
  writeFileSync(path, 'The Inn\nA House, 1.5, -2.5\n')
  expect(readHidden(path)).toMatchObject([{ name: 'The Inn' }, { name: 'A House', lat: 1.5, lng: -2.5 }])
  expect(toldOfHidden(readHidden(path))).toBe('The private list has 2 entries, and 1 of them say where they are. The other 1 are only looked for by name: a place beside one is not noticed.')
  expect(toldOfHidden([{ name: 'A House', lat: 1.5, lng: -2.5 }])).not.toContain('other')
  // what it allows by its id is no entry, and alone it is no list
  writeFileSync(path, 'The Inn\nallowed: mill-house\n')
  expect([readHidden(path), [...readAllowed(path)]]).toMatchObject([[{ name: 'The Inn' }], ['mill-house']])
  writeFileSync(path, 'allowed: mill-house\n')
  expect(() => readHidden(path)).toThrow('empty')
  expect(readAllowed().size).toBe(0)
})

it('reads what the private list allows in any case, and tells of what belongs to no dream by the number of its line alone', () => {
  const path = join(work, 'allowing.txt')
  const known = [{ id: 'mill-house', kind: 'dreams' }, { id: 'corner-inn', kind: 'places' }]
  writeFileSync(path, '\ufeffThe Inn\r\n\r\nAllowed: mill-house\r\nALLOWED:mill-house\r\n  aLLowed:   mill-hose\r\n\r\nallowed: corner-inn\r\nAllowed:\r\n')
  expect(readHidden(path)).toMatchObject([{ name: 'The Inn' }])
  expect(readAllowed(path).has('mill-house')).toBe(true)
  expect(strangeAllowed(path, known)).toEqual([5, 7, 8])
  expect(strangeAllowed(undefined, known)).toEqual([])
  writeFileSync(path, 'Allowed: mill-house\n')
  expect(() => readHidden(path)).toThrow('empty')
  // the lines are counted as somebody who opens the file counts them
  writeFileSync(path, 'The Inn\n\n\nDunroamin, 1.5 -2.5\n')
  expect(() => readHidden(path)).toThrow(/^Line 4 /)
  writeFileSync(path, 'Old Mossgrove\n\nAllowed: quillfeather\n')
  const { stdout, stderr } = bake('check', '--to', work, '--hidden', path)
  expect(stdout + stderr).toContain('Line 3 of the private list allows an id that belongs to no dream')
  expect(stdout + stderr).not.toMatch(/quillfeather|mossgrove/i)
})

it('stops at a position on the private list that it cannot read, and says only which line', () => {
  const path = join(work, 'misplaced.txt')
  for (const wrong of ['1.5 -2.5', '1.5, -2.5 W', '1.5, -2.5, 9', '1,5; -2,5', '1.5', '91.5, 2.5', '1.5.5, 2.5']) {
    writeFileSync(path, `The Inn\nDunroamin, ${wrong}\n`)
    expect(() => readHidden(path), wrong).toThrow(/^Line 2 of the private list has a position that cannot be read/)
  }
  writeFileSync(path, ' , 1.5, -2.5\n')
  expect(() => readHidden(path)).toThrow('Line 1')
  writeFileSync(path, 'The Inn, 12 High Street\nNo. 5\n')
  expect(readHidden(path)).toHaveLength(2)
})

const bake = (...words) => spawnSync(process.execPath, [join(HERE, 'bake.mjs'), ...words], { encoding: 'utf8' })
it('makes no archive until it is told of the private list, or that there is none', () => {
  expect(bake('archive', '--to', work).stderr).toContain('--no-hidden-list')
  expect(bake('archive', '--to', work, '--hidden', join(work, 'mistyped.txt')).stderr).toContain('not where you say')
  const names = join(work, 'names.txt')
  writeFileSync(names, 'Dunroamin Towers\n')
  expect(bake('archive', '--to', work, '--hidden', names, 'seven-wonders').stderr).toContain('No entry of the private list says where it is')
  for (const list of [['--hidden', names, '--names-only'], ['--no-hidden-list']]) expect(bake('archive', '--to', work, ...list, 'seven-wonders').stderr).toContain('is not made yet')
  expect(bake('archive', '--to', work, '--no-hidden-list', '--standing', work, 'vegas-modest').stderr).toContain('name the private file of where they really are')
})

it('puts nothing in an archive that was made from anything else than would be used now', async () => {
  const folder = join(work, 'finished')
  const shelf = shelfIn(folder)
  const { sites, maps } = readSites()
  const site = sites.find(({ id }) => id === 'seven-wonders')
  const six = mapsFor(site, maps)
  const sources = ['heights-usgs', 'sentinel-2-2016', 'black-marble', 'worldcover', 'openstreetmap']
  const few = async () => Uint8Array.of(1, 2)
  for (const map of six) {
    const here = shelf.of(map.id, spotOf(map))
    for (const name of ['colour-marble', 'colour-sentinel2016', 'colour-sentinel2017', 'lights', 'cover', 'canopy']) await here.numbers(name, Uint8Array, few)
    await here.numbers('height', Float32Array, async () => Float32Array.of(1))
    await here.words('surveys', () => ['heights-usgs'])
  }
  await shelf.of(six[5].id, outlinedFor(six[5], [site])).words('osm', () => ({ things: [] }))
  await shelf.of(site.id, spotOf(site)).numbers('crowns', Uint8Array, few)
  const about = { shelf, sites: [site], homes: sites.filter(isBare), estates: sites.filter(({ estate }) => estate) }
  const finish = async (marked) => {
    let up = null
    for (const map of six) {
      const { mark } = await mapJob(map, { ...about, up })
      const [fine, light] = ['fine', 'light'].map((detail) => mapFile({ ...map, detail, sources }))
      for (const file of [fine, light]) shelf.finish(file, marked && mark)
      up = fine
    }
    shelf.finish(siteFile({ id: site.id, sources }), marked && (await siteJob(site, { ...about, six })).mark)
  }
  const told = () => bake('archive', '--to', folder, '--no-hidden-list', site.id).stderr
  await finish(false)
  expect(told().match(/\S+ was made before something changed/g)).toHaveLength(13)
  await finish(true)
  expect(told()).not.toContain('was made before')
  expect(told()).toContain('jordan') // it comes as far as asking which download that was
  await shelf.of(six[4].id, '').numbers('cover', Uint8Array, async () => Uint8Array.of(3)) // gathered anew
  await shelf.of(six[4].id, spotOf(six[4])).numbers('cover', Uint8Array, async () => Uint8Array.of(3))
  expect(told().match(/\S+ was made before/g).map((line) => line.split(' ')[0])).toEqual([`${six[4].id}-fine`, `${six[4].id}-light`, `${site.id}-site`])
}, 60_000)

it('says at once which places need maps that were made elsewhere', () => {
  const { status, stderr } = bake('ready', 'fairway-tour', 'seven-wonders')
  expect(status).toBe(1)
  expect(stderr).toContain('fairway-tour lies in gleneagles-1')
  expect(stderr).not.toContain('seven-wonders')
  expect(bake('ready', 'seven-wonders').status).toBe(0)
})

it('takes only the names of places from whoever starts it on GitHub', () => {
  const [, pattern] = /=~ (\S.*) \]\]/.exec(readFileSync(new URL('../../../../.github/workflows/bake.yml', import.meta.url), 'utf8'))
  const fits = new RegExp(pattern.replaceAll('\\ ', ' '))
  expect(['seven-wonders', 'top-table island-escape'].every((words) => fits.test(words))).toBe(true)
  expect(['--again', 'seven-wonders --to', '-x', '', 'a;b', '$(id)'].some((words) => fits.test(words))).toBe(false)
})

it('stops at an extract that is cut short, instead of reading on for ever', () => {
  const path = join(work, 'short.osm.pbf')
  for (const bytes of [[0, 0, 0, 1, 0xff], [0, 0, 0, 9, 1], [0, 0], [0, 0, 0, 2, 0x0a, 0x09]]) {
    writeFileSync(path, Uint8Array.from(bytes))
    expect(() => readExtract(path, [])).toThrow('cut short')
  }
  writeFileSync(path, '')
  expect(readExtract(path, []).elements).toEqual([])
})

it('gives up on a large file that stops coming, and keeps a sum of its own for one that is whole', async () => {
  const url = 'https://download.geofabrik.de/x'
  const stuck = async () => new Response(new ReadableStream({ start: (stream) => stream.enqueue(Uint8Array.of(1)) }))
  await expect(bringLarge(url, join(work, 'stuck'), { ask: stuck, most: 9, stall: 20 })).rejects.toThrow('stopped coming')
  const ask = async (to) => new Response(String(to).endsWith('.md5') ? '900150983cd24fb0d6963f7d28e17f72  x' : 'abc')
  expect(await bringLarge(url, join(work, 'whole'), { ask, most: 9 })).toEqual({ from: url, sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' })
  expect(readFileSync(join(work, 'whole'), 'utf8')).toBe('abc')
}, 15_000)

it('asks for nothing that may not be used, first or after being sent on', async () => {
  const asked = []
  const sending = (location) => async (url) => (asked.push(url.href), new Response('', { status: 302, headers: { location } }))
  const layer = (name) => `https://tiles.maps.eox.at/wmts/1.0.0/${name}_3857/default/GoogleMapsCompatible/1/0/0.jpg`
  await expect(get(layer('s2cloudless-2020'), { ask: sending('/') })).rejects.toThrow('not one of EOX')
  await expect(get('https://s3.amazonaws.com/survey/a.laz', { ask: sending('/') })).rejects.toThrow('point cloud')
  await expect(bringLarge('https://download.geofabrik.de/a.laz', join(work, 'cloud'), { ask: sending('/'), most: 9 })).rejects.toThrow('point cloud')
  expect(asked).toEqual([])
  await expect(bringLarge('https://download.geofabrik.de/x', join(work, 'cloud'), { ask: sending('/y/a.laz'), most: 9 })).rejects.toThrow('point cloud')
  await expect(bringLarge('https://tiles.maps.eox.at/wmts/?layer=s2cloudless-2017_3857', join(work, 'cloud'), { ask: sending(layer('s2cloudless-2020')), most: 9 })).rejects.toThrow('not one of EOX')
  expect(asked).toEqual(['https://download.geofabrik.de/x', 'https://tiles.maps.eox.at/wmts/?layer=s2cloudless-2017_3857'])
  expect(String(await get(layer('s2cloudless-2017'), { ask: async () => new Response('tile') }))).toBe('tile')
})

it('takes a part of a file only from a server that says it is a part', async () => {
  const options = { headers: { Range: 'bytes=0-1' }, wait: 0 }
  await expect(get('https://s3.amazonaws.com/x', { ...options, ask: async () => new Response('whole') })).rejects.toThrow('part asked for')
  expect(String(await get('https://s3.amazonaws.com/x', { ...options, ask: async () => new Response('wh', { status: 206 }) }))).toBe('wh')
})

it('turns away a tile that is not the sort of picture it should be, before anything reads it', async () => {
  const drawing = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>')
  await expect(checked(drawing, { ext: 'jpg', size: 256 }, 'a tile')).rejects.toThrow('is not a jpg')
  await expect(checked(drawing, { ext: 'png', size: 256 }, 'a tile')).rejects.toThrow('is not a png')
})

it('misses each credit that a finished map or place cannot do without', () => {
  const map = { kind: 'map', id: 'isle-6', level: 6, sources: ['sentinel-2-2016', 'black-marble', 'heights-usgs', 'worldcover', 'openstreetmap'], parts: [] }
  expect(creditFaults(map)).toEqual([])
  for (const gone of map.sources) expect(creditFaults({ ...map, sources: map.sources.filter((source) => source !== gone) })).toHaveLength(1)
  expect(creditFaults({ ...map, sources: map.sources.slice(0, 4) }, { plain: true })).toEqual([])
  const site = { kind: 'site', id: 'isle', sources: ['heights-usgs', 'worldcover'], parts: [{ name: 'survey' }] }
  expect(creditFaults(site)).toEqual([])
  expect(creditFaults({ ...site, parts: [{ name: 'survey' }, { name: 'osm' }] }).join()).toContain('outlines')
})

it('stops at a place that is more to download than any may be', () => {
  const six = [1, 2, 3, 4, 5, 6].map((level) => ({ id: `isle-${level}` }))
  expect(weightFaults({ id: 'isle' }, six, () => Math.floor(PLACE.light / 7))).toEqual([])
  expect(weightFaults({ id: 'isle' }, six, (name) => (name.endsWith('fine') ? 1_700_000 : 1)).join()).toContain('isle takes 10.2 MB in fine maps')
})

it('sets that limit just above the heaviest place there is, so that none grows unnoticed', () => {
  const sizes = new Map(readLock().archives.flatMap(({ files }) => files).map(({ name, bytes }) => [name.replace(/-[0-9a-f]{16}\.bin$/, ''), bytes]))
  const { sites, maps } = readSites()
  for (const [detail, most] of Object.entries(PLACE)) {
    const weights = sites.map((site) => mapsFor(site, maps).reduce((sum, { id }) => sum + sizes.get(`${id}-${detail}`), sizes.get(`${site.id}-site`)))
    expect(Math.max(...weights)).toBeLessThanOrEqual(most)
    expect(most).toBeLessThan(Math.max(...weights) * 1.04)
  }
})
