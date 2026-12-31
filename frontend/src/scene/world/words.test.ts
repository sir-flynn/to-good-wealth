import { expect, it } from 'vitest'
import { DREAM_IDS } from '../../net/protocol'
import { PLACES } from '../places'
import { STILLS } from './stills'
import { NOT_CONNECTED, wordsAt } from './words'

it('says once of every place that can be landed on that the game has nothing to do with it', () => {
  for (const { id } of PLACES) expect(wordsAt({ id, told: 'Modelled from maps.' })).toEqual(['Modelled from maps.', NOT_CONNECTED])
  const told = 'Modelled from maps. Not connected with or approved by the hotel.'
  expect(wordsAt({ id: PLACES[0].id, told })).toEqual([told])
})

it('says nothing of the kind of anywhere else, nor that there is anything it does not say', () => {
  for (const id of [...DREAM_IDS.filter(id => !PLACES.some(place => place.id === id)), 'somewhere']) expect(wordsAt({ id, told: 'An invented house in this part of the country.' })).toEqual(['An invented house in this part of the country.'])
})

it('says of each still what is real in it', () => {
  for (const still of STILLS) expect(wordsAt(still).join(' ')).toMatch(/invented.*not connected with/)
})
