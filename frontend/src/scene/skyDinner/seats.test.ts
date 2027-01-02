import { expect, it } from 'vitest'
import { holdAt } from './guests/life'
import { PEOPLE } from './guests/people'
import { BALCONY, before, FREE, LAMPS, SEATS, TABLE } from './seats'

it('has ten chairs round the table, each facing it, with room behind', () => {
  expect(SEATS).toHaveLength(10)
  for (const { x, z, turn } of SEATS) {
    const out = Math.max(Math.abs(x), Math.abs(z))
    expect(out).toBeGreaterThan(TABLE.half)
    expect(out).toBeLessThan(BALCONY.half - 1)
    expect(Math.sin(turn) * x + Math.cos(turn) * z).toBeLessThan(-TABLE.half)
  }
  SEATS.forEach((a, i) => SEATS.forEach((b, j) => { if (i !== j) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.95) }))
})

it('has nine guests, and keeps the tenth chair for the player', () => {
  expect(PEOPLE).toHaveLength(9)
  expect(new Set(PEOPLE.map(({ seat }) => seat)).size).toBe(9)
  expect(PEOPLE.some(({ seat }) => seat === FREE)).toBe(false)
})

it('lays every place on the cloth, with a lamp that stands in nobody\'s plate', () => {
  for (const [x, z] of [...SEATS.map((seat) => before(seat, 0.25)), ...LAMPS]) expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(TABLE.half - 0.05)
  for (const [x, z] of LAMPS) for (const seat of SEATS) {
    const [px, pz] = before(seat, 0.25)
    expect(Math.hypot(x - px, z - pz)).toBeGreaterThan(0.22)
  }
})

it('has guests who move a little and never jump, and who are still at the lowest level', () => {
  for (const who of PEOPLE.keys()) {
    expect(holdAt(who, 3, 0)).toEqual(holdAt(who, 50, 0))
    let last = holdAt(who, 0, 2)
    for (let second = 0.05; second < 80; second += 0.05) {
      const now = holdAt(who, second, 2)
      for (const key of ['ahead', 'aside', 'turn', 'nod', 'arm'] as const) expect(Math.abs(now[key] - last[key]), `${key} of ${who} at ${second}`).toBeLessThan(0.09)
      expect(Math.abs(now.turn)).toBeLessThan(0.9)
      last = now
    }
  }
})
