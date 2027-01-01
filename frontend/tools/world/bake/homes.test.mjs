import { expect, it } from 'vitest'
import reel from '../../../src/reel/moments.json'
import { toEarth } from '../../../src/world/maps/where.ts'
import { KIND } from './cover.mjs'
import { siteFaults, toldFaults } from './faults.mjs'
import { gradeNear } from './grade.mjs'
import { checkExtract, extractFile } from '../extract.mjs'
import { clearOf, homesAbout, homesOn, isBare, withoutHomes } from './homes.mjs'
import { LEVELS } from './levels.mjs'
import { listFaults, pins, readSites } from './list.mjs'
import { offered, sortOut } from './osm.mjs'

const HOME = { id: 'home', grade: 'plot', lat: 1.23, lng: 2.35, look: 0, width: 60, home: true, on: 'home-6' }

it('says no more of a private home than about where it is, and nothing by its width', () => {
  expect(siteFaults(HOME)).toEqual([])
  for (const closer of [{ lat: 1.235 }, { lng: 2.346 }, { lat: 1.23456 }]) expect(siteFaults({ ...HOME, ...closer }).join()).toContain('more closely')
  expect(siteFaults({ ...HOME, near: { id: 'way/1' } }).join()).toContain('tells its near')
  expect(siteFaults({ ...HOME, name: 'Dunroamin', extract: 'europe/monaco' }).join()).toContain('tells its name and its extract')
  expect(siteFaults({ ...HOME, width: 68 }).join()).toContain('width')
})

it('refuses a name that is on the private list, or all but, in whatever the game says of a place', () => {
  const hidden = [{ name: 'Dunroamin Towers' }, { name: 'Ark' }]
  const inn = { id: 'inn', name: 'The Inn', location: 'The Isle', blurb: 'Beds.' }
  expect(toldFaults(inn, { hidden })).toEqual([])
  for (const more of [{ location: 'by Dunroamin Towers' }, { blurb: 'Not far from dunroamin-towers.' }, { name: 'Dunroaming Tower' }, { id: 'dunromin-towers' }]) expect(toldFaults({ ...inn, ...more }, { hidden }).join()).toMatch(/words that are on the private list/)
  expect(toldFaults({ ...inn, name: 'Art' }, { hidden })).toEqual([]) // a short name is like many others
  // the owner has chosen what the private homes are called
  expect([toldFaults({ ...inn, name: 'Dunroaming Tower' }, { hidden, named: true }).length, toldFaults({ ...inn, name: 'Dunroamin Towers' }, { hidden, named: true }).length]).toEqual([0, 1])
  expect(toldFaults({ ...inn, name: 'Dunroamin Towers' }, { hidden }).join()).not.toContain('Dunroamin')
  expect(listFaults({ sites: [], maps: [] }, { hidden, known: [{ ...inn, name: 'Dunroaming Towers' }] })).toHaveLength(1)
})

/** Things as they are gathered, from metres right of the home and up from it. */
const about = { ...HOME, turn: 0 }
const at = (line) => line.map(([x, up]) => toEarth(about, x, up))
const thing = (id, tags, line) => ({ id, tags, line: at(line) })
const square = (half, x = 0) => [[x - half, -half], [x + half, -half], [x + half, half], [x - half, half], [x - half, -half]]
const drawnOf = (things) => sortOut(withoutHomes({ things }, [HOME]), about)

it('lets only the homes that the owner has named sound like somebody else, and no new one', () => {
  const hidden = [{ name: 'Dunroamin Towers' }]
  const told = (id) => listFaults({ sites: [{ ...HOME, id }], maps: [] }, { hidden, known: [{ id, name: 'Dunroaming Towers', lat: HOME.lat, lng: HOME.lng }] }).join()
  for (const id of ['grandvenor-house', 'invisible-house', 'starbonne', 'vegas-modest']) expect(told(id), id).not.toContain('private list')
  for (const id of ['queensdown-house', 'another-house']) expect(told(id), id).toContain('The game tells of')
})

