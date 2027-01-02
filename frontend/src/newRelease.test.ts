import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mendPage, otherPageAt, reloadIfReplaced, reloadOnPurpose } from './newRelease'

const page = (entry: string) => new Response(`<script type="module" crossorigin src="/assets/${entry}.js"></script>`)
const reload = vi.fn()
let open = ''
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

it('mends the page after some quiet seconds, once the server answers', async () => {
  ask.mockRejectedValueOnce(new Error('offline')).mockImplementation(async () => page('old'))
  void mendPage()
  await vi.advanceTimersByTimeAsync(4_900)
  expect(ask).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(8_000) // it asks, waits, and has to find the page quiet for as long again
  expect(reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  expect(reload).toHaveBeenCalledTimes(1)
})

it.each(['dialog[open]', '[data-yours]', '[data-going]'])('takes nothing away from whoever is busy with %s, nor in the moment after', async (what) => {
  ask.mockImplementation(async () => page('old'))
  open = what
  void mendPage()
  await vi.advanceTimersByTimeAsync(200_000)
  open = ''
  await vi.advanceTimersByTimeAsync(4_000)
  open = what // they have only closed one to open another
  await vi.advanceTimersByTimeAsync(2_000)
  open = ''
  await vi.advanceTimersByTimeAsync(4_500)
  expect(reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(reload).toHaveBeenCalledTimes(1)
})

it('looks once more right before it goes', async () => {
  let answer = (_: Response) => {}
  ask.mockReturnValueOnce(new Promise((resolve) => { answer = resolve })).mockImplementation(async () => page('old'))
  void mendPage()
  await vi.advanceTimersByTimeAsync(5_000)
  expect(ask).toHaveBeenCalledTimes(1)
  open = 'dialog[open]'
  answer(page('old'))
  await vi.advanceTimersByTimeAsync(60_000)
  expect(reload).not.toHaveBeenCalled()
  open = ''
  await vi.advanceTimersByTimeAsync(10_000)
  expect(reload).toHaveBeenCalledTimes(1)
})

it('lets nothing be opened any more once it is on its way', async () => {
  ask.mockImplementation(async () => page('old'))
  const pressed = vi.fn()
  const press = () => { for (const kind of ['pointerdown', 'click', 'keydown']) window.dispatchEvent(new Event(kind, { cancelable: true })) }
  void mendPage()
  await vi.advanceTimersByTimeAsync(5_000)
  expect(reload).toHaveBeenCalledTimes(1)
  for (const kind of ['pointerdown', 'click', 'keydown']) window.addEventListener(kind, pressed)
  press()
  expect(pressed).not.toHaveBeenCalled()
})

it('stops reloading when a part stays missing, until there is a newer release', async () => {
  ask.mockImplementation(async () => page('old'))
  for (let visit = 0; visit < 3; visit++) {
    vi.resetModules() // the page starts afresh, but the tab remembers
    void (await import('./newRelease')).mendPage()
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
