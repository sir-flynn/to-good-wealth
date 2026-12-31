import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, expect, it } from 'vitest'
import { creditFaults } from './faults.mjs'
import { readHidden } from './list.mjs'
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
})

const bake = (...words) => spawnSync(process.execPath, [join(HERE, 'bake.mjs'), ...words], { encoding: 'utf8' })
it('makes no archive until it is told of the private list, or that there is none', () => {
  expect(bake('archive', '--to', work).stderr).toContain('--no-hidden-list')
  expect(bake('archive', '--to', work, '--hidden', join(work, 'mistyped.txt')).stderr).toContain('not where you say')
  expect(bake('archive', '--to', work, '--no-hidden-list', 'seven-wonders').stderr).toContain('is not made yet')
})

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
  expect(weightFaults({ id: 'isle' }, six, (name) => (name.endsWith('fine') ? PLACE.fine / 5 : 1)).join()).toContain('isle takes 8.5 MB in fine maps')
})
