import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { FakeWebSocket, installBrowser, openTab, release } from './fakeBrowser'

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
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver(joined)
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
  expect(tab.location.search).toBe('?room=ABCDE')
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
  await openTab(tab.location.search, tab.storage)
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
  const second = await openTab('?room=ABCDE')
  const duplicate = await openTab('?room=ABCDE', first.storage)
  expect(FakeWebSocket.all).toHaveLength(1)
  expect([second.game().status, duplicate.game().status]).toEqual(['idle', 'idle'])
})

test('an invite to another room is not hijacked by the old seat', async () => {
  const tab = await seatedTab()
  tab.unload()
  const next = await openTab('?room=ZZZZZ', tab.storage)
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
  expect(tab.location.search).toBe('')

  tab.unload()
  await openTab('', tab.storage)
  expect(FakeWebSocket.all).toHaveLength(2)
})

test('a wrong code says which code and what to do', async () => {
  const tab = await openTab('?room=WRONG')
  tab.game().send({ type: 'join', code: 'WRONG', name: 'Bea' })
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  expect(tab.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('WRONG') })
})

test('an unreachable server gives up on a first visit and says so', async () => {
  const tab = await openTab()
  tab.game().send({ type: 'create', name: 'Bea' })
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
  expect(tab.location.search).toBe('')
  FakeWebSocket.latest.drop(4004)
  tab.unload()
  await openTab('', tab.storage)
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
  const next = await openTab('', tab.storage)
  const farewell = FakeWebSocket.latest
  expect(FakeWebSocket.all.length).toBeGreaterThan(sockets)
  expect(next.game().status).toBe('idle')

  next.game().send({ type: 'create', name: 'Bea' })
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
  const next = await openTab(tab.location.search, tab.storage)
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
  const next = await openTab(tab.location.search, tab.storage, 'second')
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
  const next = await openTab(tab.location.search, tab.storage, 'second')
  expect(next.game()).toMatchObject({ status: 'idle', error: expect.stringContaining(reason) })

  next.unload()
  const later = await openTab(tab.location.search, tab.storage, 'second')
  expect(later.game()).toMatchObject({ status: 'idle', error: null })
})

test('the explanation is not lost while another tab still holds a seat', async () => {
  const other = await seatedTab()
  const tab = await openTab()
  tab.game().send({ type: 'create', name: 'Ada' })
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ ...joined, token: 'mine' })
  release('second')
  FakeWebSocket.latest.drop()
  await vi.advanceTimersByTimeAsync(500)
  FakeWebSocket.latest.accept()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  await vi.advanceTimersByTimeAsync(0)
  tab.unload()
  const next = await openTab('', tab.storage, 'second')
  expect(next.game()).toMatchObject({ status: 'idle', error: expect.stringContaining('has ended') })
  expect(other.game().status).toBe('open')
})

test('a player who has already started another game is not interrupted by a reload', async () => {
  const tab = await returnAfterRelease()
  FakeWebSocket.latest.deliver({ type: 'error', code: 'no_room', message: '' })
  tab.game().send({ type: 'create', name: 'Bea' })
  await vi.advanceTimersByTimeAsync(0)
  expect(tab.location.reload).not.toHaveBeenCalled()
})
