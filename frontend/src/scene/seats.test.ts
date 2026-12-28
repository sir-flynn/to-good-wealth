import { expect, it } from 'vitest'
import { player, state } from '../ui/logic/testState'
import { DREAM_PLOTS } from './layout'
import { look, type Seats, seatsIn, withViewed } from './seats'
import { DREAM_SPACES, KINDS } from './spaces'

const SEATS: Seats = ['aqualot', 'starbonne', null, 'city-farm', 'town-hall', 'race-crew']

it('has a plot and a paved dream space for each of the six dreams', () => {
  expect(DREAM_PLOTS).toHaveLength(DREAM_SPACES.length)
  expect(KINDS.outer.flatMap((kind, i) => (kind === 'dream' ? [i] : []))).toEqual(DREAM_SPACES)
})

it('reads the seats from the outer ring', () => {
  expect(seatsIn(state([player()]))).toEqual(['starbonne', null, null, null, null, null])
})

it('fills every plot before there is a game', () => {
  expect(new Set(seatsIn(null)).size).toBe(6)
})

it('shows a dream the server has not seated yet', () => {
  expect(withViewed(SEATS, { dreamId: 'lake-cabin', plot: 1 })).toEqual(['aqualot', 'lake-cabin', null, 'city-farm', 'town-hall', 'race-crew'])
})

it('swaps places with a dream that is seated elsewhere, so none is shown twice', () => {
  expect(withViewed(SEATS, { dreamId: 'town-hall', plot: 0 })).toEqual(['town-hall', 'starbonne', null, 'city-farm', 'aqualot', 'race-crew'])
})

it('changes nothing when the dream is already in place or nobody is looking', () => {
  expect(withViewed(SEATS, { dreamId: 'aqualot', plot: 0 })).toEqual(SEATS)
  expect(withViewed(SEATS, null)).toBe(SEATS)
})

it('keeps the camera still while dreams are tried out one after another', () => {
  expect(look(SEATS, null, 'starbonne', true)).toEqual({ dreamId: 'starbonne', plot: 1 })
  expect(look(SEATS, { dreamId: 'starbonne', plot: 1 }, 'town-hall', false)).toEqual({ dreamId: 'town-hall', plot: 1 })
})

it('moves to the plot the server gave a dream, which differs when somebody else is still saving for the last one', () => {
  const tried = look(SEATS, { dreamId: 'starbonne', plot: 1 }, 'lake-cabin', false)
  const seated: Seats = ['aqualot', 'starbonne', 'lake-cabin', 'city-farm', 'town-hall', 'race-crew']
  const settled = look(seated, tried, 'lake-cabin', true)
  expect(settled).toEqual({ dreamId: 'lake-cabin', plot: 2 })
  expect(withViewed(seated, settled)).toEqual(seated)
})

it('stays on the same view when nothing about it has changed', () => {
  const viewing = { dreamId: 'aqualot', plot: 0 } as const
  expect(look(SEATS, viewing, 'aqualot', true)).toBe(viewing)
})
