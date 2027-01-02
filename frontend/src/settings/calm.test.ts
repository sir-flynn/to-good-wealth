import { afterEach, expect, it, vi } from 'vitest'

vi.mock('./device', () => ({ readDevice: () => ({ renderer: '' }), guessLevel: () => 'low', highestLevel: () => 'high', isCramped: () => false }))

/** A page as it opens, with what the browser has kept, if anything, and what the system asks for. */
async function opened(kept: object | null, system: boolean) {
  vi.resetModules()
  const styles = new Set<string>()
  let store = kept === null ? null : JSON.stringify({ state: kept, version: 0 })
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('innerWidth', 1366)
  vi.stubGlobal('innerHeight', 768)
  vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('matchMedia', () => ({ matches: system }))
  vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'tgw-settings' ? store : null), setItem: (key: string, value: string) => { if (key === 'tgw-settings') store = value }, removeItem() {} })
  vi.stubGlobal('document', { documentElement: { toggleAttribute: (name: string, on: boolean) => (on ? styles.add(name) : styles.delete(name)) } })
  const { useSettings } = await import('./store')
  const { isCalm } = await import('../ui/table/moving/play')
  ;(await import('./calm')).tellStyles()
  return {
    /** The setting, what moves on the table, and the styles of the page, which must always say the same. */
    calm: () => [useSettings.getState().reducedMotion, isCalm(), styles.has('data-calm')],
    choose: (reducedMotion: boolean) => useSettings.getState().set({ reducedMotion }),
    change: (patch: object) => useSettings.getState().set(patch),
    kept: () => JSON.parse(store!).state as object,
  }
}
const all = (calm: boolean) => [calm, calm, calm]
afterEach(() => { vi.unstubAllGlobals() })

it('begins with what the system asks for', async () => {
  expect((await opened(null, false)).calm()).toEqual(all(false))
  expect((await opened(null, true)).calm()).toEqual(all(true))
})

it('goes by the player from the moment they have chosen, whatever the system asks for', async () => {
  for (const chosen of [false, true]) {
    const page = await opened(null, !chosen)
    page.choose(chosen)
    expect(page.calm()).toEqual(all(chosen))
    for (const system of [true, false]) expect((await opened(page.kept(), system)).calm()).toEqual(all(chosen))
  }
})

it('asks the system again each time until they have, whatever else they change', async () => {
  const page = await opened(null, false)
  page.change({ master: 0.3 })
  expect(page.kept()).toMatchObject({ master: 0.3 })
  const again = await opened(page.kept(), true)
  expect(again.calm()).toEqual(all(true))
  again.change({ muted: true })
  expect((await opened(again.kept(), false)).calm()).toEqual(all(false)) // nor is a wish for less kept as if it were theirs
})

it('takes an old true for a choice, and an old false for none', async () => {
  for (const system of [true, false]) {
    expect((await opened({ reducedMotion: true }, system)).calm()).toEqual(all(true))
    expect((await opened({ reducedMotion: false }, system)).calm()).toEqual(all(system))
  }
})
