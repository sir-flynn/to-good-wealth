import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { fromEarth, toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { AWAY, apart } from './quiet.mjs'
import { groundOn, listedBefore, permitted, spotsIn, suits, withPin } from './spots.mjs'

const HOME = { lat: 41.2345, lng: 2.3456 } // made up
const key = ({ lat, lng }) => `${lat.toFixed(2)} ${lng.toFixed(2)}`

it('permits every spot with two decimals in the ring, on all sides of the home alike, and none that was ever listed', () => {
  const all = permitted(HOME)
  const ways = all.map((spot) => fromEarth({ ...HOME, turn: 0 }, spot.lat, spot.lng))
  for (const spot of all) expect([apart(HOME, spot) >= AWAY.least, apart(HOME, spot) <= AWAY.most, spot.lat * 100 % 1 < 1e-6 || spot.lat * 100 % 1 > 1 - 1e-6]).toEqual([true, true, true])
  const every = []
  for (let lat = 4110; lat < 4140; lat++) for (let lng = 220; lng < 250; lng++) every.push({ lat: lat / 100, lng: lng / 100 })
  expect(all.map(key).sort()).toEqual(every.filter((spot) => apart(HOME, spot) >= AWAY.least && apart(HOME, spot) <= AWAY.most).map(key).sort())
  for (const [x, up] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) expect(ways.filter(([a, b]) => a * x > 0 && b * up > 0).length).toBeGreaterThan(all.length / 8)
  const left = permitted(HOME, { listed: new Set(all.slice(0, 5).map(key)) })
  expect(left.map(key)).toEqual(all.slice(5).map(key))
  expect(permitted(HOME, { fits: () => false })).toEqual([])
})

const MAP = { lat: 41.23, lng: 2.35, half: 12_500, turn: 0 }
const size = 512
const step = (2 * MAP.half) / size
/** The ground of a made-up map, from metres right of its middle and up from it. */
const ground = (metres, wet = () => false) => {
  const spots = Array.from({ length: size * size }, (_, i) => [((i % size) + 0.5) * step - MAP.half, MAP.half - (Math.floor(i / size) + 0.5) * step])
  return groundOn(MAP, Float32Array.from(spots, ([x, up]) => metres(x, up)), Uint8Array.from(spots, ([x, up]) => (wet(x, up) ? KIND.water : KIND.trees)))
}
const at = (x, up) => { const [lat, lng] = toEarth(MAP, x, up); return { lat, lng } }

it('wants no water under a building, and no steep hill, and asks nothing else of the ground', () => {
  const land = ground((x) => Math.max(0, x) * 0.5, (x, up) => x < 0 && up > 3000)
  expect(suits(at(-3000, 0), land)).toBe(true)
  expect(suits(at(3000, 0), land)).toBe(false)
  expect(suits(at(-3000, 5000), land)).toBe(false)
  expect(suits(at(3000, 0), ground((x) => x * 0.15))).toBe(true)
})

it('finds every spot that any commit on any branch has given for a home, or for a map named after it', () => {
  const root = mkdtempSync(join(tmpdir(), 'tgw-spots-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' })
  const keep = (name, text) => {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), text)
    git('add', '-A')
    git('commit', '-qm', 'x')
  }
  try {
    git('init', '-q', '--initial-branch=main')
    keep('sites.json', '{"sites": [{"id": "isle", "near": {"id": "way/1"}, "lat": 1.234, "lng": -2.3}, {"id": "isle-of-man", "lat": 8, "lng": 8}]}')
    keep('sites.json', '{"maps": [{"id": "isle-5", "level": 5, "lat": 1.5, "lng": -2.5}]}')
    git('checkout', '-qb', 'side')
    keep('some/other.ts', "const a = { id: 'isle', name: 'x', lat: 1.7, lng: -2.7 }")
    git('checkout', '-q', 'main')
    expect([...listedBefore(root, ['isle']).get('isle')].sort()).toEqual(['1.23 -2.30', '1.50 -2.50', '1.70 -2.70'])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('sets the pin of a home and leaves all else in the file as it was', () => {
  const text = '[\n  {"id": "inn", "lat": 1, "lng": 2},\n  {"id": "isle", "day": "x", "lat": 1.23, "lng": -2.35, "more": 1}\n]'
  expect(withPin(text, 'isle', { lat: 1.3, lng: -2.4 })).toBe(text.replace('1.23, "lng": -2.35', '1.3, "lng": -2.4'))
  expect(spotsIn(withPin('{"id":"isle","lat":1.23,"lng":-2.35}', 'isle', { lat: 5, lng: 6 }), 'isle')).toEqual(['5.00 6.00'])
})

it('stops where a file has the home and its pin cannot be found, and lets by one that has never heard of it', () => {
  for (const text of ['{"id":"isle","spot":{"north":1.23,"east":-2.35}}', '{"id":"isle","lng":-2.35,"lat":1.23}', '{"isle":[1.23,-2.35]}']) expect(() => withPin(text, 'isle', { lat: 5, lng: 6 }), text).toThrow('was not moved')
  expect(() => withPin('{"id":"isle","lng":-2.35,"lat":1.23}', 'isle', { lat: 5, lng: 6 })).not.toThrow(/\d/) // and says no number
  expect(withPin('{"id":"inn","lat":1,"lng":2}', 'isle', { lat: 5, lng: 6 })).toBe('{"id":"inn","lat":1,"lng":2}')
})

it('holds no position and tells of none', () => {
  const words = readFileSync(new URL('spots.mjs', import.meta.url), 'utf8')
  expect(words).not.toMatch(/\d\.\d{2}|console\.log\((?!'The private homes have new spots)/)
})
