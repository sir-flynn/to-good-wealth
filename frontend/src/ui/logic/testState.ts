import type { Card, Dream, GameState, Holding, Player } from '../../net/protocol'

/** Small builders for the tests in this folder. */
export const dream: Dream = { id: 'starbonne', name: 'Starbonne', location: '', blurb: '', value: 22_000_000, price: 7_000_000, stamps: 8, lat: 0, lng: 0 }

export const player = (patch: Partial<Player> = {}): Player => ({
  id: 'me', name: 'Marlowe', colour: '#F4E9EF', piece: 'roadster', bot: false, connected: true, dreamId: 'starbonne',
  profession: 'Barista', ring: 'inner', pos: 0, cash: 3000, salary: 2000, tax: 200, living: 800, perChild: 90, children: 0,
  loans: [], holdings: [], stamps: [], skipTurns: 0, boostTurns: 0, outerIncome: 0, escapedTurn: 0,
  finances: { passive: 0, income: 2000, expenses: 1000, cashflow: 1000 }, dear: { limit: 6000, room: 6000, price: 200, past: [] }, ...patch,
})

export const state = (players: Player[], patch: Partial<GameState> = {}): GameState => ({
  code: 'ABCD', hostId: 'me', phase: 'card', turnId: 'me', turnNo: 1, players, dreams: [dream],
  inner: [], outer: Array.from({ length: 32 }, (_, i) => (i === 4 ? { kind: 'dream', label: 'Starbonne', dreamId: 'starbonne' } : { kind: 'venture', label: '' })),
  card: null, waiting: ['me'], lastRoll: null, log: [], winnerId: '', winner: null, deadline: 0, ...patch,
})

export const card = (patch: Partial<Card>): Card => ({ id: 'c', kind: 'bill', title: '', body: '', ...patch })

export const holding = (patch: Partial<Holding> = {}): Holding => ({
  id: 'h', kind: 'property', class: 'flat', name: 'Flat', price: 100_001, mortgage: 90_000, cashflow: 200, qty: 1, ...patch,
})

export const stamps = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Place ${i}` }))
