import { describe, expect, it } from 'vitest'
import { CHARACTERS, PLANS, describeTown } from './describe'
import { inverted, randomTown } from './fixtures'
import type { PublicHolding, PublicTown } from './publicTown'
import { BLOCKS } from './weights'

const thing = (plot: number, name: string, more: Partial<PublicHolding> = {}): PublicHolding => ({
  plot, name, kind: 'property', class: 'flat', stage: 0, level: 0, runDown: false, works: null, garden: [], ...more,
})
const town = (holdings: PublicHolding[], more: Partial<PublicTown> = {}): PublicTown => ({ goodLife: false, children: 0, holdings, stakes: [], ...more })
const SEED = 0xdeadbeef

describe('a town nobody has bought anything in', () => {
  const { blocks, rank, works, home, landmark, oldHouses, travelOffice } = describeTown(SEED, 'harbour', town([]))

  it('is a hamlet with a home, a landmark, some old houses and a garden on every block', () => {
    expect(rank).toBe('hamlet')
    expect(blocks.map(({ at }) => at)).toEqual(Array.from({ length: BLOCKS }, (_, i) => i))
    expect(blocks.every(({ weight, buildings, ground }) => weight === 0 && buildings.length === 0 && ground)).toBe(true)
    expect(home).toMatchObject({ large: false, children: 0 })
    expect(['windmill', 'keep', 'crane']).toContain(landmark)
    expect([2, 3]).toContain(oldHouses)
    expect({ works, travelOffice }).toEqual({ works: [], travelOffice: [] })
  })
})

it('puts each thing on the block of its own number, whatever order it is told of them', () => {
  const things = [thing(3, 'Studio flat'), thing(0, 'Corner laundrette', { kind: 'business' }), thing(7, 'Forty flats in an old mill', { garden: ['gnome', 'arch'] })]
  const told = describeTown(SEED, 'hill', town(things, { stakes: ['b', 'a'] }))
  expect(told.blocks.filter(({ buildings }) => buildings.length).map(({ at, buildings }) => [at, buildings[0].name])).toEqual([[0, 'Corner laundrette'], [3, 'Studio flat'], [7, 'Forty flats in an old mill']])
  expect(describeTown(SEED, 'hill', town(inverted(things), { stakes: ['a', 'b'] }))).toEqual(told)
})

it('changes nothing but its own block when something is sold', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { character, before } = randomTown(seed)
    if (!before.holdings.length) continue
    const [sold, ...rest] = before.holdings
    const [was, is] = [before, { ...before, holdings: rest }].map((each) => describeTown(seed, character, each))
    expect(is.blocks.filter(({ at }) => at !== sold.plot % BLOCKS)).toEqual(was.blocks.filter(({ at }) => at !== sold.plot % BLOCKS))
    const steady = ({ plan, look, landmark, oldHouses, home, travelOffice }: typeof was) => ({ plan, look, landmark, oldHouses, home, travelOffice })
    expect(steady(is)).toEqual(steady(was))
  }
})

it('puts a thirteenth thing in the yard of the first, behind it', () => {
  const { blocks } = describeTown(SEED, 'market', town([thing(12, 'Lock-up garage'), thing(0, 'Studio flat')]))
  expect(blocks).toHaveLength(BLOCKS)
  expect(blocks[0].buildings.map(({ name }) => name)).toEqual(['Studio flat', 'Lock-up garage'])
  expect(blocks[0].weight).toBe(2)
})

it('gives a block back to the same garden once its building has gone', () => {
  const empty = describeTown(SEED, 'fishing', town([])).blocks[4]
  const built = describeTown(SEED, 'fishing', town([thing(4, 'Studio flat')])).blocks[4]
  expect(built).toMatchObject({ ground: empty.ground, look: empty.look })
})

it('adds public works with each rank, in the order they were built, and takes the last first', () => {
  const good = (count: number) => town(Array.from({ length: count }, (_, plot) => thing(plot, 'Forty flats in an old mill', { level: 1 })))
  const told = [1, 2, 3, 6].map((count) => describeTown(SEED, 'harbour', good(count)))
  expect(told.map(({ rank }) => rank)).toEqual(['hamlet', 'town', 'city', 'metropolis'])
  expect(told.map(({ works }) => works)).toEqual([
    [], ['fish-market'], ['fish-market', 'quay-tram', 'customs-house'], ['fish-market', 'quay-tram', 'customs-house', 'harbour-arch'],
  ])
})

it('carries what is happening to a building, and says nothing of its class or price', () => {
  const [{ buildings: [building] }] = describeTown(SEED, 'garden', town([thing(0, 'Studio flat', { runDown: true, works: { cheap: true, stopped: false } })])).blocks
  expect(building).toMatchObject({ base: 'flat', deal: 'small', runDown: true, works: { cheap: true, stopped: false } })
  expect(Object.keys(building).sort()).toEqual(['base', 'deal', 'garden', 'level', 'look', 'name', 'plot', 'runDown', 'stage', 'weight', 'works'])
})

it('uses every plan, and looks different from one game to the next', () => {
  for (const character of CHARACTERS) {
    const towns = Array.from({ length: 400 }, (_, seed) => describeTown(seed, character, town([])))
    expect(new Set(towns.map(({ plan }) => plan)).size).toBe(PLANS)
    expect(new Set(towns.map(({ look }) => look)).size).toBeGreaterThan(395)
  }
})
