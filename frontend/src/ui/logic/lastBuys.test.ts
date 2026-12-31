import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { lastBuys } from './lastBuys'
import { landmarks, quarters } from './testEmpire'
import { holding, player, race, score, stamps, state } from './testState'

const shop = (id: string, cost: number, adds: number) => holding({ id, name: id, kind: 'business', ways: [{ cost, adds, risk: 0 }] })
const table = (holdings: ReturnType<typeof holding>[], cash: number, patch: Partial<GameState> = {}) => {
  const me = player({ ring: 'outer', cash, holdings })
  return lastBuys(state([me], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '', { pays: 170_000 })], ...patch }), me)
}

it('shows what cash can still do on a last turn, and what it brings', () => {
  const found = table([shop('Bakery', 90_000, 20_000), shop('Kiosk', 10_000, 2000), shop('Dock', 900_000, 90_000)], 100_000)
  expect(found?.buys.map(({ id, points }) => `${id} ${points}`)).toEqual(['Bakery 5', 'Kiosk 0'])
  expect(found?.best).toEqual({ names: ['Bakery'], cost: 90_000, points: 5 })
})

it('finds things that make a step only together, for the least money', () => {
  const found = table([shop('A', 40_000, 6000), shop('B', 30_000, 6000), shop('C', 50_000, 6000)], 100_000)
  expect(found?.buys.every(({ points }) => points === 0)).toBe(true)
  expect(found?.best).toMatchObject({ cost: 70_000, points: 5 })
})

it('promises nothing where nothing can be done', () => {
  expect(table([shop('A', 40_000, 6000)], 50_000)?.best).toBeNull()
  expect(table([], 9_000_000)).toEqual({ buys: [], best: null })
})

it('counts a dream that has been reserved, alone and with everything else', () => {
  const mine = { ring: 'outer' as const, cash: 6_100_000, reserved: 1_000_000, stamps: stamps(8), holdings: [shop('Bakery', 90_000, 20_000)] }
  const at = (patch: Partial<typeof mine>) => {
    const me = player({ ...mine, ...patch })
    return lastBuys(state([me], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '', { pays: 170_000 })] }), me)
  }
  expect(at({})?.best).toEqual({ names: ['Starbonne', 'Bakery'], cost: 6_090_000, points: 25 })
  expect(at({ stamps: stamps(7) })?.best?.names).toEqual(['Bakery'])
  expect(at({ reserved: 0, cash: 9_000_000 })?.best?.names).toEqual(['Bakery'])
})

it('finds the cheapest loans to pay off for whoever would leave The Grind by it', () => {
  const loans = [{ id: 'car', name: 'Car loan', balance: 4000, payment: 100 }, { id: 'card', name: 'Credit card', balance: 1000, payment: 40 }, { id: 'bank', name: 'Bank loan', balance: 5000, payment: 500 }]
  const at = (passive: number, cash = 5000, more = loans) => {
    const me = player({ cash, loans: more, finances: { passive, income: 0, expenses: 1000, cashflow: 0 } })
    return lastBuys(state([me], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '')] }), me)
  }
  expect(at(961, 5000, loans.slice(0, 2))).toEqual({ buys: [expect.objectContaining({ id: 'card', how: 'Pay it off', points: 10 })], best: { names: ['Credit card'], cost: 1000, points: 10 } })
  expect(at(870)).toMatchObject({ buys: [{ id: 'bank', how: 'Pay off some of it' }], best: { cost: 2000 } })
  expect(at(100)).toEqual({ buys: [], best: null })
  expect(at(1001)).toBeNull()
  const dear = [...loans.slice(0, 2), { id: 'dear', name: 'One Question Loans', balance: 3000, payment: 10 }]
  expect(at(961, 5000, dear)?.best).toMatchObject({ names: ['Credit card', 'One Question Loans'], cost: 4000 })
  expect(at(961, 2000, dear)?.best).toBeNull()
})

it('is only for a last turn, before the dice', () => {
  const holdings = [shop('A', 40_000, 60_000)]
  expect(table(holdings, 50_000, { closing: { left: 2 } })).toBeNull()
  expect(table(holdings, 50_000, { phase: 'card' })).toBeNull()
  expect(table(holdings, 50_000, { turnId: 'bea' })).toBeNull()
})

it('weighs up quarters with steps, and says how much of it is for them', () => {
  const docks = holding({ id: 'Docks', name: 'Docks', kind: 'business', quarter: 1, cashflow: 90_000, ways: [{ cost: 50_000, adds: 31_000, risk: 0 }] })
  const found = table([docks], 100_000, { quarters: quarters() })
  expect(found?.buys).toMatchObject([{ id: 'Docks', points: 15, wins: 'the Harbour' }])
  expect(found?.best).toMatchObject({ cost: 50_000, points: 15, inQuarters: 10 })
})

it('promises no quarter for what only makes up for lost ground', () => {
  const docks = (arrived: number) => holding({ id: 'Docks', name: 'Docks', kind: 'business', quarter: 4, cashflow: 60_000, arrived, ways: [{ cost: 50_000, adds: 31_000, risk: 0 }] })
  expect(table([docks(91_000)], 100_000, { quarters: quarters() })?.buys[0].wins).toBeUndefined()
  expect(table([docks(90_000)], 100_000, { quarters: quarters() })?.buys[0].wins).toBe('the Old Town')
})

it('finds two things that win a quarter only together', () => {
  const half = (id: string) => holding({ id, name: id, kind: 'business', quarter: 1, cashflow: 45_000, ways: [{ cost: 10_000, adds: 16_000, risk: 0 }] })
  const found = table([half('A'), half('B')], 100_000, { quarters: quarters(), scores: [score('me', '', { pays: 0 })] })
  expect(found?.buys.map(({ points }) => points)).toEqual([0, 0])
  expect(found?.best).toMatchObject({ names: ['A', 'B'], points: 10 })
})

it('has one part of a landmark among them, for whoever can pay for it', () => {
  const me = player({ ring: 'outer', cash: 100_000, holdings: [shop('Bakery', 90_000, 20_000)], building: { cost: 60_000, bought: 0, most: 5 } })
  const found = (who: typeof me) => lastBuys(state([who], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '', { pays: 170_000 })], landmarks: landmarks() }), who)
  expect(found(me)?.buys.map(({ name, points }) => `${name} ${points}`)).toEqual(['Bakery 5', 'The Workshop 5'])
  expect(found(me)?.best).toMatchObject({ names: ['The Workshop'], cost: 60_000, points: 5 })
  expect(found({ ...me, cash: 200_000 })?.best).toMatchObject({ cost: 150_000, points: 10 })
  expect(found({ ...me, building: { cost: 60_000, bought: 5, most: 5 } })?.buys).toHaveLength(1)
})
