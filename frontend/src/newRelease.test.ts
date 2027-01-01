import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mendMissingParts, notYetMissing, otherPageAt, reloadIfReplaced, reloadOnPurpose } from './newRelease'

const page = (entry: string) => new Response(`<script type="module" crossorigin src="/assets/${entry}.js"></script>`)
const reload = vi.fn()
let open = ''
const fails = (payload: unknown) => window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload }))
const ask = vi.fn<(path: string) => Promise<Response>>()

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 })
  reload.mockClear()
  ask.mockReset()
  const kept = new Map<string, string>()
  vi.stubGlobal('sessionStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
  vi.stubGlobal('location', { reload, pathname: '/play/ABCDE' })
  vi.stubGlobal('fetch', ask)
  vi.stubGlobal('window', new EventTarget())
  open = ''
  vi.stubGlobal('document', { querySelector: (what: string) => (what.startsWith('dialog') ? (open && what.includes(open)) || null : { getAttribute: () => '/assets/old.js' }) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('reloads for a new release, at most once a minute', async () => {
  ask.mockImplementation(async () => page('new'))
  await reloadIfReplaced()
  await reloadIfReplaced()
  expect(reload).toHaveBeenCalledTimes(1)
})

it('asks the page just before going, and only when it would go', async () => {
  const prepare = vi.fn(() => false)
  ask.mockImplementation(async () => page('old'))
  await reloadIfReplaced(prepare)
  expect(prepare).not.toHaveBeenCalled()
  ask.mockImplementation(async () => page('new'))
  await reloadIfReplaced(prepare)
  expect(reload).not.toHaveBeenCalled()
  prepare.mockReturnValue(true)
  await reloadIfReplaced(prepare) // the refusal did not count as a reload
  await reloadIfReplaced(prepare)
  expect(prepare).toHaveBeenCalledTimes(2)
  expect(reload).toHaveBeenCalledTimes(1)
})

it('leaves the page alone when the server is unreachable, failing or on the same release', async () => {
  ask.mockRejectedValueOnce(new Error('offline'))
  await reloadIfReplaced()
  ask.mockResolvedValueOnce(new Response('', { status: 502 }))
  await reloadIfReplaced()
  ask.mockResolvedValueOnce(page('old'))
  await reloadIfReplaced()
  expect(reload).not.toHaveBeenCalled()
})

it('mends a page with a missing part once the server answers', async () => {
  ask.mockRejectedValueOnce(new Error('offline')).mockImplementation(async () => page('old'))
  mendMissingParts()
  window.dispatchEvent(new Event('vite:preloadError'))
  await vi.advanceTimersByTimeAsync(2_900)
  expect(reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  expect(reload).toHaveBeenCalledTimes(1)
})

it.each(['dialog[open]', '[data-yours]'])('takes nothing away from whoever is busy with %s, and goes soon after', async (what) => {
  ask.mockImplementation(async () => page('old'))
  open = what
  mendMissingParts()
  fails(new Error('gone'))
  await vi.advanceTimersByTimeAsync(200_000)
  expect(reload).not.toHaveBeenCalled()
  open = ''
  await vi.advanceTimersByTimeAsync(1_000)
  expect(reload).toHaveBeenCalledTimes(1)
})

it('leaves the page alone for what nobody wanted yet, and still hears of what is missing after that, or at the same time', async () => {
  ask.mockImplementation(async () => page('old'))
  mendMissingParts()
  const error = new Error('no line')
  fails(error)
  notYetMissing(error) // as whoever asked for it does, a moment after the event
  await vi.advanceTimersByTimeAsync(200_000)
  expect(reload).not.toHaveBeenCalled()
  fails(error) // the same sheet of styles, for two that asked for it
  notYetMissing(error)
  fails(error)
  await vi.advanceTimersByTimeAsync(0)
  expect(reload).toHaveBeenCalledTimes(1)
})

it('stops reloading when a part stays missing, until there is a newer release', async () => {
  ask.mockImplementation(async () => page('old'))
  for (let visit = 0; visit < 3; visit++) {
    vi.stubGlobal('window', new EventTarget()) // the page starts afresh, but the tab remembers
    mendMissingParts()
    window.dispatchEvent(new Event('vite:preloadError'))
    await vi.advanceTimersByTimeAsync(200_000)
  }
  expect(reload).toHaveBeenCalledTimes(2)
  ask.mockImplementation(async () => page('new'))
  await vi.advanceTimersByTimeAsync(60_000)
  expect(reload).toHaveBeenCalledTimes(3)
})

it('compares with the page of the room being played, not the newest one', async () => {
  ask.mockImplementation(async (path) => page(path === '/play/ABCDE' ? 'old' : 'new'))
  await reloadIfReplaced()
  expect(reload).not.toHaveBeenCalled()
})

it('says which page another address has, and gives up on a slow answer', async () => {
  ask.mockImplementation(async (path) => page(path === '/' ? 'new' : 'old'))
  expect(await otherPageAt('/')).toBe('/assets/new.js')
  expect(await otherPageAt('/play/ABCDE')).toBeNull()
  ask.mockReturnValue(new Promise(() => {}))
  const slow = otherPageAt('/')
  await vi.advanceTimersByTimeAsync(3_000)
  expect(await slow).toBeNull()
})

it('reloads on purpose whenever it is asked, and holds back the other kind for a minute after', async () => {
  ask.mockImplementation(async () => page('new'))
  reloadOnPurpose('/assets/new.js')
  reloadOnPurpose('/assets/new.js')
  expect(reload).toHaveBeenCalledTimes(2)
  await reloadIfReplaced()
  expect(reload).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(60_000)
  await reloadIfReplaced()
  expect(reload).toHaveBeenCalledTimes(3)
})
