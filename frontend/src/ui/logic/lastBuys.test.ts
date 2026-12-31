import { expect, it } from 'vitest'
import type { GameState } from '../../net/protocol'
import { lastBuys } from './lastBuys'
import { landmarks, quarters } from './testEmpire'
import { holding, player, race, score, state } from './testState'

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

it('finds two things that win a quarter only together', () => {
  const half = (id: string) => holding({ id, name: id, kind: 'business', quarter: 1, cashflow: 45_000, ways: [{ cost: 10_000, adds: 16_000, risk: 0 }] })
  const found = table([half('A'), half('B')], 100_000, { quarters: quarters(), scores: [score('me', '', { pays: 0 })] })
  expect(found?.buys.map(({ points }) => points)).toEqual([0, 0])
  expect(found?.best).toMatchObject({ names: ['A', 'B'], points: 10 })
})

it('has one part of a landmark among them, for whoever can pay for it', () => {
  const me = player({ ring: 'outer', cash: 100_000, holdings: [shop('Bakery', 90_000, 20_000)], building: { cost: 60_000, bought: 0, most: 5, from: 99 } })
  const found = (who: typeof me) => lastBuys(state([who], { phase: 'roll', race: race(), closing: { left: 1 }, scores: [score('me', '', { pays: 170_000 })], landmarks: landmarks() }), who)
  expect(found(me)?.buys.map(({ name, points }) => `${name} ${points}`)).toEqual(['Bakery 5', 'The Workshop 5'])
  expect(found(me)?.best).toMatchObject({ names: ['The Workshop'], cost: 60_000, points: 5 })
  expect(found({ ...me, cash: 200_000 })?.best).toMatchObject({ cost: 150_000, points: 10 })
  expect(found({ ...me, building: { cost: 60_000, bought: 5, most: 5 } })?.buys).toHaveLength(1)
})
