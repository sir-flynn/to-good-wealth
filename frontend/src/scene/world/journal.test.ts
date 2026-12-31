import { afterEach, expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { player, race, state } from '../../ui/logic/testState'

const journal = { code: 'ABCD', round: 3, flown: [{ place: 'a', round: 3 }], been: ['a'] }
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

it('is kept across a reload of the page', async () => {
  const kept = new Map<string, string>()
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
  ;(await import('./journal')).keepJournal(journal)
  vi.resetModules()
  expect((await import('./journal')).readJournal()).toEqual(journal)
})

it('still counts where nothing can be stored', async () => {
  const no = () => { throw new Error('private') }
  vi.stubGlobal('sessionStorage', { getItem: no, setItem: no })
  const { keepJournal, readJournal } = await import('./journal')
  expect(readJournal()).toBeNull()
  keepJournal(journal)
  expect(readJournal()).toEqual(journal)
})

it('takes anything of another shape for no journal at all', async () => {
  const { journalIn } = await import('./journal')
  expect(journalIn(JSON.stringify(journal))).toEqual(journal)
  const wrong = [
    null, '', '{', 'null', '7', '[]', '{}', '"ABCD"',
    ...[{ code: 7 }, { round: '3' }, { round: -1 }, { round: null }, { flown: null }, { flown: {} }, { flown: [null] }, { flown: [{ place: 'a' }] }, { flown: [{ place: 1, round: 3 }] }, { been: 'a' }, { been: [1] }, { been: undefined }].map(change => JSON.stringify({ ...journal, ...change })),
  ]
  for (const stored of wrong) expect(journalIn(stored), String(stored)).toBeNull()
})

it('is begun anew with each game, though nothing of the world is on the page in the lobby', async () => {
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {} })
  const { keepJournal, readJournal } = await import('./journal')
  const { useGame } = await import('../../net/store')
  const at = (patch: Partial<GameState>) => useGame.setState({ state: state([player()], { race: race({ round: 3 }), phase: 'roll', ...patch }) })
  for (const next of [{ phase: 'lobby' }, { race: race({ round: 1 }) }, { code: 'WXYZ' }] as Partial<GameState>[]) {
    at({})
    keepJournal(journal)
    at({ turnNo: 2 })
    at({ phase: 'over' })
    expect(readJournal()).toBe(journal)
    at(next)
    at({ ...next, phase: 'roll', race: race({ round: 40 }) })
    expect(readJournal()).toMatchObject({ flown: [], been: [] })
  }
})
