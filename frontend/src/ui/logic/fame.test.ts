import { expect, test } from 'vitest'
import { closingNews, scoreLine } from './fame'
import { standings } from './standings'
import { player, state } from './testState'

test('says how long the game has to run, and who is holding it up', () => {
  const [me, bea] = [player({ ring: 'outer' }), player({ id: 'bea', name: 'Bea' })]
  const news = (players: ReturnType<typeof player>[], least: number, most: number) => closingNews(state(players, { closing: { least, most } }))
  expect(closingNews(state([me]))).toBe('')
  expect(news([me, bea], 5, 11)).toBe('The game ends once Bea has left The Grind, and not for another 5 rounds at least. It ends in 11 rounds whatever happens.')
  expect(news([me, bea], 0, 1)).toBe('This is the last round.')
  expect(news([me, bea], 0, 3)).toBe('The game ends once Bea has left The Grind. It ends in 3 rounds whatever happens.')
  expect(news([me], 5, 11)).toBe('The game ends in 5 rounds.')
  expect(news([me], 1, 7)).toBe('This is the last round.')
})

test('ranks by points once there are any', () => {
  const [me, bea] = [player({ ring: 'outer', cash: 9_000_000 }), player({ id: 'bea', name: 'Bea' })]
  const score = { name: '', freedom: 0, dream: 0, stamps: 3, reputation: 0, total: 3 }
  expect(standings(state([bea, me]))[0].id).toBe('me')
  expect(standings(state([me, bea], { scores: [{ ...score, playerId: 'bea' }, { ...score, playerId: 'me' }] }))[0].id).toBe('bea')
  expect(scoreLine({ ...score, playerId: 'me' }, state([me]))).toBe('3 for stamps')
})
