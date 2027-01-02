import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FakeWebSocket, installBrowser, openTab, release, releases, settle } from './fakeBrowser'
import type { GameState } from './protocol'

const joined = { type: 'joined', code: 'ABCDE', playerId: 'p1', token: 'secret' } as const
const rejoin = { type: 'rejoin', code: 'ABCDE', token: 'secret' }

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(1)
  installBrowser()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function seatedTab() {
  const tab = await openTab()
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  await settle()
  return tab
}

test('a first visit opens no socket until the player acts', async () => {
  const tab = await openTab()
  expect(FakeWebSocket.all).toHaveLength(0)
  expect(tab.game().status).toBe('idle')
})

test('creating a game takes a seat and makes the address shareable', async () => {
  const tab = await seatedTab()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws')
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'create', name: 'Bea' }])
  expect(tab.game()).toMatchObject({ status: 'open', myId: 'p1' })
  expect(tab.address()).toBe('/play/ABCDE')
})

test('only a seat just taken counts as new, not one come back to', async () => {
  const tab = await seatedTab()
  expect(tab.game().newSeat).toBe(true)
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  expect(tab.game().newSeat).toBe(false)
})

test('a dropped connection backs off, then rejoins with the token', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  expect(tab.game().status).toBe('reconnecting')

  await vi.advanceTimersByTimeAsync(499)
  expect(FakeWebSocket.all).toHaveLength(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(FakeWebSocket.all).toHaveLength(2)

  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(999)
  expect(FakeWebSocket.all).toHaveLength(2)
  await vi.advanceTimersByTimeAsync(1)

  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ABCDE') // it was created without one
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
  FakeWebSocket.latest.deliver(joined)
  expect(tab.game().status).toBe('open')
})

test('a handshake that never finishes counts as a failure', async () => {
  await seatedTab()
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500 + 8_000 + 1_000)
  expect(FakeWebSocket.all).toHaveLength(3)
})

test('moves made while offline are refused, not queued', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  tab.game().send({ type: 'roll', dice: 1 })
  expect(tab.game().error).toMatch(/offline/)
})

test('returning to the foreground reconnects at once', async () => {
  const tab = await seatedTab()
  tab.setHidden(true)
  FakeWebSocket.latest.drop()
  tab.setHidden(false)
  expect(FakeWebSocket.all).toHaveLength(2)
})

test('a long absence replaces a socket that still looks open, without alarming the player', async () => {
  const tab = await seatedTab()
  const first = FakeWebSocket.latest
  tab.setHidden(true)
  await vi.advanceTimersByTimeAsync(60_000)
  tab.setHidden(false)
  expect(tab.game().status).toBe('open')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
  expect(first.readyState).toBe(3)
})

test('a glance at another app leaves a healthy socket alone', async () => {
  const tab = await seatedTab()
  tab.setHidden(true)
  await vi.advanceTimersByTimeAsync(2_000)
  tab.setHidden(false)
  expect(FakeWebSocket.all).toHaveLength(1)
})

test('a reload returns to the seat', async () => {
  const tab = await seatedTab()
  tab.unload()
  await openTab(tab.address(), tab.storage)
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
})

test('a closed tab can be reopened from local storage', async () => {
  const tab = await seatedTab()
  tab.unload()
  await openTab()
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
})

test('a second tab is a second player, even when it is a duplicate of the first', async () => {
  const first = await seatedTab()
  const second = await openTab('/play/ABCDE')
  const duplicate = await openTab('/play/ABCDE', first.storage)
  expect(FakeWebSocket.all).toHaveLength(1)
  expect([second.game().status, duplicate.game().status]).toEqual(['idle', 'idle'])
})

test('an invite to another room is not hijacked by the old seat', async () => {
  const tab = await seatedTab()
  tab.unload()
  const next = await openTab('/play/ZZZZZ', tab.storage)
  expect(next.game().status).toBe('idle')
  expect(FakeWebSocket.all).toHaveLength(1)
})

