import { expect, it } from 'vitest'
import { DREAM_IDS, type Dream, type DreamId } from '../../net/protocol'
import { dream } from '../../ui/logic/testState'
import { rowOf } from './row'

const dreams: Dream[] = DREAM_IDS.map((id) => ({ ...dream, id }))
const ids = (chosen: DreamId, others: DreamId[] = [], room = 8) => rowOf(dreams, chosen, others, room).map(({ id }) => id)

it('begins with what the others have chosen, once each', () => {
  expect(ids('aqualot', ['town-hall', 'city-farm', 'town-hall']).slice(0, 2)).toEqual(['town-hall', 'city-farm'])
  for (const room of [6, 8]) expect(new Set(ids('aqualot', ['town-hall', 'city-farm'], room)).size).toBe(room)
})

it('always has the player’s own, and moves nothing when one of the row is chosen', () => {
  for (const chosen of DREAM_IDS) expect(ids(chosen, ['race-crew'], 6)).toContain(chosen)
  const row = ids('aqualot')
  for (const chosen of row) expect(ids(chosen)).toEqual(row)
})

it('does with what an older server knows', () => {
  expect(rowOf([{ ...dream, id: 'aqualot' }], 'starbonne', [], 8).map(({ id }) => id)).toEqual(['aqualot'])
  expect(rowOf([], 'starbonne', [], 8)).toEqual([])
})
