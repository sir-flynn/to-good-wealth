// Small maps and places for the tests, with nothing real in them.
import { named, packHeights, packMap, packSite } from './pack.mjs'

/** The beginning of a WebP picture, which is all that anything reads before unpacking one. */
export function picture(width, height, extra = 0) {
  const file = Buffer.alloc(30 + extra)
  file.write('RIFF')
  file.writeUInt32LE(file.length - 8, 4)
  file.write('WEBPVP8 ', 8)
  file.writeUInt32LE(file.length - 20, 16)
  file.set([0x9d, 0x01, 0x2a], 23)
  file.writeUInt16LE(width, 26)
  file.writeUInt16LE(height, 28)
  return file
}

export const mapFile = ({ size = 64, level = 1, id = level ? `isle-${level}` : 'world', detail = 'fine', sources = ['invented'], ...more } = {}) => packMap({
  id, detail, level, half: 1000, lat: 1, lng: 2, turn: 0, steep: 3, span: 5, sources, ...more,
  pictures: Object.fromEntries(['colour', 'water', 'lights', 'relief'].map((name) => [name, picture(size, size)])),
  land: packHeights(new Float32Array(16).fill(100), [4, 4], 0.5),
})

export const siteFile = ({ id = 'isle', maps = ['world', 'isle-1'], outlines = 'invented' } = {}) => packSite({
  id, maps, lat: 1, lng: 2, turn: 0,
  layers: {
    osm: { sources: [outlines], data: { buildings: [[0, 0, 5, 0, 5, 5]], water: [], areas: {}, lines: [], hedges: [] } },
    survey: { sources: ['invented'], data: { datum: 0, cx: [0], cz: [0], h: '', trees: '', buildings: [[0, 0, 6, 4, 0]], water: [] } },
  },
})

/** A whole place at one detail, ready for a folder or an archive. */
export const place = (detail = 'fine') => [mapFile({ level: 0, detail }), mapFile({ detail }), siteFile()].map(named)
