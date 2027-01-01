import { expect, test } from 'vitest'
import type { Craze, CrazeCard } from '../../net/protocol'
import { announcement } from './announcement'
import { cardMoves } from './cardMoves'
import { crazeHint, crazeResult, fameStatus, isBeingGiven, isLongRead, timeInHand, turnsSoFar, worthLine } from './craze'
import { playerStatus } from './status'
import { card, player, state } from './testState'

const craze = (patch: Partial<Craze> = {}): Craze => ({ name: 'The Plain Bill', caption: '', minutes: 30, left: 1, past: [], ...patch })
const famous = (patch: Partial<Craze> = {}) => player({ craze: craze(patch) })
const face = (outcome?: Partial<NonNullable<CrazeCard['outcome']>>, step: CrazeCard['step'] = 2): CrazeCard => ({
  step, how: '', answers: [{ label: 'Sign it', detail: 'You get £3,000', cash: 3000 }],
  ladder: [
    { minutes: 15, name: '15 minutes', worth: 'nothing yet' }, { minutes: 30, name: '30 minutes', worth: '£3,000' },
    { minutes: 60, name: 'An hour', worth: '£7,000' }, { minutes: 120, name: 'For good', worth: '£10,000' },
  ],
  outcome: outcome && { chosen: 0, before: 30, minutes: 30, doubled: false, text: 'It rained.', why: 'Weather.', ...outcome },
})

test('says how long somebody has and what is left to use it', () => {
  expect(timeInHand(famous(), true)).toBe('You have 30 minutes of fame, and one turn left to use it.')
  expect(timeInHand(famous({ minutes: 60, left: 2 }), false)).toBe('Marlowe has an hour of fame, and two turns left to use it.')
  expect(timeInHand(famous({ minutes: 120, left: 0 }), false)).toBe('Marlowe is famous for good, and has to decide whose it is now.')
  expect(timeInHand(famous({ left: 0, spoiled: true }), true)).toBe('You signed a bad offer, and have yet to answer for it.')
  expect(crazeHint(famous())).toContain('People will reach you before anything on the board does.')
  for (const nobody of [player(), famous({ ended: 'sold' })]) {
    expect(timeInHand(nobody, true)).toBeNull()
    expect(crazeHint(nobody)).toBeNull()
    expect(fameStatus(nobody)).toBeNull()
  }
})

test('shows the time in the player strip while it lasts, but never in place of whose turn it is', () => {
  const [me, bea] = [player(), player({ id: 'bea', craze: craze() })]
  expect(playerStatus(bea, state([me, bea]), 'me')).toBe('30 minutes of fame')
  expect(playerStatus({ ...bea, craze: craze({ minutes: 60 }) }, state([me, bea]), 'me')).toBe('An hour of fame')
  expect(playerStatus({ ...bea, craze: craze({ minutes: 120 }) }, state([me, bea]), 'me')).toBe('Famous for good')
  expect(playerStatus({ ...bea, craze: craze({ ended: 'kept' }) }, state([me, bea]), 'me')).toBe('The Grind')
  expect(playerStatus(bea, state([me, bea], { turnId: 'bea' }), 'me')).toBe('Their turn')
})

test('sets what stopping now is worth beside the next doubling', () => {
  expect(worthLine(face(), 15)).toBe('At 30 minutes: £3,000.')
  expect(worthLine(face(), 30)).toBe('Worth £3,000. At an hour: £7,000.')
  expect(worthLine(face(), 60)).toBe('Worth £7,000. For good: £10,000.')
})

