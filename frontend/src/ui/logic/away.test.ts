import { describe, expect, it } from 'vitest'
import { decidingNews, missedNews } from './away'
import { player } from './testState'

it('says how long somebody has been deciding', () => {
  const bea = player({ name: 'Bea' })
  expect(decidingNews(bea, 40)).toBe('Bea has been deciding for 40 seconds')
  expect(decidingNews(bea, 110)).toBe('Bea has been deciding for a minute')
  expect(decidingNews(bea, 130)).toBe('Bea has been deciding for 2 minutes')
})

describe('what somebody missed in court', () => {
  const away = { turns: 1, offers: [], before: 500_000, after: 350_000 }

  it('says who sued them and that it was settled', () => {
    expect(missedNews({ ...away, settled: ['Bea', 'Cleo'] })).toEqual([
      '1 turn was taken for you.', 'Bea and Cleo took you to court, and it was settled for you.', 'Your cash went from £500,000 to £350,000.',
    ])
    expect(missedNews(away).join(' ')).not.toContain('court')
  })
})

it('names a few of the offers somebody missed and counts the rest', () => {
  const news = missedNews({ turns: 9, offers: ['A flat', 'A shop', 'A van'], more: 40, before: 5, after: 5 })
  expect(news).toContain('43 offers were turned down for you: A flat, A shop, A van and 40 more.')
})
