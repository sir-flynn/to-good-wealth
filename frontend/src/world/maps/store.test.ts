import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { WorldFile } from './catalogue'
import { emptyCatalogue, testCatalogue } from './fixtures'
import type { Unpacked } from './mapWorker'
import { createMapStore } from './store'
import type { LoadedMap } from './upload'

const MAP_BYTES = 100

/** A worker and a graphics card that do as they are told, and remember what they were asked. */
function setUp(files = testCatalogue) {
  const asked: { file: string; afresh: boolean }[] = []
  const gone: string[] = []
  const broken = new Set<string>()
  const slow = new Set<string>()
  const store = createMapStore({
    detail: 'fine', files,
    unpacker: {
      dispose: vi.fn(),
      unpack: ({ file }: WorldFile, signal, afresh = false) => new Promise<Unpacked>((resolve, reject) => {
        asked.push({ file, afresh })
        signal.addEventListener('abort', () => reject(signal.reason))
        if (slow.has(file)) return
        if (broken.has(file)) return reject(new Error(`${file} is broken`))
        resolve((file.startsWith('isle.') || file.startsWith('reef.') ? { place: { site: { name: file } } } : { map: { told: { id: file } } }) as unknown as Unpacked)
      }),
    },
    uploader: {
      dispose: vi.fn(),
      upload: async ({ told }) => ({ bytes: MAP_BYTES, dispose: () => gone.push(told.id) }) as unknown as LoadedMap,
    },
  })
  return { store, asked, gone, broken, slow, names: () => asked.map(({ file }) => file) }
}
const forEver = () => new AbortController().signal

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('asks for nothing until a place is wanted, and for nothing at all when there are no maps', async () => {
  const { store, asked } = setUp()
  expect(store.ready('isle')).toBe('no')
  expect(store.place('isle')).toEqual({ entries: [], maps: [], site: null })
  expect(asked).toEqual([])

  const without = setUp(emptyCatalogue)
  expect(without.store.ready('isle')).toBe('no')
  expect(without.store.place('isle')).toBeNull()
  await expect(without.store.prepare('isle', forEver())).rejects.toThrow('no maps of "isle"')
  expect(without.asked).toEqual([])
})

it('fetches a place from the whole world inwards, then its outlines', async () => {
  const { store, names } = setUp()
  await store.prepare('isle', forEver())
  expect(names()).toEqual(['world-fine.bin', 'isle-1-fine.bin', 'isle-2-fine.bin', 'isle.bin'])
  expect(store.ready('isle')).toBe('yes')
  expect(store.place('isle')!.maps).toHaveLength(3)
  expect(store.bytes).toBe(3 * MAP_BYTES)
})

it('fetches only what a neighbour does not share, and nothing twice', async () => {
  const { store, asked, names } = setUp()
  await store.prepare('isle', forEver())
  expect(store.ready('reef')).toBe('part')
  asked.length = 0
  await store.prepare('reef', forEver())
  await store.prepare('isle', forEver())
  expect(names()).toEqual(['reef-2-fine.bin', 'reef.bin'])
})

it('gives as deep a view as it has maps for, with no gap in it', async () => {
  const { store, slow } = setUp()
  slow.add('isle-1-fine.bin')
  const stop = new AbortController()
  const waiting = store.prepare('isle', stop.signal).catch(() => 'stopped')
  await vi.advanceTimersByTimeAsync(0)
  expect(store.ready('isle')).toBe('part')
  expect(store.place('isle')!.entries.map(({ id }) => id)).toEqual(['world'])
  stop.abort()
  expect(await waiting).toBe('stopped')
})

it('tries again after 5, 30 and 120 seconds, each time afresh, and then never again', async () => {
  const { store, asked, broken } = setUp()
  broken.add('world-fine.bin')
  const failed = store.prepare('isle', forEver()).catch((error: Error) => error.message)
  const tries = () => asked.filter(({ file }) => file === 'world-fine.bin').length
  await vi.advanceTimersByTimeAsync(4_999)
  expect(tries()).toBe(1)
  await vi.advanceTimersByTimeAsync(1)
  expect(tries()).toBe(2)
  await vi.advanceTimersByTimeAsync(30_000)
  expect(tries()).toBe(3)
  await vi.advanceTimersByTimeAsync(120_000)
  expect(tries()).toBe(4)
  expect(await failed).toBe('world-fine.bin is broken')
  expect(asked.filter(({ file }) => file === 'world-fine.bin').map(({ afresh }) => afresh)).toEqual([false, true, true, true])

  broken.clear()
  await expect(store.prepare('isle', forEver())).rejects.toThrow('not asked for again')
  await vi.advanceTimersByTimeAsync(1_000_000)
  expect(tries()).toBe(4)
})

