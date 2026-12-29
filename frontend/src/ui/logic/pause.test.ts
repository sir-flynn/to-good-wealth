import { expect, it } from 'vitest'
import type { Pause } from '../../net/protocol'
import { announcement } from './announcement'
import { callFor } from './call'
import { isAskedToPause, pausedWords, stillToAgree } from './pause'
import { player, state } from './testState'

const asked: Pause = { byId: 'bea', agreed: ['bea'], on: false, until: 60_000 }
const others = [player({ id: 'bea', name: 'Bea' }), player({ id: 'cal', name: 'Cal', connected: false }), player({ id: 'bot', name: 'Juno', bot: true })]
const table = (pause?: Pause) => state([player(), ...others], { phase: 'roll', pause })

it('asks everybody who has not answered, and waits only for people who are here', () => {
  expect(isAskedToPause(table(asked), 'me')).toBe(true)
  expect(isAskedToPause(table(asked), 'bea')).toBe(false)
  expect(isAskedToPause(table(), 'me')).toBe(false)
  expect(stillToAgree(table(asked), asked)).toBe('Marlowe')
})

it('calls a player out of a sheet to answer, and leaves them in peace during a pause', () => {
  expect(callFor(table(asked), 'me', false)).toMatchObject({ words: 'Bea asks to pause the game', deadline: 60_000 })
  expect(callFor(table(asked), 'bea', false)).toBeNull()
  expect(callFor(table({ ...asked, on: true }), 'me', false)).toBeNull()
})

it('is announced', () => {
  expect(announcement(table(asked), 'me')).toBe('Bea asks to pause the game.')
  expect(announcement(table({ ...asked, on: true }), 'me')).toBe('The game is paused.')
  expect(announcement(table(), 'me')).toBe('Your turn. Roll to move.')
})

it('says who asked, unless they have left, and how long is left', () => {
  const on = { ...asked, on: true }
  expect(pausedWords(table(on), on, 'me', 1_741)).toBe('Bea asked for this. Anybody can resume. It carries on by itself in 30 minutes.')
  expect(pausedWords(table(on), on, 'bea', 30)).toContain('You asked for this. Anybody can resume. It carries on by itself in a minute.')
  expect(pausedWords(state([player()]), on, 'me', 100)).toBe('Anybody can resume. It carries on by itself in 2 minutes.')
})