test('a game that has ended is forgotten and explained', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  expect(tab.game()).toMatchObject({ status: 'idle', state: null, error: expect.stringContaining('has ended') })
  expect(tab.address()).toBe('/')

  tab.unload()
  await openTab('/', tab.storage)
  expect(FakeWebSocket.all).toHaveLength(2)
})

test('a wrong code says which code and what to do', async () => {
  const tab = await openTab('/play/WRONG')
  tab.game().send({ type: 'join', code: 'WRONG', name: 'Bea' })
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  expect(tab.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('WRONG') })
})

test('an unreachable server gives up on a first visit and says so', async () => {
  const tab = await openTab()
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(1_000)
  FakeWebSocket.latest.drop()
  expect(tab.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('internet connection') })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(FakeWebSocket.all).toHaveLength(3)
})

test('leaving gives up the seat for good', async () => {
  const tab = await seatedTab()
  tab.game().send({ type: 'leave' })
  expect(FakeWebSocket.latest.sent.at(-1)).toEqual({ type: 'leave' })
  expect(tab.game()).toMatchObject({ status: 'idle', state: null })
  expect(tab.address()).toBe('/')
  FakeWebSocket.latest.drop(4004)
  tab.unload()
  await openTab('/', tab.storage)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(FakeWebSocket.all).toHaveLength(1)
})

test.each([
  [4001, 'another tab'],
  [4002, 'has ended'],
  [4003, 'removed you'],
])('the server closing with %d ends the session here without reconnecting', async (code, reason) => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop(code)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(tab.game()).toMatchObject({ status: 'idle', state: null, error: expect.stringContaining(reason) })
  expect(FakeWebSocket.all).toHaveLength(1)
})

test('leaving while offline is passed on once the server can be reached, without holding up the page', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  tab.game().send({ type: 'leave' })
  expect(tab.game()).toMatchObject({ status: 'idle', state: null, error: null })

  await vi.advanceTimersByTimeAsync(500)
  const farewell = FakeWebSocket.latest
  expect(farewell.url).toBe('wss://togoodwealth.com/ws?room=ABCDE')
  farewell.accept()
  farewell.deliver(joined)
  expect(farewell.sent).toEqual([rejoin, { type: 'leave' }])
  expect(tab.game().status).toBe('idle')

  farewell.drop(4004)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(FakeWebSocket.all).toHaveLength(2)
})

test('a leave that was sent into a dead connection is sent again', async () => {
  const tab = await seatedTab()
  tab.game().send({ type: 'leave' })
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  expect(FakeWebSocket.latest.sent).toEqual([rejoin, { type: 'leave' }])
})

test('a departure outlives the page, and does not get in the way of a new game', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  tab.game().send({ type: 'leave' })
  tab.unload()
  const sockets = FakeWebSocket.all.length
  const next = await openTab('/', tab.storage)
  const farewell = FakeWebSocket.latest
  expect(FakeWebSocket.all.length).toBeGreaterThan(sockets)
  expect(next.game().status).toBe('idle')

  next.game().send({ type: 'create', name: 'Bea' })
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ ...joined, code: 'FGHJK', token: 'new' })
  farewell.accept()
  farewell.deliver({ type: 'error', code: 'not_allowed', message: '' })
  expect(next.game()).toMatchObject({ status: 'open', error: null })
  expect(localStorage.getItem('tgw-leaving')).toBe('[]')
})

test('giving up on returning to a seat gives up the seat', async () => {
  const tab = await seatedTab()
  tab.unload()
  const next = await openTab(tab.address(), tab.storage)
  expect(next.game().status).toBe('connecting')
  next.game().send({ type: 'leave' })
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  expect(FakeWebSocket.latest.sent).toEqual([rejoin, { type: 'leave' }])
  expect(next.game().status).toBe('idle')
})