it('draws nothing near a private home, its neighbours included', () => {
  const house = { building: 'house' }
  const left = drawnOf([thing('way/1', house, square(5, 5)), thing('way/2', house, square(5, 400)), thing('way/3', house, square(5, 900)), thing('way/4', { natural: 'water' }, square(5, 20)), thing('way/5', { leisure: 'swimming_pool' }, square(5, 30)), thing('way/6', { leisure: 'swimming_pool' }, square(5, 700)), thing('way/7', { barrier: 'hedge' }, [[1, 0], [9, 9]]), thing('node/8', { natural: 'tree' }, [[2, 2]])])
  expect(left.buildings.map(({ id }) => id)).toEqual(['way/3'])
  expect([left.water.length, left.areas.pool.length, left.hedges.length, left.trees.length]).toEqual([0, 1, 0, 0])
})

it('leaves out a road that only passes a private home between its corners, and an outline that has the home within it', () => {
  const [past, far] = [10, 600].map((up) => [[-900, up], [900, up]])
  const both = (id, tags) => [thing(`way/${id}1`, tags, past), thing(`way/${id}2`, tags, far)]
  const wood = { id: 'relation/9', tags: { natural: 'wood' }, rings: [{ role: 'outer', ring: at(square(2700)) }, { role: 'inner', ring: at(square(900)) }] } // the home is in the clearing of that wood
  const left = drawnOf([...both(1, { highway: 'primary' }), ...both(2, { waterway: 'stream' }), ...both(3, { natural: 'coastline' }), thing('way/4', { landuse: 'residential' }, square(900)), thing('way/5', { landuse: 'residential' }, square(900, 2000)), thing('way/6', { natural: 'water' }, square(900)), thing('way/7', { building: 'yes' }, square(900)), wood])
  expect([left.lines, left.streams, left.coast].map(({ length }) => length)).toEqual([1, 1, 1])
  expect([left.areas.village.length, left.areas.wood, left.water.length, left.buildings.length]).toEqual([1, undefined, 0, 0])
})

it('draws just what it offers: neither a road that goes round a private home, nor the far part of a wood that has another part near it', () => {
  const parts = { id: 'relation/2', tags: { natural: 'wood' }, rings: [square(50, 100), square(50, 2000)].map((ring) => ({ role: 'outer', ring: at(ring) })) }
  const things = [thing('way/1', { highway: 'residential' }, square(900)), parts, thing('way/3', { highway: 'residential' }, [[-900, 2000], [900, 2000]]), thing('way/4', { natural: 'wood' }, square(50, 2000))]
  const { elements } = JSON.parse(extractFile('isle', offered({ things }), ['isle-6'], clearOf([HOME])).bytes)
  expect(elements.map(({ id }) => id)).toEqual([3, 4])
  const { lines, areas } = drawnOf(things)
  expect([lines.length, areas.wood.length]).toEqual([1, 1])
})

it('offers what a map was drawn from, less what stands by, passes or goes round a private home', () => {
  const lived = { landuse: 'residential' }
  const things = [thing('way/1', lived, [[100, 0], [100, 20]]), thing('way/2', lived, [[-900, 10], [900, 10]]), thing('way/3', lived, square(900)), thing('way/4', lived, square(100, 2000)), { id: 'relation/5', tags: {}, rings: [{ role: 'outer', ring: at(square(900)) }] }]
  const file = extractFile('isle', offered({ read: '2026-12-30', things }), ['isle-6'], clearOf([HOME]))
  const told = JSON.parse(file.bytes)
  expect(told.elements.map(({ type, id }) => `${type}/${id}`)).toEqual(['way/4'])
  expect(told).toMatchObject({ taken: ['2026-12-30'], leftOut: true, licence: 'Open Database Licence 1.0' })
  expect(told.changes).toMatch(/no names.*left out/)
  expect(() => checkExtract(file)).not.toThrow()
  const whole = JSON.parse(extractFile('isle', offered({ things }), ['isle-6'], clearOf([])).bytes)
  expect([whole.elements.length, whole.leftOut]).toEqual([5, undefined])
})

it('offers what it drew from in the form that OpenStreetMap gives it', () => {
  const { elements } = offered({ things: [{ id: 'node/1', tags: { natural: 'tree' }, line: [[5, 1]] }, { id: 'way/2', tags: {}, line: [[5, 1], [5, 1.1]] }, { id: 'relation/3', tags: { natural: 'wood' }, rings: [{ role: 'outer', ring: [[5, 1], [6, 1]] }] }, { id: 'relation/4', tags: {}, rings: [] }] })
  expect(elements).toEqual([
    { type: 'node', id: 1, tags: { natural: 'tree' }, lat: 5, lon: 1 },
    { type: 'way', id: 2, tags: {}, geometry: [{ lat: 5, lon: 1 }, { lat: 5, lon: 1.1 }] },
    { type: 'relation', id: 3, tags: { natural: 'wood' }, members: [{ type: 'way', role: 'outer', geometry: [{ lat: 5, lon: 1 }, { lat: 6, lon: 1 }] }] },
  ])
})

