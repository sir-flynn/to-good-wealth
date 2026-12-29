import { expect, test } from 'vitest'
import type { Craze, Legacy } from '../../net/protocol'
import { forTheBuyer, forTheRest } from './dreamNews'
import { scoreLine } from './fame'
import { fameStory, legacyStory, newLegacy } from './legacy'
import { card, player, stamps, state } from './testState'

const legacy: Legacy = { name: 'The Plain Bill', line: 'What you owe, on one side of paper.', by: 'Bea', byId: 'bea', colour: '', turn: 5, worth: 7000, saved: 4310 }
const [me, bea] = [player(), player({ id: 'bea', name: 'Bea' })]
const craze = (patch: Partial<Craze>): Craze => ({ name: 'The Plain Bill', caption: '', minutes: 60, left: 0, past: [], ...patch })

test('a gift is news for a round, until it is read, and for its maker only after their own card', () => {
  const now = (patch = {}) => state([me, bea], { phase: 'roll', turnNo: 5, legacy, ...patch })
  expect(newLegacy(now(), me, false)).toBe(legacy)
  expect(newLegacy(now({ turnNo: 7 }), me, false)).toBe(legacy)
  expect(newLegacy(now({ turnNo: 8 }), me, false)).toBeNull()
  expect(newLegacy(now(), me, true)).toBeNull()
  expect(newLegacy(now({ legacy: null }), me, false)).toBeNull()
  const shown = card({ kind: 'craze', craze: { step: 4, how: '', ladder: [], answers: [] } })
  expect(newLegacy(now({ card: shown }), bea, false)).toBeNull()
  expect(newLegacy(now({ card: shown }), me, false)).toBe(legacy)
  expect(newLegacy(now(), bea, false)).toBe(legacy)
})

test('the news says what was given, and what it could have been sold for', () => {
  expect(legacyStory(legacy, me)).toBe('What you owe, on one side of paper. Bea could have sold it for £7,000.')
  expect(legacyStory(legacy, bea)).toBe('What you owe, on one side of paper. You could have sold it for £7,000.')
})

test('the last screen tells how it went, whoever won and whoever has left', () => {
  expect(fameStory(state([me], { legacy }), 'me')).toBe('This was the game that gave the world the Plain Bill. Bea started it, and it saved this table £4,310.')
  expect(fameStory(state([me], { legacy: { ...legacy, saved: 0 } }), 'bea')).toBe('This was the game that gave the world the Plain Bill. You started it.')
  const story = (patch: Partial<Craze>, reader = 'me') => fameStory(state([me, { ...bea, craze: craze(patch) }]), reader)
  expect(story({ ended: 'sold' })).toBe('Bea had an hour of fame, and sold it.')
  expect(story({ ended: 'kept', minutes: 120 }, 'bea')).toBe('You were famous for good, and kept it.')
  expect(story({ minutes: 30 })).toBe('Bea had 30 minutes of fame, and the game ended first.')
  expect(fameStory(state([me, bea]), 'me')).toBeNull()
})

test('the points for it are named', () => {
  const score = { playerId: 'bea', name: 'Bea', freedom: 20, dream: 0, stamps: 0, reputation: 0, lasting: 15, total: 35 }
  expect(scoreLine(score, state([me, bea], { legacy }))).toBe('20 for leaving The Grind and 15 for the Plain Bill')
})

test('saying nothing is remembered on the day of the dream', () => {
  const closing = { least: 8, most: 14, worth: { freedom: 20, stamp: 3, reputation: 40 } }
  const score = { name: '', freedom: 20, dream: 0, dreamWorth: 70, stamps: 24, reputation: 30, total: 74 }
  const scores = [{ ...score, playerId: 'me' }, { ...score, playerId: 'bea' }]
  const silent = player({ ring: 'outer', cash: 7_000_000, stamps: stamps(8), craze: craze({ ended: 'silent', mark: 10 }) })
  const said = (facts: { words: string }[]) => facts.map(({ words }) => words).join(' ')
  expect(said(forTheRest(state([silent, bea], { closing, scores }), silent, bea))).toContain('and 30 for reputation.')
  const buyer = { ...silent, dreamTurn: 1, fame: { reputation: 30, style: 'builder' as const, name: '', about: '', why: '', since: 1, past: [] } }
  expect(said(forTheBuyer(state([buyer, bea], { closing, scores }), buyer))).toContain('Saying nothing about that bad offer cost you 10.')
})