/** Drops the seated tab's connection and brings it back to a server that has a newer release. */
async function returnAfterRelease() {
  const tab = await seatedTab()
  release('second')
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  await vi.advanceTimersByTimeAsync(0)
  expect(tab.location.reload).not.toHaveBeenCalled() // not until the rejoin has been answered
  return tab
}

test('a new page during a game is fetched once the seat is safe, and the seat is kept', async () => {
  const tab = await returnAfterRelease()
  FakeWebSocket.latest.deliver(joined)
  await vi.advanceTimersByTimeAsync(0)
  expect(tab.location.reload).toHaveBeenCalledTimes(1)

  tab.unload()
  const next = await openTab(tab.address(), tab.storage, 'second')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
  FakeWebSocket.latest.deliver(joined)
  await vi.advanceTimersByTimeAsync(0)
  expect(next.game()).toMatchObject({ status: 'open', error: null })
  expect(next.location.reload).not.toHaveBeenCalled()
})

test('a reconnection without a new release leaves the page alone', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  await vi.advanceTimersByTimeAsync(0)
  expect(tab.location.reload).not.toHaveBeenCalled()
})

test.each([
  ['no_room', 'has ended'],
  ['not_allowed', 'given up'],
] as const)('a release that costs a player their seat (%s) is explained once after the reload', async (code, reason) => {
  const tab = await returnAfterRelease()
  FakeWebSocket.latest.deliver({ type: 'error', code, message: '' })
  await vi.advanceTimersByTimeAsync(0)
  expect(tab.location.reload).toHaveBeenCalledTimes(1)

  tab.unload()
  const next = await openTab(tab.address(), tab.storage, 'second')
  expect(next.game()).toMatchObject({ status: 'idle', error: expect.stringContaining(reason) })

  next.unload()
  const later = await openTab(tab.address(), tab.storage, 'second')
  expect(later.game()).toMatchObject({ status: 'idle', error: null })
})

test('the explanation is not lost while another tab still holds a seat', async () => {
  const other = await seatedTab()
  const tab = await openTab()
  tab.game().send({ type: 'create', name: 'Ada' })
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ ...joined, token: 'mine' })
  release('second')
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  await vi.advanceTimersByTimeAsync(0)
  tab.unload()
  const next = await openTab('/', tab.storage, 'second')
  expect(next.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('has ended') })
  expect(other.game().status).toBe('open')
})

test('a player who has already started another game does not lose it to a reload', async () => {
  const tab = await returnAfterRelease()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  expect(tab.location.reload).toHaveBeenCalledTimes(1)
  const next = await tab.reloaded('second')
  expect(next.game()).toMatchObject({ status: 'connecting', error: null })
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'create', name: 'Bea' }])
})

/** The older release still has the rooms whose codes start with A, as ABCDE does. The newer one has the rest. */
const twoReleases = () => releases((path) => (path.startsWith('/play/A') ? 'first' : 'second'))
const tableMoved = { type: 'moved', code: 'ZYXWV', token: 'fresh' } as const
const stateOf = (code: string) => ({ type: 'state', state: { code, phase: 'lobby', players: [], log: [] } as unknown as GameState }) as const

test('a link from before rooms had their own address still works', async () => {
  const tab = await seatedTab()
  tab.unload()
  await openTab('/?room=ABCDE', tab.storage)
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
})

test('a reload during a game stays on the older release', async () => {
  const tab = await seatedTab()
  twoReleases()
  const next = await tab.reloaded('first')
  expect(next.location.reload).not.toHaveBeenCalled()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  await settle()
  expect(next.location.reload).not.toHaveBeenCalled()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ABCDE')
})

test('a new game waits for the newer page, which then creates it by itself', async () => {
  const tab = await openTab()
  twoReleases()
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  expect(tab.location.reload).toHaveBeenCalledTimes(1)
  expect(FakeWebSocket.all).toHaveLength(0)

  const next = await tab.reloaded('second')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws')
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'create', name: 'Bea' }])

  next.unload()
  await openTab('/', next.storage, 'second')
  expect(FakeWebSocket.all).toHaveLength(1) // carried across once, not at every load
})

