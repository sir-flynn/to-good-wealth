import { expect, it } from 'vitest'
import { player } from '../ui/logic/testState'
import { seatWord, seatWords } from './seatWords'
import { seatOf } from './starting'

const ada = player({ id: 'ada' })
const both = (patch: Partial<typeof ada>, isMe = false, hostId = 'bea') => {
  const one = { ...ada, ...patch }
  const seat = seatOf(one, hostId)
  return [seatWords(one, seat, isMe), seatWord(one, seat, isMe)]
}

it('says where everybody stands, in full and in a word', () => {
  expect(both({})).toEqual(['Still choosing', 'Not yet'])
  expect(both({ ready: true })).toEqual(['Ready', 'Ready'])
  expect(both({ bot: true, ready: true })).toEqual(['Bot', 'Bot'])
  expect(both({ connected: false })).toEqual(['Reconnecting…', 'Away'])
  expect(both({}, false, 'ada')).toEqual(['Host', 'Host'])
})

it('tells a player which is theirs', () => {
  expect(both({}, true)).toEqual(['You, choosing', 'Choosing'])
  expect(both({ ready: true }, true)).toEqual(['You, ready', 'Ready'])
  expect(both({}, true, 'ada')).toEqual(['You, host', 'Host'])
})
