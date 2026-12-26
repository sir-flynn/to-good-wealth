import type { Card, Dream, GameState, Player, Space, SpaceKind } from '../../net/protocol'
import type { Change } from './cue'

const spaces = (size: number, kinds: Record<number, SpaceKind>, other: SpaceKind): Space[] =>
  Array.from({ length: size }, (_, i) => ({ kind: kinds[i] ?? other, label: '' }))

const inner = spaces(24, { 0: 'payday', 8: 'payday', 16: 'payday', 2: 'splurge', 7: 'bill' }, 'opportunity')
const outer = spaces(32, { 0: 'payday', 8: 'payday', 4: 'dream' }, 'venture')
outer[4].dreamId = 'vegas-modest'

const dream: Dream = { id: 'vegas-modest', name: '', location: '', blurb: '', value: 19_000_000, price: 4_000_000, stamps: 8, lat: 0, lng: 0 }

export const player = (id: string, patch: Partial<Player> = {}): Player => ({
  id, name: id, colour: '#F4E9EF', piece: 'roadster', bot: false, connected: true, dreamId: dream.id, profession: '', ring: 'inner',
  pos: 0, cash: 5000, salary: 3000, tax: 500, living: 1500, perChild: 200, children: 0, loans: [], holdings: [], stamps: [],
  skipTurns: 0, boostTurns: 0, outerIncome: 0, escapedTurn: 0, finances: { passive: 0, income: 3000, expenses: 2000, cashflow: 1000 }, ...patch,
})

export const card = (patch: Partial<Card>): Card => ({ id: 'card-1', kind: 'bill', title: '', body: '', ...patch })

export const game = (patch: Partial<GameState> = {}): GameState => ({
  code: 'ABCD', hostId: 'me', phase: 'roll', turnId: 'me', turnNo: 1, players: [player('me'), player('bea')], dreams: [dream],
  inner, outer, card: null, waiting: [], lastRoll: null, log: [], winnerId: '', winner: null, deadline: 0, ...patch,
})

export const change = (before: GameState, after: GameState, patch: Partial<Change> = {}): Change => ({
  before, after, myId: 'me', motionOf: () => 'drive', calm: false, ...patch,
})
