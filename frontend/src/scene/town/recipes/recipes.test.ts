import { beforeAll, describe, expect, it, vi } from 'vitest'
import gifts from '../../../../../backend/internal/game/content/gifts.json'
import { type Base, buildingFor, cardTitles } from '../cards'
import type { Town } from '../describe'
import { Bag } from '../kit/bag'
import { dice } from '../kit/dice'
import { K, OPENING } from '../kit/inks'
import { styleOf } from '../styles'
import { fetchAll, GRAND, ON_A_PLOT } from '../fetched'
import { ON_LINE, ON_PLOT } from '../works'
import { BASES, drawBuilding, saysOf } from './all'
import type { Stand } from './stand'
import { GIFTS, dress } from './state'
import { TELLS } from './tells'

beforeAll(fetchAll)

const standFor = (deal: string, more: Partial<Stand> = {}): Stand => ({
  r: dice(5), style: styleOf('harbour', 3), colour: '#C0503F', wide: deal === 'small' ? 7.2 : deal === 'big' ? 9.6 : 14.4, deep: 11, foot: 0.4, taller: 0, party: [false, false],
  building: { stage: 0, level: 0, runDown: false, works: null, garden: [] }, ...more,
})
const buildingOf = (name: string) => ({ ...buildingFor({ name, class: '', kind: 'property' }), name })
const drawn = (name: string, more: Partial<Stand> = {}, least = 0.3) => {
  const bag = new Bag(least)
  const body = drawBuilding(bag, standFor(buildingOf(name).deal, more), buildingOf(name))
  return { bag, body }
}

it('has a recipe for every card there is, and none for a card there is not', () => {
  expect(cardTitles.filter((name) => !Object.hasOwn(TELLS, name))).toEqual([])
  expect(Object.keys(TELLS).filter((name) => !cardTitles.includes(name))).toEqual([])
})

describe('every card', () => {
  it.each(cardTitles)('%s stands on its own ground, whole, and no higher than a town may be', (name) => {
    const { bag, body } = drawn(name)
    expect(bag.triangles).toBeGreaterThan(150)
    expect(bag.positions.every(Number.isFinite) && bag.normals.every(Number.isFinite)).toBe(true)
    const [wide, deep] = [standFor(buildingOf(name).deal).wide, 11]
    let [side, back, front, top] = [0, 0, 0, 0]
    for (let i = 0; i < bag.positions.length; i += 3) {
      const [x, y, z] = bag.positions.slice(i, i + 3)
      side = Math.max(side, Math.abs(x) - wide / 2)
      back = Math.max(back, -z - deep)
      front = Math.max(front, z)
      top = Math.max(top, y)
    }
    expect(side, 'over the side').toBeLessThan(2.4)
    expect(back, 'over the back').toBeLessThan(1.7) // leaves may hang over a wall
    expect(front, 'into the street').toBeLessThan(3.6)
    expect(top).toBeLessThan(24)
    expect(body.top).toBeGreaterThanOrEqual(body.eaves)
  })

  it('looks like no other: no two cards of the same kind are the same drawing', () => {
    const seen = new Map<string, string>()
    for (const name of cardTitles) {
      const { bag } = drawn(name)
      const shape = `${bag.triangles},${bag.positions.reduce((sum, v, i) => sum + v * ((i % 13) + 1), 0).toFixed(3)},${bag.colours.reduce((sum, v) => sum + v, 0).toFixed(3)}`
      expect(seen.get(shape), `${name} is drawn like`).toBeUndefined()
      seen.set(shape, name)
    }
  })

  it('has light in its windows, or a lamp, and throws light on the ground', () => {
    for (const name of cardTitles) expect(drawn(name).bag.glows.length, name).toBeGreaterThan(0)
  })
})

it('gives a street of twelve its twelve front doors', () => {
  const { bag } = drawn('A street of twelve terraces')
  const doors = bag.kinds.filter((kind, i) => kind === K.window && bag.infos[i * 4 + 3] % 16 === OPENING.door)
  expect(doors.length / 4).toBe(12)
})

it('has a building for every kind, and two for what this page has never heard of', () => {
  expect(new Set(cardTitles.map((name) => buildingOf(name).base)).size).toBeGreaterThan(38)
  for (const [base, draw] of Object.entries(BASES)) {
    const bag = new Bag(0.3)
    draw(bag, standFor('good'), {})
    expect(bag.triangles, base).toBeGreaterThan(150)
  }
  expect(saysOf('constructor')).toEqual({})
})

it('leaves small things out of a building seen from far away, and keeps its shape', () => {
  for (const name of cardTitles) {
    const [near, far] = [drawn(name), drawn(name, {}, 1)]
    expect(far.bag.triangles, name).toBeLessThan(near.bag.triangles)
    expect(far.body, name).toEqual(near.body)
  }
})

describe('how a building is getting on', () => {
  const dressed = (more: Parameters<typeof dress>[3]) => {
    const { bag, body } = drawn('Studio flat')
    const before = bag.triangles
    dress(bag, standFor('small'), body, more)
    return bag.triangles - before
  }
  const fine = { stage: 0, works: null, runDown: false, garden: [] }
  it('shows by shape as well as colour, and adds nothing to one that is well', () => {
    expect(dressed(fine)).toBe(0)
    for (const more of [{ runDown: true }, { stage: 2 }, { works: { cheap: true, stopped: false } }, { works: { cheap: false, stopped: false } }, { works: { cheap: false, stopped: true } }]) expect(dressed({ ...fine, ...more }), JSON.stringify(more)).toBeGreaterThan(20)
    expect(dressed({ ...fine, works: { cheap: false, stopped: false } })).toBeGreaterThan(dressed({ ...fine, works: { cheap: false, stopped: true } }))
  })
  it('never boards anything up: a tired building keeps every opening it had', () => {
    const [well, tired] = [false, true].map((runDown) => drawn('Tired guest house', { building: { stage: 0, level: 0, runDown, works: null, garden: [] } }).bag)
    const openings = (bag: Bag) => bag.kinds.filter((kind) => kind === 7).length
    expect(openings(tired)).toBe(openings(well))
  })
  it('has a thing to stand in the garden for every gift there is, and something for one there is not', () => {
    const ids = gifts.ornaments.map(({ id }) => id)
    expect(ids.filter((id) => !Object.hasOwn(GIFTS, id))).toEqual([])
    for (const id of [...ids, 'something new']) expect(dressed({ ...fine, garden: [id] }), id).toBeGreaterThan(10)
  })
})

it('knows what is to be fetched for a town, and fetches no more than that', async () => {
  expect([...ON_A_PLOT].sort()).toEqual(Object.keys(ON_PLOT).sort())
  expect(Object.keys(ON_LINE).filter((name) => ON_A_PLOT.has(name))).toEqual([])
  expect(Object.values(GRAND).sort()).toEqual(Object.keys(await import('./grand')).sort())

  vi.resetModules()
  const afresh = await import('../fetched')
  const town = (works: string[], ...bases: Base[]) => ({ works, blocks: [{ buildings: bases.map((base) => ({ base })) }] }) as unknown as Town
  await afresh.fetchFor(town([], 'flat', 'cafe'))
  expect(afresh.works).toThrow('works')
  expect(afresh.grand).toThrow('grand')
  await afresh.fetchFor(town([], 'flat', 'cinema'))
  expect(afresh.grand()).toHaveProperty('cinema')
  expect(afresh.works).toThrow('works')
  await afresh.fetchFor(town(['fish-market']))
  expect(afresh.works()).toHaveProperty('ON_PLOT')
})
