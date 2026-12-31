import { expect, it } from 'vitest'
import bigDeals from '../../../../backend/internal/game/content/big_deals.json'
import craze from '../../../../backend/internal/game/content/craze.json'
import goodDeals from '../../../../backend/internal/game/content/good_deals.json'
import smallDeals from '../../../../backend/internal/game/content/small_deals.json'
import { buildingFor, cardTitles } from './cards'
import { blockWeight, rankOf, townWeight, weightOf } from './weights'

const PLAIN = { stage: 0, level: 0 } as const
type Card = { kind: string; title: string; class: string }
const withBuilding = (cards: Card[]) => cards.filter(({ kind }) => kind !== 'shares') as (Card & { kind: 'property' | 'business' })[]
const decks = { small: withBuilding(smallDeals), big: withBuilding(bigDeals), good: withBuilding(goodDeals) }

it('knows every card with a building, from the deck it is in, and no card that has gone', () => {
  for (const [deal, cards] of Object.entries(decks)) {
    for (const { title, class: sort, kind } of cards) {
      const known = cardTitles.includes(title)
      expect({ title, known, deal: buildingFor({ name: title, class: sort, kind }).deal }).toEqual({ title, known: true, deal })
    }
  }
  const real = [...Object.values(decks).flat().map(({ title }) => title), 'The Plain Bill']
  expect([...cardTitles].sort()).toEqual([...real].sort())
  expect(JSON.stringify(craze)).toContain('"The Plain Bill"')
})

it('finds something for a card it has never heard of, by its class and then by its kind', () => {
  expect(buildingFor({ name: 'New', class: 'laundrette', kind: 'business' })).toEqual({ deal: 'big', base: 'laundrette' })
  expect(buildingFor({ name: 'New', class: 'constructor', kind: 'property' }).base).toBe('house')
  expect(buildingFor({ name: 'New', class: 'zoo', kind: 'business' }).base).toBe('workshop')
  for (const { class: sort, kind } of Object.values(decks).flat()) expect(['house', 'workshop']).not.toContain(buildingFor({ name: 'New', class: sort, kind }).base)
})

it('weighs a thing by its deck, what has been done to it and how far it has grown, up to six', () => {
  expect([weightOf(PLAIN, 'small'), weightOf(PLAIN, 'big'), weightOf(PLAIN, 'good')]).toEqual([1, 2, 4])
  expect(weightOf({ stage: 0, level: 2 }, 'big')).toBe(4)
  expect(weightOf({ stage: 1, level: 0 }, 'small')).toBe(2)
  expect(weightOf({ stage: 2, level: 0 }, 'small')).toBe(3)
  expect(weightOf({ stage: 1, level: 0 }, 'good')).toBe(4) // it was going strong when it was bought
  expect(weightOf({ stage: 2, level: 0 }, 'good')).toBe(5)
  expect(weightOf({ stage: 0, level: 2 }, 'good')).toBe(6)
  expect(blockWeight([4, 4])).toBe(6)
})

it('makes a town at 6, a city at 14 and a metropolis at 30', () => {
  expect([0, 5, 6, 13, 14, 29, 30, 72].map(rankOf)).toEqual(['hamlet', 'hamlet', 'town', 'town', 'city', 'city', 'metropolis', 'metropolis'])
})

it('counts a stake in a hotel, but no more than four', () => {
  expect(townWeight([1, 2], 3)).toBe(6)
  expect(townWeight([1, 2], 9)).toBe(7)
})