test('joining a game on the older release fetches its page first', async () => {
  twoReleases()
  const tab = await openTab('/', undefined, 'second')
  tab.game().send({ type: 'join', code: 'ABCDE', name: 'Bea' })
  await settle()
  expect(tab.address()).toBe('/play/ABCDE')
  await tab.reloaded('first')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ABCDE')
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'join', code: 'ABCDE', name: 'Bea' }])
})

test('a remembered seat on the older release is returned to on its own page, with nothing shown before', async () => {
  const tab = await seatedTab()
  tab.unload()
  twoReleases()
  const home = await openTab('/', undefined, 'second')
  expect(FakeWebSocket.all).toHaveLength(1)
  expect(home.location.reload).toHaveBeenCalledTimes(1)
  expect(home.address()).toBe('/play/ABCDE')
  await home.reloaded('first')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
})

test('one deliberate step may follow another at once, but a page that never comes right is not reloaded for ever', async () => {
  let tab = await openTab('/', undefined, 'second')
  releases(() => 'third')
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  expect(tab.location.reload).toHaveBeenCalledTimes(1)
  tab = await tab.reloaded('second')
  expect(tab.location.reload).toHaveBeenCalledTimes(1)
  tab = await tab.reloaded('second')
  expect(tab.location.reload).not.toHaveBeenCalled()
  expect(FakeWebSocket.all).toHaveLength(1)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  await settle()
  expect(tab.location.reload).not.toHaveBeenCalled()
})

test.each([
  ['fails', () => Promise.reject(new Error('offline')), 0],
  ['takes too long', () => new Promise(() => {}), 3_000],
])('a check that %s does not keep the player out', async (_, answer, wait) => {
  const tab = await openTab()
  vi.stubGlobal('fetch', answer)
  tab.game().send({ type: 'create', name: 'Bea' })
  await vi.advanceTimersByTimeAsync(wait)
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'create', name: 'Bea' }])
})

test('whatever the player does next wins over a check still in flight', async () => {
  const tab = await openTab()
  let answer = (_: Response) => {}
  vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => { answer = resolve }))
  tab.game().send({ type: 'create', name: 'Bea' })
  const late = answer
  tab.game().send({ type: 'leave' })
  late(new Response('<script type="module" src="/assets/second.js">'))
  await settle()
  expect(tab.location.reload).not.toHaveBeenCalled()
  expect(tab.game().status).toBe('idle')

  tab.game().send({ type: 'join', code: 'AAAAA', name: 'Bea' })
  const overtaken = answer
  tab.game().send({ type: 'join', code: 'ABCDE', name: 'Bea' })
  answer(new Response('<script type="module" src="/assets/first.js">'))
  overtaken(new Response('<script type="module" src="/assets/second.js">'))
  await settle()
  expect(tab.location.reload).not.toHaveBeenCalled()
  expect(FakeWebSocket.all.map(({ url }) => url)).toEqual(['wss://togoodwealth.com/ws?room=ABCDE'])
})

test('a change of mind while the page is reloading is what the new page acts on', async () => {
  const tab = await openTab()
  twoReleases()
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  tab.game().send({ type: 'leave' })
  tab.game().send({ type: 'join', code: 'ABCDE', name: 'Bea' }) // this page would do, but it is on its way out
  await settle()
  expect(FakeWebSocket.all).toHaveLength(0)
  expect(tab.address()).toBe('/play/ABCDE')
  await tab.reloaded('first')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'join', code: 'ABCDE', name: 'Bea' }])
})

test('a tab opened again long after a reload does not start a game by itself', async () => {
  const tab = await openTab()
  twoReleases()
  tab.game().send({ type: 'create', name: 'Bea' })
  await settle()
  await vi.advanceTimersByTimeAsync(10 * 60_000)
  const next = await tab.reloaded('second')
  expect(next.game().status).toBe('idle')
  expect(FakeWebSocket.all).toHaveLength(0)
})

