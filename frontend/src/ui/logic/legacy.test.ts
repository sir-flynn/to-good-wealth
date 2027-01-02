import { expect, test } from 'vitest'
import type { Craze, Legacy } from '../../net/protocol'
import { forTheRest } from './dreamNews'
import { sourcesOf } from './points'
import { fameStory, legacyStory, newLegacy } from './legacy'
import { card, player, race, score, state } from './testState'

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
  const named = sourcesOf(score('bea', 'Bea', { freedom: 10, lasting: 5, total: 15 })).map(({ name, points }) => `${name} ${points}`)
  expect(named).toEqual(['Freedom 10', 'Built for everybody 5'])
})

test('somebody who said nothing is promised no points for a name on the day they leave The Grind', () => {
  const scores = [score('me', ''), score('bea', '')]
  const silent = player({ craze: craze({ ended: 'silent', mark: 10 }) })
  const said = (facts: { words: string }[]) => facts.map(({ words }) => words).join(' ')
  const words = said(forTheRest(state([silent, bea], { race: race(), closing: { left: 11 }, scores }), silent, bea))
  expect(words).toContain('Leave The Grind.')
  expect(words).not.toContain('reputation')
})
