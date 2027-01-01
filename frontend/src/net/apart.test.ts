import { expect, test } from 'vitest'
import { player, state } from '../ui/logic/testState'
import { apart, bare, setApart } from './apart'

const bea = player({ id: 'bea', name: 'bea' })

test('a name that is written from the right is set apart in every sentence, and no other name is touched', () => {
  const [avi, bo] = ['אבי', 'בר "Bo" (אבי)']
  const named = { ...state([]), players: [{ ...bea, name: avi }, { ...bea, name: bo }, bea], log: [{ seq: 1, text: `${avi} rolled 4.` }, { seq: 2, text: `bea sent ${bo} a seat.` }] }
  const { state: told, own } = setApart({ state: named, own: { player: player({ id: 'me', name: avi }) } })
  expect(told.players.map(({ name }) => name)).toEqual([`\u2068${avi}\u2069`, `\u2068${bo}\u2069`, 'bea'])
  expect(told.log.map(({ text }) => text)).toEqual([`\u2068${avi}\u2069 rolled 4.`, `bea sent \u2068${bo}\u2069 a seat.`])
  expect(own?.player?.name).toBe(`\u2068${avi}\u2069`)
  const plain = { state: { ...named, players: [bea] } }
  expect(setApart(plain)).toBe(plain)
  expect(bare(apart(avi))).toBe(avi)
})
