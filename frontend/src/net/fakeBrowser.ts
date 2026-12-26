import { vi } from 'vitest'
import type { ClientMessage, ServerMessage } from './protocol'

/** Stands in for the browser's WebSocket; tests play the server. */
export class FakeWebSocket {
  static readonly OPEN = 1
  static all: FakeWebSocket[] = []
  static get latest() {
    return FakeWebSocket.all.at(-1)!
  }

  readyState = 0
  sent: ClientMessage[] = []
  onopen: (() => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null

  constructor(readonly url: string) {
    FakeWebSocket.all.push(this)
  }

  send(data: string) {
    this.sent.push(JSON.parse(data) as ClientMessage)
  }
  close() {
    this.readyState = 3
  }
  accept() {
    this.readyState = FakeWebSocket.OPEN
    this.onopen?.()
  }
  drop(code = 1006) {
    this.readyState = 3
    this.onclose?.({ code })
  }
  deliver(message: ServerMessage) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

/** Delivers between tabs at once, so tests need no real event loop. */
class FakeChannel {
  static open: FakeChannel[] = []
  onmessage: ((event: { data: unknown }) => void) | null = null

  constructor() {
    FakeChannel.open.push(this)
  }
  postMessage(data: unknown) {
    for (const other of FakeChannel.open) if (other !== this) other.onmessage?.({ data })
  }
}

const entry = (release: string) => `/assets/${release}.js`

/** The server now has this release; tabs keep running the one they were opened with. */
export function release(name: string) {
  vi.stubGlobal('fetch', async () => new Response(`<script type="module" crossorigin src="${entry(name)}"></script>`))
}

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  }
}

export function installBrowser() {
  FakeWebSocket.all = []
  FakeChannel.open = []
  vi.stubGlobal('WebSocket', FakeWebSocket)
  vi.stubGlobal('BroadcastChannel', FakeChannel)
  vi.stubGlobal('localStorage', fakeStorage())
  release('first')
}

/** A tab with its own page globals and its own copy of the store. Pass a tab's storage to duplicate it. */
export async function openTab(search = '', storage = fakeStorage(), running = 'first') {
  const location = { protocol: 'https:', host: 'togoodwealth.com', origin: 'https://togoodwealth.com', pathname: '/', search, reload: vi.fn() }
  const page = Object.assign(new EventTarget(), { hidden: false, querySelector: () => ({ getAttribute: () => entry(running) }) })
  const channelsBefore = FakeChannel.open.length
  vi.stubGlobal('sessionStorage', storage)
  vi.stubGlobal('location', location)
  vi.stubGlobal('history', { replaceState: (_: unknown, __: string, url: string) => (location.search = new URL(url, location.origin).search) })
  vi.stubGlobal('document', page)
  vi.stubGlobal('window', new EventTarget())
  vi.resetModules()
  const { useGame, startConnection } = await import('./store')
  startConnection()
  await vi.advanceTimersByTimeAsync(200)

  return {
    game: () => useGame.getState(),
    location,
    storage,
    setHidden(hidden: boolean) {
      page.hidden = hidden
      page.dispatchEvent(new Event('visibilitychange'))
    },
    /** Reloading or closing: the page and its channel go away. */
    unload() {
      FakeChannel.open.splice(channelsBefore, 1)
    },
  }
}