test('a table that moves to a newer release takes its players and the newer page along', async () => {
  const tab = await seatedTab()
  twoReleases()
  FakeWebSocket.latest.deliver(stateOf('ABCDE'))
  FakeWebSocket.latest.deliver(tableMoved)
  await settle()
  expect(tab.location.reload).toHaveBeenCalledTimes(1)
  expect(tab.address()).toBe('/play/ZYXWV')
  expect(localStorage.getItem('tgw-recent-sessions')).toBe('[{"code":"ZYXWV","token":"fresh","was":["ABCDE"]}]')

  const next = await tab.reloaded('second')
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ZYXWV')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'rejoin', code: 'ZYXWV', token: 'fresh' }])
  FakeWebSocket.latest.deliver({ ...joined, code: 'ZYXWV', token: 'fresh' })
  await settle()
  expect(next.game().status).toBe('open')
  expect(next.location.reload).not.toHaveBeenCalled()
})

test('a table that moves without a new page keeps the last game on show until the next one arrives', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.deliver(stateOf('ABCDE'))
  const old = FakeWebSocket.latest
  old.deliver(tableMoved)
  await settle()
  expect(old.readyState).toBe(3)
  expect(tab.location.reload).not.toHaveBeenCalled()
  tab.game().send({ type: 'rematch' }) // pressed by somebody else a moment too late
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ ...joined, code: 'ZYXWV', playerId: 'p2', token: 'fresh' })
  expect(tab.game()).toMatchObject({ status: 'open', myId: 'p1', error: null, state: { code: 'ABCDE' } })
  FakeWebSocket.latest.deliver(stateOf('ZYXWV'))
  expect(tab.game()).toMatchObject({ myId: 'p2', state: { code: 'ZYXWV' } })
  expect(tab.address()).toBe('/play/ZYXWV')
})

test('somebody who was away when their table moved is sent on when they return', async () => {
  const tab = await seatedTab()
  tab.unload()
  await openTab(tab.address(), tab.storage)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(tableMoved)
  await settle()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ZYXWV')
})

test('leaving as the table moves gives up the seat at the new one', async () => {
  const tab = await seatedTab()
  tab.game().send({ type: 'leave' })
  FakeWebSocket.latest.deliver(tableMoved)
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ZYXWV')
  FakeWebSocket.latest.deliver({ ...joined, code: 'ZYXWV', token: 'fresh' })
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'rejoin', code: 'ZYXWV', token: 'fresh' }, { type: 'leave' }])
  FakeWebSocket.latest.drop(4004)
  expect(localStorage.getItem('tgw-leaving')).toBe('[]')
})

test('word that the server is closing outlasts moves, refusals and a reconnection, until it is read', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'closing', message: 'Ten minutes left.' })
  tab.game().clearError() // as every move does
  FakeWebSocket.latest.deliver({ type: 'error', code: 'not_allowed', message: 'Not your turn.' })
  expect(tab.game()).toMatchObject({ status: 'open', warning: 'Ten minutes left.', error: 'Not your turn.' })
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  expect(tab.game()).toMatchObject({ warning: 'Ten minutes left.', error: null })
  tab.game().clearWarning()
  expect(tab.game().warning).toBeNull()
})

test('an old invitation still leads somebody back to the seat their table took along', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.deliver(tableMoved)
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ ...joined, code: 'ZYXWV', token: 'fresh' })
  tab.unload()
  await openTab('/play/ABCDE', tab.storage)
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ZYXWV')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'rejoin', code: 'ZYXWV', token: 'fresh' }])
})

test('a friend with an old invitation joins the table where it is now', async () => {
  const tab = await openTab('/play/ABCDE')
  tab.game().send({ type: 'join', code: 'ABCDE', name: 'Cleo' })
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'moved', code: 'ZYXWV', token: '' })
  await settle()
  expect(FakeWebSocket.latest.url).toBe('wss://togoodwealth.com/ws?room=ZYXWV')
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([{ type: 'join', code: 'ZYXWV', name: 'Cleo' }])
})

