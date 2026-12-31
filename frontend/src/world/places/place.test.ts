import { Texture, type WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import type { MapEntry } from '../maps/catalogue'
import type { LoadedMap } from '../maps/upload'
import { DETAILS } from './detail'
import { testSite } from './fixtures'
import { builtPlaces, createPlace, type Wanted } from './place'

const entries = [50_000, 12_500, 3_125].map((half, i) => ({ half, steep: 1, level: i + 4 }) as MapEntry)
const maps = entries.map(() => ({ look: new Texture(), lie: new Texture() }) as LoadedMap)
/** No graphics card: npm run world:places tries a real one. */
const noCard = () => ({
  extensions: { has: () => false }, getContext: () => ({}), debug: {}, getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
  setRenderTarget: vi.fn(), compileAsync: async () => {},
}) as unknown as WebGLRenderer
const wanted = (more: Partial<Wanted> = {}): Wanted => ({ id: builtPlaces[0], site: testSite, entries, maps, detail: DETAILS.low, signal: new AbortController().signal, breathe: async () => {}, ...more })

it('turns down a place that nobody has built, such as a private home', async () => {
  await expect(createPlace(noCard(), wanted({ id: 'invented-house' }))).rejects.toThrow('Nobody has built "invented-house"')
})

it('turns down a place whose maps have not all come', async () => {
  await expect(createPlace(noCard(), wanted({ entries: entries.slice(0, 2), maps: maps.slice(0, 2) }))).rejects.toThrow('too few maps')
})

it('begins nothing for a place that is no longer wanted', async () => {
  const stop = new AbortController()
  stop.abort(new Error('changed my mind'))
  await expect(createPlace(noCard(), wanted({ signal: stop.signal }))).rejects.toThrow('changed my mind')
})
