import { expect, it } from 'vitest'
import { DREAM_IDS, type Dream } from '../../net/protocol'
import { dream } from '../../ui/logic/testState'
import { GROUPS, surprise } from './groups'

const dreams: Dream[] = DREAM_IDS.map((id) => ({ ...dream, id }))

it('puts every dream in exactly one group', () => {
  expect(GROUPS.flatMap((group) => group.ids).sort()).toEqual([...DREAM_IDS].sort())
})

it('always surprises with a new dream that nobody has', () => {
  const taken = DREAM_IDS.slice(3)
  for (let i = 0; i < 50; i++) expect(DREAM_IDS.slice(1, 3)).toContain(surprise(dreams, DREAM_IDS[0], taken))
})

it('shares a dream only when every other one is chosen', () => {
  expect(surprise(dreams, 'aqualot', DREAM_IDS)).not.toBe('aqualot')
})