test('names every result', () => {
  const result = (outcome: Parameters<typeof face>[0], patch: Partial<Craze> = {}, mine = true) => crazeResult(face(outcome), famous(patch), mine)
  expect(result({ doubled: true, minutes: 60 })).toBe('Your time doubles: an hour.')
  expect(result({ doubled: true, minutes: 120 }, {}, false)).toBe('Marlowe\'s time doubles: for good.')
  expect(result({ minutes: 15 }, { ended: 'faded' })).toBe('Your time stays at 15 minutes.')
  expect(result({ spoiled: true })).toBe('It ends here, but you will hear about it next turn.')
  expect(result({ spoiled: true }, {}, false)).toBe('It ends here, but Marlowe will hear about it next turn.')
  expect(result({}, { ended: 'home' })).toBe('It ends here.')
  expect(result({ chosen: -1 }, { ended: 'sold' })).toBe('It ends here.')
  expect(result({}, { ended: 'given' })).toBe('You gave it to everybody.')
  expect(result({}, { ended: 'righted' }, false)).toBe('Marlowe put it right.')
})

test('looks back at the turns, and says which one ended it', () => {
  const past = [{ title: '', chose: 'Set it up', doubled: true }, { title: '', chose: 'Sign it', doubled: false }]
  expect(turnsSoFar(craze({ past }))).toBe('Set it up, doubled. Sign it, stayed.')
  expect(turnsSoFar(craze({ past, spoiled: true }))).toBe('Set it up, doubled. Sign it, ended it.')
})

test('asks for an answer once, then for nothing but Carry on', () => {
  const me = famous()
  const asked = card({ kind: 'craze', craze: face() })
  expect(cardMoves(asked, state([me]), me).accept).toBe('answer')
  expect(cardMoves({ ...asked, taken: true }, state([me]), me)).toMatchObject({ accept: null, finish: 'Carry on' })
  expect(cardMoves(asked, state([me], { waiting: ['bea'], turnId: 'bea' }), me).finish).toBeNull()
})

test('tells a screen reader who has been reached, and what came of it', () => {
  const now = (outcome?: Parameters<typeof face>[0]) =>
    state([famous()], { card: card({ kind: 'craze', title: 'The post has arrived', taken: Boolean(outcome), craze: face(outcome) }), lastRoll: { seq: 1, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4 } })
  expect(announcement(now(), 'me')).toBe('You rolled 4. You have 30 minutes of fame, and one turn left to use it. The post has arrived. Waiting for you.')
  expect(announcement(now({ doubled: true, minutes: 60 }), 'me')).toBe('Your time doubles: an hour. It rained.')
  expect(announcement(now({ doubled: true, minutes: 60 }), 'bea')).toBe('Marlowe\'s time doubles: an hour. Marlowe was told: It rained.')
})

const legacy = { name: 'The Plain Bill', line: '', by: 'Marlowe', byId: 'me', colour: '', turn: 1, worth: 7000, saved: 0 }

test('tells everybody else what a gift changes, and keeps the story for whoever made it', () => {
  const now = state([famous({ minutes: 120, left: 0, ended: 'given' })], { legacy, card: card({ kind: 'craze', taken: true, craze: face({ minutes: 120 }, 4) }) })
  expect(announcement(now, 'me')).toBe('You gave it to everybody. It rained.')
  expect(announcement(now, 'bea')).toBe('Marlowe gave it to everybody. Every bill is halved for everybody, and so is putting a letter right, for the rest of the game.')
})

test('a question from the press takes more room once a dream adds a fourth answer', () => {
  const asked = (...answers: string[]) => state([player()], { card: card({ kind: 'publicity', publicity: { answers } }) })
  expect(isLongRead(asked('Yes', 'No', 'Perhaps'), false)).toBe(false)
  expect(isLongRead(asked('Yes', 'No', 'Perhaps', 'Nobody is in'), false)).toBe(true)
})

test('a gift hands the room for its card back to the board', () => {
  const at = (outcome?: Parameters<typeof face>[0], patch = {}) => state([famous()], { card: card({ kind: 'craze', craze: face(outcome) }), ...patch })
  expect(isLongRead(at(), false)).toBe(true)
  expect(isLongRead(at({}), false)).toBe(true)
  expect([isBeingGiven(at({}, { legacy })), isLongRead(at({}, { legacy }), false)]).toEqual([true, false])
  expect(isBeingGiven(state([famous()], { legacy, card: card({ kind: 'bill' }) }))).toBe(false)
})
