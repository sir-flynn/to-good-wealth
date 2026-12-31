import { expect, it } from 'vitest'
import type { Holding, Player } from '../../net/protocol'
import { describeTown } from './describe'
import { publicTown } from './publicTown'

const flat: Holding = {
  id: 'holding-1', kind: 'property', class: 'flat', name: 'Studio flat', price: 90_000, mortgage: 80_000, cashflow: 100, qty: 1, plot: 0, level: 1,
}
const player = (more: Partial<Player> = {}) => ({ ring: 'inner', children: 1, holdings: [flat], ...more }) as Player

it('takes what stands in a town, and leaves shares out', () => {
  const holdings: Holding[] = [
    flat,
    { ...flat, id: 'b', kind: 'business', class: 'cafe', name: 'Station cafe', plot: 2, level: undefined, stage: 2, snag: 'The oven belongs to next door.', works: { level: 1, started: 3, left: 2, cost: 900 } },
    { ...flat, id: 'c', kind: 'shares', class: 'DRZL', name: 'Drizzle & Daughters', plot: undefined },
    { ...flat, id: 'd', kind: 'hotel', class: 'hotel', name: 'A hotel', plot: undefined, placeId: 'the-gleneagles-hotel', space: 4 },
  ]
  expect(publicTown(player({ ring: 'outer', holdings }))).toEqual({
    goodLife: true, children: 1, stakes: ['the-gleneagles-hotel'],
    holdings: [
      { plot: 0, kind: 'property', name: 'Studio flat', class: 'flat', stage: 0, level: 1, runDown: false, works: null, garden: [] },
      { plot: 2, kind: 'business', name: 'Station cafe', class: 'cafe', stage: 2, level: 0, runDown: true, works: { cheap: false, stopped: false }, garden: [] },
    ],
  })
})

/** Everything about a player that a town could give away, all of it present. `Mine` and the scores are not here at all: they are never part of a player. */
const SECRETS = {
  cash: 123_456, cashMoves: [{ amount: -9, why: 'a letter' }], finances: { net: 1 }, credit: { score: 3 }, insurance: { until: 9 }, missed: { what: 'x' }, partner: { name: 'Sam' },
  owing: 7000, reserved: 90_000, grounds: [{ why: 'x' }], gifts: [{ from: 'b' }], fame: { value: 12 }, goodwill: 2, relying: [{ who: 'x' }], pension: { pot: 5 },
  points: 88, score: 88, letters: ['sealed'],
} as unknown as Partial<Player>
const SECRET_OF_A_HOLDING = { price: 1, worth: 2, mortgage: 3, cashflow: 4, quick: 5, quickTax: 6, base: 7, paid: 8, ways: [{ cost: 1, adds: 2, risk: 3 }], hidden: 'a bill to come' } as unknown as Partial<Holding>

it('describes the same town with every secret present and with none', () => {
  const plain = describeTown(1, 'canal', publicTown(player()))
  const full = describeTown(1, 'canal', publicTown(player({ ...SECRETS, holdings: [{ ...flat, ...SECRET_OF_A_HOLDING }] })))
  expect(full).toEqual(plain)
})

it('says that something is wrong with a building, but not what', () => {
  const told = JSON.stringify(describeTown(1, 'canal', publicTown(player({ holdings: [{ ...flat, snag: 'The roof is on loan.' }] }))))
  expect(told).toContain('"runDown":true')
  expect(told).not.toContain('loan')
})