it('tells somebody who waits after the second failure, and tries afresh when they ask again', async () => {
  const { store, asked, broken } = setUp()
  broken.add('isle-1-fine.bin')
  const failed = store.prepare('isle', forEver(), true).catch((error: Error) => error.message)
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await failed).toBe('isle-1-fine.bin is broken')
  const before = asked.length
  await vi.advanceTimersByTimeAsync(1_000_000)
  expect(asked).toHaveLength(before) // nobody is waiting, so nothing goes on

  broken.clear()
  await store.prepare('isle', forEver(), true)
  expect(store.ready('isle')).toBe('yes')
})

it('goes on trying for somebody patient when another has been told', async () => {
  const { store, broken } = setUp()
  broken.add('world-fine.bin')
  const patient = store.whole(forEver())
  const told = store.prepare('isle', forEver(), true).catch((error: Error) => error.message)
  await vi.advanceTimersByTimeAsync(5_000)
  expect(await told).toBe('world-fine.bin is broken')
  broken.clear()
  await vi.advanceTimersByTimeAsync(30_000)
  expect((await patient).entry.id).toBe('world')
})

it('gets there in the end when a try works', async () => {
  const { store, broken } = setUp()
  broken.add('isle-1-fine.bin')
  const done = store.prepare('isle', forEver())
  await vi.advanceTimersByTimeAsync(1_000)
  broken.clear()
  await vi.advanceTimersByTimeAsync(5_000)
  await done
  expect(store.ready('isle')).toBe('yes')
})

it('stops fetching when nobody wants it, but not while somebody still does', async () => {
  const { store, slow, asked } = setUp()
  slow.add('world-fine.bin')
  const [one, other] = [new AbortController(), new AbortController()]
  const first = store.prepare('isle', one.signal).catch((reason) => reason)
  const second = store.prepare('reef', other.signal).catch((reason) => reason)
  await vi.advanceTimersByTimeAsync(0)
  expect(asked.filter(({ file }) => file === 'world-fine.bin')).toHaveLength(1)
  one.abort('changed my mind')
  expect(await first).toBe('changed my mind')
  slow.clear()
  const third = store.prepare('isle', forEver()).catch((reason) => reason)
  await vi.advanceTimersByTimeAsync(0)
  expect(asked.filter(({ file }) => file === 'world-fine.bin')).toHaveLength(1) // the second is still waiting for it
  other.abort('so did I')
  expect(await second).toBe('so did I')
  void third
})

it('waits for nothing more once it was stopped between two tries', async () => {
  const { store, broken, asked } = setUp()
  broken.add('world-fine.bin')
  const stop = new AbortController()
  const done = store.prepare('isle', stop.signal).catch((reason) => reason)
  await vi.advanceTimersByTimeAsync(1_000)
  stop.abort('enough')
  expect(await done).toBe('enough')
  const before = asked.length
  await vi.advanceTimersByTimeAsync(1_000_000)
  expect(asked).toHaveLength(before)
})

it('lets go of what was used longest ago, and never of the world or a place that is kept', async () => {
  const { store, gone, asked, names } = setUp()
  await store.prepare('isle', forEver())
  await store.prepare('reef', forEver())
  expect(store.bytes).toBe(4 * MAP_BYTES)
  store.trim(3 * MAP_BYTES)
  expect(gone).toEqual(['isle-2-fine.bin'])
  store.trim(0, ['reef'])
  expect(gone).toHaveLength(1)
  store.trim(0)
  expect(gone.sort()).toEqual(['isle-1-fine.bin', 'isle-2-fine.bin', 'reef-2-fine.bin'])
  expect(store.bytes).toBe(MAP_BYTES)

  asked.length = 0
  await store.prepare('isle', forEver())
  expect(names()).toEqual(['isle-1-fine.bin', 'isle-2-fine.bin', 'isle.bin'])
})

it('leaves nothing behind when it is put away, even in the middle of fetching', async () => {
  const { store, slow, gone } = setUp()
  slow.add('isle-2-fine.bin')
  const done = store.prepare('isle', forEver()).catch((error: Error) => error.message)
  await vi.advanceTimersByTimeAsync(0)
  store.dispose()
  expect(await done).toBe('The world was put away.')
  expect(gone.sort()).toEqual(['isle-1-fine.bin', 'world-fine.bin'])
  expect(store.bytes).toBe(0)
})

it('fetches the whole world alone for the globe, and once for everybody', async () => {
  const { store, names } = setUp()
  const [first, second] = await Promise.all([store.whole(forEver()), store.whole(forEver())])
  expect(names()).toEqual(['world-fine.bin'])
  expect(first.entry).toMatchObject({ id: 'world', level: 0, detail: 'fine' })
  expect(second.map).toBe(first.map)
  await store.prepare('isle', forEver())
  expect(names().filter((name) => name === 'world-fine.bin')).toHaveLength(1)
})

it('says so when there is no map of the whole world', async () => {
  await expect(setUp(emptyCatalogue).store.whole(forEver())).rejects.toThrow('no map of the whole world')
})
