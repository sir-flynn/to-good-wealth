import { describe, expect, it } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { CHARACTERS } from './describe'
import { residentsOf, seatOf } from './residents'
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
  const seen = (me: string | null) => all.map(({ street }) => seatOf(street, all, me))
  expect(seen('ada')).toEqual([0, 1, 2])
  expect(seen('bot')).toEqual([2, 0, 1])
  expect(seen('cy')).toEqual([1, 2, 0])
  expect(seen(null)).toEqual([0, 1, 2]) // somebody who watches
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
