import { catalogue, filesFor, type Catalogue, type MapEntry, type PlaceFiles, type SiteEntry, type WorldFile } from './catalogue'
import type { Detail } from './pack'
import type { Site } from './site'
import type { Unpacker } from './unpacker'
import type { LoadedMap, Uploader } from './upload'

/** After a failure it waits this long before each new try, and then leaves the file alone until the page is opened again. */
const WAITS_MS = [5_000, 30_000, 120_000]
/** One is fetched while another is handed to the graphics card. More would hold too many open pictures at once. */
const AT_ONCE = 2

/** What a place has so far. The maps are the whole world first and then nearer, with none missing between them. */
export interface PlaceMaps { entries: MapEntry[]; maps: LoadedMap[]; site: Site | null }

export interface MapStore {
  /** Whether every file of a place is here, or enough of them to go part of the way. */
  ready(id: string): 'no' | 'part' | 'yes'
  /** Fetches what a place still lacks. Rejects if a file of it cannot be had, or is not in this build. */
  prepare(id: string, signal: AbortSignal): Promise<void>
  /** The map of the whole world alone, fetched if it is not here yet. Rejects as `prepare` does. */
  whole(signal: AbortSignal): Promise<{ entry: MapEntry; map: LoadedMap }>
  /** Which of the two sets of maps it holds. */
  readonly detail: Detail
  /** Null for a place that is not in this build. */
  place(id: string): PlaceMaps | null
  /** Bytes on the graphics card. */
  readonly bytes: number
  /** Lets go of what was used longest ago until no more than this is held. The whole world and the places in `keep` stay. */
  trim(most: number, keep?: string[]): void
  dispose(): void
}

interface Held<T> { thing: T; used: number }
interface Job { stop: AbortController; waiting: number; done: Promise<void> }

const pause = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const give = () => {
    clearTimeout(timer)
    reject(signal.reason)
  }
  const timer = setTimeout(() => {
    signal.removeEventListener('abort', give)
    resolve()
  }, ms)
  signal.addEventListener('abort', give, { once: true })
})

/** Settles with the job, or as soon as this one stops waiting for it. */
const orAborted = (done: Promise<void>, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const give = () => reject(signal.reason)
  signal.addEventListener('abort', give, { once: true })
  done.then(resolve, reject).finally(() => signal.removeEventListener('abort', give))
})

interface Needs { detail: Detail; unpacker: Unpacker; uploader: Uploader; files?: Catalogue }

