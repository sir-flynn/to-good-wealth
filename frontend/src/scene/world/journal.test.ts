import { afterEach, expect, it, vi } from 'vitest'

const journal = { code: 'ABCD', flown: [{ place: 'a', round: 3 }], been: ['a'] }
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