test('a seat that did not wait at the new table is explained with the code that works', async () => {
  const tab = await seatedTab()
  FakeWebSocket.latest.deliver(tableMoved)
  await settle()
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'not_allowed', message: '' })
  expect(tab.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('ZYXWV') })
  expect(tab.address()).toBe('/play/ZYXWV')
})

const table = (seqs: number[]) => ({ phase: 'roll', players: [], log: [], happenings: seqs.map((seq) => ({ seq, kind: 'grown', playerId: 'p1', shot: 1 })) }) as unknown as GameState

test('the board is told each thing once, and nothing old after coming back', async () => {
  const tab = await seatedTab()
  const heard = (seqs: number[]) => {
    FakeWebSocket.latest.deliver({ type: 'state', state: table(seqs) })
    return tab.game().happened.map(({ seq }) => seq)
  }
  expect(heard([1, 2])).toEqual([])
  expect(heard([1, 2, 3])).toEqual([3])
  expect(heard([1, 2, 3])).toEqual([])

  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
  expect(heard([3, 4, 5])).toEqual([])
  expect(heard([4, 5, 6])).toEqual([6])
})

test('what only this player may see comes beside the state, and goes when it is no longer sent', async () => {
  const tab = await seatedTab()
  const mine = { evidence: { 'suit-1': 'She kept the receipt.' } }
  FakeWebSocket.latest.deliver({ type: 'state', state: table([]), mine })
  expect(tab.game().mine).toEqual(mine)
  FakeWebSocket.latest.deliver({ type: 'state', state: table([]) })
  expect(tab.game().mine).toBeNull()

  FakeWebSocket.latest.deliver({ type: 'state', state: table([]), mine })
  tab.game().send({ type: 'leave' })
  expect(tab.game().mine).toBeNull()
})

test('letters arrive when they are asked for, stay through other news, and never follow anybody to another seat', async () => {
  const tab = await seatedTab()
  tab.game().send({ type: 'letters' })
  expect(FakeWebSocket.latest.sent.at(-1)).toEqual({ type: 'letters' })
  const letter = { no: 1, round: 2, title: 'A brown envelope', body: 'Tell us.' }
  FakeWebSocket.latest.deliver({ type: 'letters', letters: [letter] })
  const state = { players: [], log: [] } as unknown as GameState
  FakeWebSocket.latest.deliver({ type: 'state', state, mine: { letters: 1 } })
  expect(tab.game().letters?.letters).toEqual([letter])
  FakeWebSocket.latest.deliver({ type: 'state', state })
  expect(tab.game().letters, 'after a rematch').toBeNull()
  FakeWebSocket.latest.deliver({ type: 'letters', letters: [letter] })
  FakeWebSocket.latest.deliver({ ...joined, playerId: 'p2' })
  expect(tab.game().letters).toBeNull()
})

test('going to bed keeps the seat, and getting up takes it again', async () => {
  const tab = await seatedTab()
  tab.game().send({ type: 'goToBed' })
  expect(FakeWebSocket.latest.sent.at(-1)).toEqual({ type: 'goToBed' })
  FakeWebSocket.latest.drop(4005)
  await settle()
  expect(tab.game()).toMatchObject({ status: 'idle', bed: 'ABCDE', state: null, error: null })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(FakeWebSocket.all).toHaveLength(1) // nobody is woken

  tab.game().send({ type: 'rejoin', code: 'ABCDE', token: '' })
  await settle()
  FakeWebSocket.latest.accept()
  expect(FakeWebSocket.latest.sent).toEqual([rejoin])
  FakeWebSocket.latest.deliver(joined)
  expect(tab.game()).toMatchObject({ status: 'open', bed: null })
})
