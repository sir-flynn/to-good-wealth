// The only door to the world. It comes by import(), after the board has been drawn, so that nobody waits for it.
import type { WebGLRenderer } from 'three'
import { buildGlobe, type GlobeOptions, type GlobePiece } from './globe/globe'
import { breathe } from './maps/breathe'
import type { Detail } from './maps/pack'
import { createMapStore, type MapStore } from './maps/store'
import { createUnpacker } from './maps/unpacker'
import { createUploader } from './maps/upload'

export type { GlobePiece } from './globe/globe'

export interface World {
  readonly maps: MapStore
  /** The globe on the board, from the map of the whole world, which it fetches first. The globe is let go of before the world is. */
  buildGlobe(options: Omit<GlobeOptions, 'breathe'>): Promise<GlobePiece>
  dispose(): void
}

export function createWorld(gl: WebGLRenderer, detail: Detail): World {
  const maps = createMapStore({ detail, unpacker: createUnpacker(), uploader: createUploader(gl, breathe) })
  return {
    maps,
    async buildGlobe(options) {
      const { entry, map } = await maps.whole(options.signal)
      return buildGlobe(map, entry.steep, { ...options, breathe })
    },
    dispose: () => maps.dispose(),
  }
}
