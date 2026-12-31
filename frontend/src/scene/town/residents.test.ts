import { describe, expect, it } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { CHARACTERS } from './describe'
import { clearIn } from './clearest'
import { placeOf, placesFor, residentsOf, streetsOf } from './residents'
import { characterOn, townSeed } from './seed'

const player = (id: string, street?: number, more: Partial<Player> = {}) => ({ id, street, colour: '#9DB8AE', piece: 'yacht', ring: 'inner', children: 0, holdings: [], bot: false, ...more }) as unknown as Player
const table = [player('ada', 0), player('bot', 1, { bot: true }), player('cy', 2)]
const streets = (residents: { id: string; street: number }[]) => residents.map(({ id, street }) => `${id} ${street}`)

describe('who has a town', () => {
  it('is everybody with a street, bots among them, and nobody in the lobby', () => {
    expect(streets(residentsOf({ players: table }))).toEqual(['ada 0', 'bot 1', 'cy 2'])
    expect(residentsOf({ players: [player('ada')] })).toEqual([])
  })
  it('is still somebody who has left, with their town as it was', () => {
    const before = residentsOf({ players: [table[0], player('bot', 1, { children: 2 }), table[2]] })
    const after = residentsOf({ players: [table[0], table[2]] }, before)
    expect(streets(after)).toEqual(['ada 0', 'bot 1', 'cy 2'])
    expect(after[1]).toEqual(before[1])
  })
})

it('gives everybody their own town in the nearest place, and the rest in the order of play', () => {
  const all = residentsOf({ players: table })
  const seen = (me: string | null) => all.map(({ street }) => placeOf(street, all, me, [5, 4, 3]))
  expect(seen('ada')).toEqual([5, 4, 3])
  expect(seen('bot')).toEqual([3, 5, 4])
  expect(seen('cy')).toEqual([4, 3, 5])
  expect(seen(null)).toEqual([5, 4, 3]) // somebody who watches
})

describe('the seed', () => {
  const outer = [{ kind: 'visit', label: 'x', place: { id: 'bay' } }, { kind: 'dream', label: 'y', dreamId: 'starbonne' }] as unknown as GameState['outer']
  it('is the server’s own as soon as it sends one, even 0', () => {
    expect(townSeed({ outer, townSeed: 41 })).toBe(41)
    expect(townSeed({ outer, townSeed: 0 })).toBe(0)
  })
  it('never goes by the room’s code, nor by a price that changes during the game', () => {
    const seed = townSeed({ outer })
    expect(townSeed({ outer: outer.map((space) => ({ ...space, price: 5, ownerId: 'ada' })), code: 'K7QMR' } as unknown as GameState)).toBe(seed)
    expect(townSeed({ outer: [...outer].reverse() })).not.toBe(seed)
  })
  it('deals six different kinds of town, and not always in one order', () => {
    const dealt = (seed: number) => [0, 1, 2, 3, 4, 5].map((street) => characterOn(street, seed))
    for (let seed = 0; seed < 50; seed++) expect(dealt(seed).toSorted()).toEqual([...CHARACTERS].sort())
    expect(new Set(Array.from({ length: 50 }, (_, seed) => dealt(seed).join())).size).toBeGreaterThan(20)
  })
})

it('leaves everybody where they were when somebody leaves, for a page that saw it and for one opened after', () => {
  const four = [...table, player('dee', 3)]
  const all = residentsOf({ players: four })
  const places = placesFor(streetsOf({ streets: 4 }, all), [1, 1, 1, 1, 1, 1])
  const where = (residents: typeof all, dealt: number[]) => Object.fromEntries(residents.map(({ id, street }) => [id, placeOf(street, residents, 'bot', dealt)]))
  for (const gone of ['ada', 'cy', 'dee']) {
    const later = residentsOf({ players: four.filter(({ id }) => id !== gone) })
    const { [gone]: _, ...rest } = where(all, places)
    expect(where(later, placesFor(streetsOf({ streets: 4 }, later), [1, 1, 1, 1, 1, 1]))).toEqual(rest)
  }
  expect(streetsOf({}, residentsOf({ players: table }))).toBe(3) // a server that does not say
})

describe('the places of a table', () => {
  it('are the nearest of those that can be seen well, from the best one round', () => {
    expect(placesFor(6, [0, 0, 0, 0, 0, 0])).toEqual([5, 4, 3, 2, 1, 0])
    expect(placesFor(2, [0, 0, 0.1, 1, 1, 0.85])).toEqual([5, 4])
    expect(placesFor(2, [0, 0, 0.1, 1, 1, 0.3])).toEqual([4, 3])
    expect(placesFor(3, [0, 0, 0.1, 1, 1, 0.3])).toEqual([4, 3, 5])
    expect(placesFor(6, [0, 0, 0.1, 1, 1, 0.3])).toEqual([4, 3, 2, 1, 0, 5])
  })
  it('are all different, for any number of players', () => {
    for (let count = 2; count <= 6; count++) expect(new Set(placesFor(count, [0, 0.3, 0.1, 0.7, 1, 0.3])).size).toBe(count)
  })
})

/** The whole island, not only its middle: the shore and the roofs, clear of the panels, the edges, the house and the dreams. */
it.each([
  [1024, 768, 'laptop'], [1180, 820, 'laptop'], [1280, 720, 'laptop'], [1280, 800, 'laptop'], [1366, 768, 'laptop'], [1440, 900, 'laptop'], [1920, 1080, 'laptop'], [2560, 1080, 'laptop'], [844, 390, 'landscape'], [932, 430, 'landscape'],
] as const)('shows at least four fifths of my own town in a window of %i by %i, and no other much better', (width, height, layout) => {
  const clear = clearIn(width, height, layout)
  const [mine] = placesFor(6, clear)
  expect(clear[mine]).toBeGreaterThanOrEqual(0.8)
  expect(Math.max(...clear) - clear[mine]).toBeLessThan(0.2)
})

it('gives my own town the place that shows most in the wide view of an upright phone', () => {
  const clear = clearIn(390, 844, 'portrait')
  expect(clear[placesFor(6, clear)[0]]).toBe(Math.max(...clear))
  expect(Math.max(...clear)).toBeGreaterThan(0)
})
