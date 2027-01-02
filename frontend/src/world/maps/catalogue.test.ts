import { expect, it } from 'vitest'
import { creditsFor, extractsFor, filesFor, placesReady, type Catalogue } from './catalogue'
import { emptyCatalogue, testCatalogue } from './fixtures'

it('finds what a place needs, the whole world first', () => {
  const found = filesFor('isle', 'fine', testCatalogue)!
  expect(found.maps.map(({ id }) => id)).toEqual(['world', 'isle-1', 'isle-2'])
  expect(found.maps.every(({ detail }) => detail === 'fine')).toBe(true)
})

it('has no place when a single file of it is missing', () => {
  const without: Catalogue = { ...testCatalogue, maps: testCatalogue.maps.filter(({ id }) => id !== 'isle-2') }
  expect(filesFor('isle', 'fine', without)).toBeNull()
  expect(placesReady('fine', without)).toEqual(['reef'])
})

it('has no places at all without maps', () => {
  expect(placesReady('fine', emptyCatalogue)).toEqual([])
  expect(filesFor('isle', 'fine', emptyCatalogue)).toBeNull()
})

it('credits each source of a place once, and none that it did not use', () => {
  expect(creditsFor(filesFor('isle', 'fine', testCatalogue)!, testCatalogue).map(({ wording }) => wording)).toEqual(['by sky', 'by land'])
  expect(creditsFor(filesFor('reef', 'fine', testCatalogue)!, testCatalogue).map(({ wording }) => wording)).toEqual(['by sky', 'by sea'])
})

it('says where the OpenStreetMap data behind a place can be had, each address once', () => {
  const { site, maps } = filesFor('isle', 'fine', testCatalogue)!
  expect(extractsFor({ site, maps })).toEqual([])
  const [world, first, second] = maps
  const from = (letter: string) => ({ extract: `https://github.com/${letter}` })
  expect(extractsFor({ site: { ...site, ...from('b') }, maps: [world, { ...first, ...from('a') }, { ...second, ...from('b') }] })).toEqual(['https://github.com/a', 'https://github.com/b'])
})
