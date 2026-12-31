import { expect, it } from 'vitest'
import type { Card, Player } from '../../net/protocol'
import { offerCopy, stageReward } from './cardCopy'
import { takenCopy } from './takenCopy'
import { card, player, stamps, state } from './testState'

const told = (patch: Partial<Card>, me: Partial<Player> = {}) => takenCopy(card({ taken: true, ...patch }), player(me))
const monthly = (cashflow: number) => ({ passive: 0, income: 2000, expenses: 1000, cashflow })

it('says what a purchase does to every month, loans and all', () => {
  expect(told({ kind: 'property', cashflow: 230 })).toBe('Bought. It pays you £230 a month. Each payday now leaves you £1,000.')
  const loans = [{ id: 'bank', name: 'Bank loan', balance: 3000, payment: 300 }]
  expect(told({ kind: 'property', cashflow: 230 }, { loans, finances: monthly(-70) })).toBe('Bought. It pays you £230 a month. Each payday now takes £70, after £300 for your loans.')
  expect(told({ kind: 'property', cashflow: -90 })).toContain('It costs you £90 a month.')
  expect(told({ kind: 'shares', title: 'Crumpet Logic' })).toBe('Bought. Your Crumpet Logic shares are under Stock market, with what you paid.')
})

it('names the business that something happened to', () => {
  const at = (effect: Card['effect'], cashflow: number) => told({ kind: 'company', about: 'Toastie trailer', effect, cashflow, gain: 60_000 })
  expect(at('grow', 220)).toBe('Toastie trailer now earns you £220 more each month.')
  expect(at('shrink', -90)).toBe('Toastie trailer now earns you £90 less each month.')
  expect(at('close', -230)).toBe('Toastie trailer has closed. You lose its £230 a month.')
  expect(at('float', 0)).toBe('The bell rings. Toastie trailer is on the stock market, and you raised £60,000.')
})

it('warns that a start-up may close, and gives a flotation its real name', () => {
  expect(stageReward(card({ kind: 'company', effect: 'grow', cashflow: 220 }), player())).toContain('Start-ups sometimes close.')
  const float = (gain: number) => stageReward(card({ kind: 'company', effect: 'float', gain }), player())
  expect(float(60_000)).toMatch(/^This is a flotation, or IPO, on the junior market for small companies\. It raises £60,000 in cash\./)
  expect(float(300_000)).toMatch(/^This is a flotation, or IPO\. It raises £300,000/)
})

it('says that going out is a choice, and when no more stamps are needed', () => {
  const visit = card({ kind: 'visit', cost: 60_000, place: { id: 'x', name: 'Place 1', category: 'bar', lat: 0, lng: 0 } })
  const reward = (count: number) => {
    const me = player({ ring: 'outer', stamps: stamps(count) })
    return offerCopy(visit, me, state([me])).reward
  }
  expect(reward(1)).toBe('It is up to you. Going earns a passport stamp, and you have 1 of the 8 your dream needs.')
  expect(reward(2)).toMatch(/^You already have this stamp/)
  const done = player({ ring: 'outer', stamps: stamps(9).slice(2).concat({ name: 'Elsewhere' }) })
  expect(offerCopy(visit, done, state([done])).reward).toBe('It is up to you. You already have the stamps your dream needs.')
})

it('gives a hotel bill in plain sight, and what it would leave', () => {
  const place = { id: 'g', name: 'The Grove', category: 'hotel' as const, lat: 0, lng: 0 }
  const residency = { place, nightly: 400, nights: 4, cost: 1600, longest: 6, months: [], spent: 0, brought: 0 }
  const reward = (cashflow: number) => offerCopy(card({ kind: 'residency', cost: 1600, place, residency }), player({ finances: monthly(cashflow) })).reward
  expect(reward(700)).toBe('You pay £1,600 now, and £1,600 again every payday from the second one until you check out, for up to 6 months. You would then lose £900 a month. Moving in earns a passport stamp.')
  expect(reward(1600)).not.toContain('lose')
})
