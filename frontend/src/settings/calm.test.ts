import { afterEach, expect, it, vi } from 'vitest'

vi.mock('./device', () => ({ readDevice: () => ({ renderer: '' }), guessLevel: () => 'low', highestLevel: () => 'high', isCramped: () => false }))

/** The settings as a page opens, with what the browser has kept and what the system asks for. */
async function opened(kept: boolean, system: boolean): Promise<boolean> {
  vi.resetModules()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('matchMedia', () => ({ matches: system }))
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ state: { reducedMotion: kept }, version: 0 }), setItem() {}, removeItem() {} })
  return (await import('./store')).useSettings.getState().reducedMotion
}
afterEach(() => { vi.unstubAllGlobals() })

it('has less motion when either the player or the system asks for it', async () => {
  expect([await opened(false, false), await opened(true, false), await opened(false, true)]).toEqual([false, true, true])
})