it('lights no lamp for a building near a private home, on any map that tells of buildings', () => {
  const size = 64
  for (const level of [3, 4, 5, 6]) {
    const map = { ...HOME, turn: 0, level, half: LEVELS[level].half }
    expect([homesOn(map, [HOME]), homesOn({ ...map, lat: 40 }, [HOME])]).toEqual([[HOME], []])
  }
  const bare = { level: 6, half: 3125, colour: new Uint8Array(size * size * 3).fill(110), height: new Float32Array(size * size).fill(50), cover: new Uint8Array(size * size).fill(KIND.built), up: { colour: () => 0.1, water: () => 0, lamp: () => 0.5 }, size }
  const [lit, quiet] = [gradeNear(bare), gradeNear({ ...bare, homes: homesAbout({ ...HOME, turn: 0 }, [HOME]) })].map(({ lamp }) => lamp)
  const [middle, edge] = [32 * size + 32, 32 * size + 4]
  expect(quiet[middle]).toBeLessThan(lit[middle] / 3)
  expect(quiet[edge]).toBe(lit[edge])
})

it('gives the middle of a map no more closely than the home that it is about', () => {
  const list = { sites: [], maps: [{ id: 'about-5', level: 5, lat: 1.235, lng: 2.35 }] }
  for (const home of [HOME, { ...HOME, estate: [{ lat: 1.23, lng: 2.35, metres: 1000 }] }]) expect(listFaults({ ...list, sites: [home] }).join()).toContain('about-5 has its middle too closely')
  const far = [{ id: 'home-4', level: 4, lat: 1.3, lng: 2.401 }, { id: 'inn-4', level: 4, lat: 1.3, lng: 2.401 }]
  expect(listFaults({ sites: [HOME], maps: far }).filter((each) => each.includes('too closely'))).toEqual(['home-4 has its middle too closely on a private home'])
})

it('has the pin of every private home on the small globe where the home stands', () => {
  expect(listFaults({ sites: [HOME], maps: [] }, { known: [{ id: 'home', lat: 1.25, lng: 2.35 }] }).join()).toContain('home is not where the small globe has its pin')
  expect(listFaults({ sites: [HOME], maps: [] }, { known: [{ id: 'home', lat: 1.23, lng: 2.35 }] }).join()).not.toContain('pin')
  expect(listFaults(readSites())).toEqual([])
  // within a kilometre is not enough here: an old pin beside a new spot tells more than either
  for (const { id, lat, lng } of readSites().sites.filter(isBare)) expect(pins().find((pin) => pin.id === id)).toMatchObject({ lat, lng })
})

it('has every dream where the board has it in the pictures of a game as well, so that joining branches brings no old pin back', () => {
  const known = new Map(pins().map((each) => [each.id, each]))
  for (const { id, lat, lng } of reel.base.dreams) expect([id, lat, lng]).toEqual([id, known.get(id).lat, known.get(id).lng])
})

it('makes no nearest map where a private home may be that nobody has settled', () => {
  const known = [{ id: 'manor', lat: 1.2, lng: 2.3 }]
  const near = { sites: [], unsettled: ['manor'], maps: [{ id: 'inn-6', level: 6, lat: 1.25, lng: 2.3 }] }
  expect(listFaults(near, { known }).join()).toContain('inn-6 may show manor')
  expect(listFaults({ ...near, maps: [{ ...near.maps[0], lat: 1.5 }] }, { known })).toEqual([])
  expect(listFaults(near, { known: [] }).join()).toContain('does not know it')
})

it('knows each of the five private homes for one, settled or not', () => {
  const { sites, unsettled } = readSites()
  const homes = [...unsettled, ...sites.filter(({ home }) => home).map(({ id }) => id)]
  expect(homes.sort()).toEqual(['grandvenor-house', 'invisible-house', 'queensdown-house', 'starbonne', 'vegas-modest'])
  expect(homes.every((id) => pins().some((pin) => pin.id === id))).toBe(true)
})
