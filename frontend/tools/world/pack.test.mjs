import { expect, it } from 'vitest'
import { describe as describeFile, inflate, open, pictureSize, readHeights } from '../../src/world/maps/pack.ts'
import { joinLayers } from '../../src/world/maps/site.ts'
import { mapFile, picture, siteFile } from './fixtures.mjs'
import { layersOf } from './gleneagles.mjs'
import { packHeights, packMap, packSite } from './pack.mjs'

/** Lowest and middle ground, ridge, eaves, and 0 for a height that is not a guess. */
const MEASURED = [-1, 0, 8.25, 4.5, 0]

/** Changes what a file says of itself, leaving its parts as they were. */
function retold(file, change) {
  const { told, from } = describeFile(file)
  const text = Buffer.from(JSON.stringify(change(structuredClone(told))))
  const start = Buffer.from(file.subarray(0, 8))
  start.writeUInt32LE(text.length, 4)
  return Buffer.concat([start, text, file.subarray(from)])
}

it('gives back the heights that were packed, below the sea as well as above it', async () => {
  const metres = Float32Array.from({ length: 12 }, (_, i) => [-400, 0, 3.5, 8848][i % 4] + i * 0.5)
  const { grid: [width, height], step, content } = packHeights(metres, [4, 3], 0.5)
  expect([...readHeights(await inflate(content, 24), { width, height, step })]).toEqual([...metres])
})

it('gives back folded heights too, the least and the greatest there can be among them, and packs rough country smaller', async () => {
  const [width, height] = [64, 48]
  const rough = Float32Array.from({ length: width * height }, (_, i) => 100 + ((i * 7919) % 23) - 11)
  const wild = Float32Array.from(rough, (value, i) => (i % 50 === 0 ? [-32768, 32767][(i / 50) % 2] : -value))
  for (const metres of [rough, wild]) {
    const { step, folded, content } = packHeights(metres, [width, height], 1, { folded: true })
    expect([...readHeights(await inflate(content, metres.length * 2), { width, height, step, folded })]).toEqual([...metres])
  }
  const [plain, less] = [false, true].map((folded) => packHeights(rough, [width, height], 1, { folded }).content.length)
  expect(less).toBeLessThan(plain * 0.9)
})

it('tells a page that cannot read folded heights that the file is of another version', () => {
  const land = packHeights(new Float32Array(16).fill(100), [4, 4], 0.5, { folded: true })
  const file = packMap({ id: 'isle-1', detail: 'fine', level: 1, half: 1000, lat: 1, lng: 2, turn: 0, steep: 5, span: 4, sources: ['invented'], pictures: Object.fromEntries(['colour', 'water', 'lights', 'relief'].map((name) => [name, picture(64, 64)])), land })
  expect(open(file).told).toMatchObject({ version: 2, parts: [{}, {}, {}, {}, { name: 'land', folded: true }] })
  expect(() => open(retold(file, (told) => ({ ...told, version: 1 })))).toThrow('another version')
})

it('opens a map and finds every part of it', () => {
  const { told, part } = open(mapFile())
  expect(told).toMatchObject({ kind: 'map', id: 'isle-1', half: 1000, sources: ['invented'] })
  expect([...part.keys()]).toEqual(['colour', 'water', 'lights', 'relief', 'land'])
  expect(pictureSize(part.get('relief'))).toEqual({ width: 64, height: 64 })
})

it('refuses a file that is cut short, too long, of another kind or of another version', () => {
  const file = mapFile()
  expect(() => open(file.subarray(0, -1))).toThrow('size is not what it says')
  expect(() => open(Buffer.concat([file, Buffer.from('x')]))).toThrow('size is not what it says')
  expect(() => open(Buffer.from('GIF89a and more'))).toThrow('does not begin as one')
  expect(() => open(retold(file, (told) => ({ ...told, version: 2 })))).toThrow('another version')
  expect(() => open(retold(file, (told) => ({ ...told, id: '../../etc' })))).toThrow('name is not plain')
})

it('refuses a map that lacks a picture or does not say where it came from', () => {
  expect(() => mapFile({ sources: [] })).toThrow('where it came from')
  expect(() => open(retold(mapFile(), (told) => ({ ...told, parts: told.parts.map((part) => (part.name === 'relief' ? { ...part, name: 'cloud' } : part)) })))).toThrow('no "relief"')
})

it('refuses a picture that is too large, whatever is said of it', () => {
  expect(() => mapFile({ size: 5000 })).toThrow('too large')
  const lying = mapFile()
  const at = describeFile(lying).from
  lying.writeUInt16LE(16_000, at + 26)
  expect(() => open(lying)).toThrow('is 16000 by 64, not 64 by 64')
})

it('takes only plain pictures', () => {
  const moving = picture(64, 64)
  moving.write('VP8X', 12)
  expect(() => pictureSize(moving)).toThrow('unknown kind')
  expect(() => pictureSize(Buffer.alloc(40))).toThrow('not WebP')
})

it('stops unpacking once more comes out than there can be', async () => {
  const { content } = packHeights(new Float32Array(128 * 128), [128, 128], 1) // a great deal of nothing, which packs to almost none
  await expect(inflate(content, 1000)).rejects.toThrow('more than it should')
})

it('takes the outlines of a place apart by source, and the browser puts them together as they were', async () => {
  const was = {
    datum: 100, cx: [1, 2], cz: [3], h: 'aGk=', trees: 'aG8=', buildings: [[...MEASURED, 1, 2, 3, 4, 5, 6], [0, 0, 5, 4, 1, 9, 9, 8, 8, 7, 7]],
    water: [{ y: -11, rings: [[1, 2, 3, 4], [5, 6]] }], areas: { wood: [[1, 1, 2, 2]] }, lines: [[6, 0, 1, 1]], hedges: [[4, 4]],
  }
  const { part } = open(packSite({ id: 'isle', maps: ['world'], lat: 0, lng: 0, turn: 0, layers: layersOf(was) }))
  const layer = async (name) => JSON.parse(Buffer.from(await inflate(part.get(name), 10_000)).toString())
  const [osm, survey] = [await layer('osm'), await layer('survey')]
  expect(joinLayers({ osm, survey })).toEqual(was)
  expect(JSON.stringify(osm)).not.toMatch(/8\.25|-11/) // no measured height travels under the map's own licence
  expect(survey).not.toHaveProperty('areas')
})

it('does not join layers of two different places', () => {
  const osm = { buildings: [[0, 0]], water: [], areas: {}, lines: [], hedges: [] }
  expect(() => joinLayers({ osm, survey: { datum: 0, cx: [], cz: [], h: '', trees: '', buildings: [], water: [] } })).toThrow('do not belong together')
})

it('says of a place where each of its layers came from', () => {
  expect(open(siteFile()).told).toMatchObject({ kind: 'site', maps: ['world', 'isle-1'], sources: ['invented'], parts: [{ name: 'osm', sources: ['invented'] }, { name: 'survey' }] })
})