export function createMapStore({ detail, unpacker, uploader, files = catalogue }: Needs): MapStore {
  const maps = new Map<string, Held<LoadedMap>>()
  const sites = new Map<string, Held<Site>>()
  const jobs = new Map<string, Job>()
  const lost = new Set<string>()
  const whole = new AbortController()
  let clock = 0

  const has = ({ file }: WorldFile) => maps.has(file) || sites.has(file)

  async function fetchOnce(entry: MapEntry | SiteEntry, signal: AbortSignal, afresh: boolean) {
    const unpacked = await unpacker.unpack(entry, signal, afresh)
    if ('map' in unpacked) {
      const map = await uploader.upload(unpacked.map, signal)
      if (signal.aborted) {
        map.dispose()
        signal.throwIfAborted()
      }
      maps.set(entry.file, { thing: map, used: ++clock })
    } else sites.set(entry.file, { thing: unpacked.place.site, used: ++clock })
  }

  async function persist(entry: MapEntry | SiteEntry, signal: AbortSignal) {
    for (let failures = 0; ; failures++) {
      try {
        return await fetchOnce(entry, signal, failures > 0)
      } catch (error) {
        signal.throwIfAborted()
        console.warn(`Could not get the map ${entry.file}.`, error)
        if (failures === WAITS_MS.length) {
          lost.add(entry.file)
          throw error
        }
      }
      await pause(WAITS_MS[failures], signal)
    }
  }

  /** Several may want one file. It is fetched once, and given up only when none of them wants it any more. */
  async function load(entry: MapEntry | SiteEntry, signal: AbortSignal) {
    signal.throwIfAborted()
    if (has(entry)) return
    if (lost.has(entry.file)) throw new Error('This map could not be had, and is not asked for again until the page is opened afresh')
    let job = jobs.get(entry.file)
    if (!job) {
      const stop = new AbortController()
      job = { stop, waiting: 0, done: persist(entry, AbortSignal.any([stop.signal, whole.signal])) }
      jobs.set(entry.file, job)
      const begun = job
      const end = () => { if (jobs.get(entry.file) === begun) jobs.delete(entry.file) }
      job.done.then(end, end)
    }
    job.waiting++
    try {
      await orAborted(job.done, signal)
    } finally {
      if (--job.waiting === 0 && !has(entry)) {
        jobs.delete(entry.file) // somebody who asks from now on starts again
        job.stop.abort()
      }
    }
  }

  function use(found: PlaceFiles) {
    clock++
    for (const { file } of [...found.maps, found.site]) {
      const held = maps.get(file) ?? sites.get(file)
      if (held) held.used = clock
    }
  }

  return {
    detail,
    ready(id) {
      const found = filesFor(id, detail, files)
      if (!found || !has(found.maps[0])) return 'no'
      return [...found.maps, found.site].every(has) ? 'yes' : 'part'
    },
    async prepare(id, signal) {
      const found = filesFor(id, detail, files)
      if (!found) throw new Error(`There are no maps of "${id}"`)
      const queue = [...found.maps, found.site]
      const failed = new AbortController() // one that cannot be had stops the rest
      const either = AbortSignal.any([signal, failed.signal])
      const work = async () => {
        for (let next = queue.shift(); next; next = queue.shift()) await load(next, either)
      }
      try {
        await Promise.all(Array.from({ length: AT_ONCE }, work))
      } catch (error) {
        failed.abort(error)
        throw error
      }
      use(found)
    },
    async whole(signal) {
      const entry = files.maps.find((map) => map.level === 0 && map.detail === detail)
      if (!entry) throw new Error('There is no map of the whole world')
      await load(entry, signal)
      return { entry, map: maps.get(entry.file)!.thing }
    },
    place(id) {
      const found = filesFor(id, detail, files)
      if (!found) return null
      use(found)
      const gap = found.maps.findIndex((entry) => !has(entry))
      const entries = gap < 0 ? found.maps : found.maps.slice(0, gap)
      return { entries, maps: entries.map(({ file }) => maps.get(file)!.thing), site: sites.get(found.site.file)?.thing ?? null }
    },
    get bytes() {
      return [...maps.values()].reduce((sum, { thing }) => sum + thing.bytes, 0)
    },
    trim(most, keep = []) {
      const kept = new Set(keep.flatMap((id) => {
        const found = filesFor(id, detail, files)
        return found ? [...found.maps, found.site].map(({ file }) => file) : []
      }))
      for (const { file, level } of files.maps) if (level === 0) kept.add(file)
      const spare = [...maps].filter(([file]) => !kept.has(file)).sort(([, a], [, b]) => a.used - b.used)
      let held = this.bytes
      for (const [file, { thing }] of spare) {
        if (held <= most) break
        held -= thing.bytes
        thing.dispose()
        maps.delete(file)
      }
      // outlines are no use without their maps
      for (const { file, maps: within } of files.sites) {
        const near = files.maps.find((map) => map.id === within.at(-1) && map.detail === detail)
        if (!kept.has(file) && near && !maps.has(near.file)) sites.delete(file)
      }
    },
    dispose() {
      whole.abort(new Error('The world was put away.'))
      unpacker.dispose()
      uploader.dispose()
      for (const { thing } of maps.values()) thing.dispose()
      maps.clear()
      sites.clear()
    },
  }
}
