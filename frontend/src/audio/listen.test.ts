import { afterEach, expect, it, vi } from 'vitest'

vi.mock('./engine', () => ({ Engine: class { unlock() {} sleep() {} wake() {} } }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

/** The page at an address, with nothing of the game but the sound, and nothing on it pressed yet. */
async function open(pathname: string) {
  const page = new EventTarget()
  const papers = Object.assign(new EventTarget(), { hidden: false })
  vi.stubGlobal('window', page)
  vi.stubGlobal('document', papers)
  vi.stubGlobal('location', { pathname })
  const { audio } = await import('.')
  return { page, papers, audio }
}

it.each(['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])('hears a %s before anything else has loaded', async (press) => {
  const { page, audio } = await open('/')
  const unlock = vi.spyOn(audio, 'unlock')
  page.dispatchEvent(new Event(press))
  expect(unlock).toHaveBeenCalledTimes(1)
})

it('goes quiet out of sight and comes back', async () => {
  const { papers, audio } = await open('/play/K7QMR')
  const sleep = vi.spyOn(audio, 'sleep')
  const wake = vi.spyOn(audio, 'wake')
  papers.hidden = true
  papers.dispatchEvent(new Event('visibilitychange'))
  expect([sleep.mock.calls.length, wake.mock.calls.length]).toEqual([1, 0])
  papers.hidden = false
  papers.dispatchEvent(new Event('visibilitychange'))
  expect([sleep.mock.calls.length, wake.mock.calls.length]).toEqual([1, 1])
})

it('makes no sound on the privacy page', async () => {
  const { page, audio } = await open('/privacy')
  const unlock = vi.spyOn(audio, 'unlock')
  page.dispatchEvent(new Event('click'))
  expect(unlock).not.toHaveBeenCalled()
})
