import { expect, it } from 'vitest'
import type { Approach } from '../../net/protocol'
import { announcement } from './announcement'
import { checkVerdict, clueFacts, lesson, verdict } from './approach'
import { cardMoves } from './cardMoves'
import { card, player, state } from './testState'

type Reveal = NonNullable<Approach['reveal']>

const approach = (patch: Partial<Approach> = {}): Approach => ({
  pays: 2700, fee: 100, clues: [{ key: 'contact', text: 'A new friend online' }, { key: 'promise', text: 'guaranteed' }], ...patch,
})
const offer = (patch: Partial<Approach> = {}, taken = false) =>
  card({ kind: 'approach', title: 'Biscuit Coin', cost: 1800, taken, approach: approach(patch) })
const was = (kind: Reveal['kind'], back: number, taken: boolean, patch: Partial<Reveal> = {}) =>
  offer({ reveal: { kind, title: '', body: '', back, signs: [], ...patch } }, taken)
const sign = { key: 'contact' as const, text: 'A new friend online', note: '' }

it('sets out the clues without judging them', () => {
  expect(clueFacts(approach()).map(({ label, value }) => `${label}: ${value}`)).toEqual([
    'How you heard: A new friend online', 'They say you get back: £2,700, guaranteed',
  ])
})

it('says what each choice was worth', () => {
  expect(verdict(offer())).toBeNull()
  expect(verdict(was('scam', 0, true))).toBe('You put in £1,800 and lost it.')
  expect(verdict(was('paid', 2700, true))).toBe('You put in £1,800 and got £2,700 back, £900 more.')
  expect(verdict(was('flop', 900, true))).toBe('You put in £1,800 and got £900 back, £900 less.')
  expect(verdict(was('scam', 0, false))).toBe('You turned it down and kept £1,800 that would have gone for good.')
  expect(verdict(was('paid', 2700, false))).toBe('You turned it down. Saying yes would have made £900.')
  expect(verdict(was('flop', 900, false), 'Bea')).toBe('Bea turned it down. Saying yes would have lost £900.')
})

it('is kind to anybody who was caught, and fair to anybody who was careful', () => {
  expect(lesson(was('scam', 0, true))).toMatch(/catches careful, clever people/)
  expect(lesson(was('scam', 0, false))).toMatch(/polished/)
  expect(lesson(was('paid', 2700, false, { signs: [sign] }))).toMatch(/^With 1 warning sign, being careful was reasonable/)
})

it('takes a warning from the check into account', () => {
  const check = { clean: false, title: '', body: '' }
  const warned = (kind: Reveal['kind'], taken: boolean, patch: Partial<Reveal> = {}) => {
    const settled = was(kind, 2700, taken, patch)
    return lesson({ ...settled, approach: { ...settled.approach!, check } })
  }
  expect(warned('paid', false)).toBe('The check warned you off, so saying no was reasonable. Checks are sometimes wrong.')
  expect(warned('paid', false, { signs: [sign] })).toMatch(/saying no was reasonable/)
  expect(warned('paid', true)).toMatch(/this time it was wrong/)
  expect(warned('scam', false)).toMatch(/the check caught it/)
  expect(lesson(was('paid', 2700, false))).toMatch(/Saying no to everything has a price too/)
})

it('owns up when the check was wrong', () => {
  const check = { clean: true, title: '', body: '' }
  const reveal = was('scam', 0, true).approach!.reveal!
  expect(checkVerdict(offer({ reveal }))).toBeNull()
  expect(checkVerdict(offer({ check }))).toBeNull()
  expect(checkVerdict(offer({ check, reveal }))).toBe('The check cost £100. It was right.')
  expect(checkVerdict(offer({ check, reveal: { ...reveal, misled: 'They had borrowed a real name.' } }))).toBe('The check cost £100. They had borrowed a real name.')
})

it('offers one decision, then only a way on', () => {
  const me = player()
  expect(cardMoves(offer(), state([me]), me)).toMatchObject({ accept: 'offer', finish: 'Turn it down' })
  expect(cardMoves(was('paid', 2700, false), state([me]), me)).toMatchObject({ accept: null, finish: 'Continue' })
  expect(cardMoves(offer(), state([me], { turnId: 'bea', waiting: ['bea'] }), me).finish).toBeNull()
})

it('reads the result out, even after saying no', () => {
  const me = player({ cash: 1400 })
  expect(announcement(state([me], { card: was('scam', 0, false) }), 'me'))
    .toBe('You turned it down and kept £1,800 that would have gone for good. You have £1,400 left.')
})
