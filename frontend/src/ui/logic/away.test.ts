import { expect, it } from 'vitest'
import { decidingNews } from './away'
import { player } from './testState'

it('says how long somebody has been deciding', () => {
  const bea = player({ name: 'Bea' })
  expect(decidingNews(bea, 40)).toBe('Bea has been deciding for 40 seconds')
  expect(decidingNews(bea, 110)).toBe('Bea has been deciding for a minute')
  expect(decidingNews(bea, 130)).toBe('Bea has been deciding for 2 minutes')
})
