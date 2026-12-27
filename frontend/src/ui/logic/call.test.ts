import { expect, it } from 'vitest'
import { callFor, newsSince } from './call'
import { card, player, state } from './testState'

const table = [player(), player({ id: 'bea', name: 'Bea' })]
const theirs = state(table, { phase: 'roll', turnId: 'bea', waiting: [] })
const mine = state(table, { phase: 'roll', turnNo: 2, waiting: [] })
const known = (now: Parameters<typeof callFor>[0]) => callFor(now, 'me', false)?.key

it('calls for a roll, a choice and a card, and only from whoever they belong to', () => {
  expect(callFor(theirs, 'me', false)).toBeNull()
  expect(callFor(theirs, 'bea', false)?.words).toBe('Your turn')
  expect(callFor(mine, 'me', false)).toMatchObject({ title: 'Your turn', words: 'Your turn', action: 'Go and roll' })
  expect(callFor({ ...mine, phase: 'choose' }, 'me', false)?.words).toBe('You have a deal to choose')
  expect(callFor({ ...mine, phase: 'card', card: card({}), waiting: ['me'] }, 'me', false)?.words).toBe('Your card is waiting')
})

it('calls for an answer to somebody else\'s card, until it is given', () => {
  const asked = state(table, { turnId: 'bea', card: card({ kind: 'market' }), waiting: ['bea', 'me'] })
  expect(callFor(asked, 'me', false)).toMatchObject({ title: 'Your answer', words: "Bea's card needs your answer" })
  expect(callFor({ ...asked, waiting: ['bea'] }, 'me', false)).toBeNull()
})

it('waits for the pieces to settle, and has nothing to say once the game is over', () => {
  expect(callFor(mine, 'me', true)).toBeNull()
  expect(callFor({ ...mine, phase: 'over' }, 'me', false)).toBeNull()
})

it('is news only if the waiting began after the sheet was opened', () => {
  const turn = callFor(mine, 'me', false)
  expect(newsSince(known(theirs), turn)).toBe(turn)
  expect(newsSince(known(mine), turn)).toBeNull()
  expect(newsSince(known(mine), callFor({ ...mine, phase: 'choose' }, 'me', false))?.words).toBe('You have a deal to choose')
  expect(newsSince(known(mine), null)).toBeNull()
})

it('does not call again when something is borrowed or repaid along the way', () => {
  const richer = { ...mine, players: [player({ cash: 9000 }), table[1]] }
  expect(newsSince(known(mine), callFor(richer, 'me', false))).toBeNull()
})
