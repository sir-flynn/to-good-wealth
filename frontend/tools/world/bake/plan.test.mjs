import { expect, it } from 'vitest'
import { fromEarth } from '../../../src/world/maps/where.ts'
import { planMaps } from './plan.mjs'

const TOWN = { id: 'town', lat: 56.34, lng: -2.8 }
const CITY = { id: 'city', lat: 55.95, lng: -3.19 }
const ISLE = { id: 'isle', lat: -16.5, lng: -151.75 }
const HOME = { id: 'home', lat: 56.341, lng: -2.801, home: true }

it('shares the wide maps between neighbours and gives each its own near ones', () => {
  const { maps, uses } = planMaps({ sites: [TOWN, CITY, ISLE] })
  expect(uses.get('town').slice(0, 3)).toEqual(uses.get('city').slice(0, 3))
  expect(uses.get('town')[3]).not.toBe(uses.get('city')[3])
  expect(uses.get('isle')[0]).not.toBe(uses.get('town')[0])
  expect([...uses.values()].every((six) => six.length === 6)).toBe(true)
  expect(maps).toHaveLength(3 + 3 + 3 + 6)
})

it('keeps every map within the one it is made from, and every place within a fifth of its width', () => {
  const { maps, uses } = planMaps({ sites: [TOWN, CITY, ISLE] })
  const byId = new Map(maps.map((map) => [map.id, map]))
  for (const map of maps.filter(({ within }) => within)) {
    const out = byId.get(map.within)
    expect(Math.hypot(...fromEarth(out, map.lat, map.lng)) + map.half).toBeLessThan(out.half * 0.8)
  }
  for (const site of [TOWN, CITY, ISLE]) for (const id of uses.get(site.id)) {
    const map = byId.get(id)
    expect(Math.hypot(...fromEarth(map, site.lat, site.lng))).toBeLessThanOrEqual(map.half * 0.4 + 1)
  }
})

it('uses maps that are settled already before it makes any', () => {
  const standing = [{ id: 'old-1', level: 1, half: 3_200_000, lat: 56.28, lng: -3.75, turn: 1.458, within: null }]
  const { maps, uses } = planMaps({ sites: [TOWN], standing })
  expect(uses.get('town')[0]).toBe('old-1')
  expect(maps.find(({ id }) => id === 'old-1').turn).toBe(1.458)
})

it('puts a new place on the standing maps that it can share furthest down', () => {
  const old = (id, level, half, lat, within) => ({ id, level, half, lat, lng: 0, turn: 0, within })
  const standing = [old('a-1', 1, 3_200_000, 50, null), old('b-1', 1, 3_200_000, 51, null), old('b-2', 2, 800_000, 51, 'b-1')]
  expect(planMaps({ sites: [{ id: 'inn', lat: 50.5, lng: 0 }], standing }).uses.get('inn').slice(0, 2)).toEqual(['b-1', 'b-2'])
})

it('gives a private home a nearest map of its own, with nothing drawn on it, and nobody else uses that', () => {
  const { maps, uses } = planMaps({ sites: [TOWN, HOME] })
  expect(maps.find(({ id }) => id === 'home-6').plain).toBe(true)
  expect(uses.get('home')).toContain('home-6')
  expect(uses.get('town')).not.toContain('home-6')
  expect(uses.get('home').slice(0, 5)).toEqual(uses.get('town').slice(0, 5))
})

it('never puts a middle on the pin of a place that is not a site, and calls the map after one that is', () => {
  const others = [{ id: 'inn', lat: 56.3012, lng: -2.8123 }, { id: 'mill', lat: 56.2811, lng: -2.7321 }, { id: 'bar', lat: 56.2622, lng: -2.8411 }]
  const { maps } = planMaps({ sites: [TOWN], others })
  for (const { lat, lng, id } of maps) {
    expect(id).toMatch(/^town-/)
    expect(others.some((pin) => Math.hypot(...fromEarth({ ...pin, turn: 0 }, lat, lng)) < 20)).toBe(false)
  }
  expect(maps.some(({ lat }) => lat !== TOWN.lat)).toBe(true)
})

it('leaves a site in the maps that it has, though another would hold it too', () => {
  const { maps, uses } = planMaps({ sites: [TOWN] })
  const rival = { ...maps[0], id: 'rival-1', lat: 55 }
  const again = planMaps({ sites: [TOWN], standing: [rival, ...maps], settled: uses })
  expect(again.uses).toEqual(uses)
})

it('plans the same whichever other places are thought of, for those it has settled', () => {
  const first = planMaps({ sites: [TOWN] })
  const later = planMaps({ sites: [TOWN, CITY], standing: first.maps })
  expect(later.uses.get('town')).toEqual(first.uses.get('town'))
})
