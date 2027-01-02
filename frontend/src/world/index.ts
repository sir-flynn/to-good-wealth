// The only door to the world. It comes by import(), after the board has been drawn, so that nobody waits for it.
import type { WebGLRenderer } from 'three'
import { buildGlobe, type GlobeOptions, type GlobePiece } from './globe/globe'
import { FINENESS } from './journey/fineness'
import { Journey, type BoardSide } from './journey/journey'
import type { Outing } from './journey/outing'
import { prepareOuting, rehearse, type Wanted } from './journey/prepare'
import type { Stage } from './journey/schedule'
import { breathe } from './maps/breathe'
import { catalogue, type Credit, creditsFor, creditsOf, extractsFor, filesFor, placesReady } from './maps/catalogue'
import type { Detail } from './maps/pack'
import { createMapStore, type MapStore } from './maps/store'
import { createUnpacker } from './maps/unpacker'
import { createUploader } from './maps/upload'
import type { DetailName } from './places/detail'
import { aboutPlace } from './places/place'

export type { GlobePiece } from './globe/globe'
export type { BoardSide, Journey } from './journey/journey'
export type { Outing } from './journey/outing'
export type { Stage } from './journey/schedule'

/** A place that can be visited, as a player is told of it. */
export interface Destination { id: string; name: string; where: string; /** How true it is. */ told: string; credits: Credit[]; /** Where the OpenStreetMap data behind its maps can be had. */ extracts: string[] }

export interface World {
  readonly maps: MapStore
  /** The places that have been built and whose maps are all in this build. */
  readonly destinations: Destination[]
  /** Who made the map that the globe on the board is painted from. */
  readonly globeCredits: Credit[]
  /** The globe on the board, from the map of the whole world, which it fetches first. The globe is let go of before the world is. */
  buildGlobe(options: Omit<GlobeOptions, 'breathe'>): Promise<GlobePiece>
  /** Makes a place and the way to it ready to be drawn. Whoever asked lets go of it, before the world. */
  prepare(id: string, wanted: Omit<Wanted, 'breathe'>): Promise<Outing>
  /** Has everything of a place that was made ready some time ago at hand again. */
  wake(outing: Outing, wanted: Omit<Wanted, 'breathe' | 'detail' | 'dots'>): Promise<void>
  /** Takes the globe and the camera for a trip to a place, which may not be ready yet. */
  depart(id: string, board: BoardSide, onStage: (stage: Stage) => void): Journey
  /** Dots in a picture while the camera travels. */
  dotsMoving(detail: DetailName): number
  dispose(): void
}

function destinationsAt(detail: Detail): Destination[] {
  return placesReady(detail).flatMap(id => {
    const about = aboutPlace(id)
    const files = filesFor(id, detail)!
    return about ? [{ id, name: about.name, where: about.where, told: about.told, credits: creditsFor(files), extracts: extractsFor(files) }] : []
  })
}

export function createWorld(gl: WebGLRenderer, detail: Detail): World {
  const maps = createMapStore({ detail, unpacker: createUnpacker(), uploader: createUploader(gl, breathe) })
  return {
    maps,
    destinations: destinationsAt(detail),
    globeCredits: creditsOf(catalogue.maps.filter(map => map.level === 0 && map.detail === detail)),
    async buildGlobe(options) {
      const { entry, map } = await maps.whole(options.signal)
      return buildGlobe(map, entry.steep, { ...options, breathe })
    },
    prepare: (id, wanted) => prepareOuting(gl, maps, id, wanted),
    wake: (outing, wanted) => rehearse(gl, outing, wanted),
    depart(id, board, onStage) {
      const spot = filesFor(id, detail)!.site
      return new Journey(gl, { board, spot, canvas: gl.domElement, onStage })
    },
    dotsMoving: detail => FINENESS[detail].moving,
    dispose: () => maps.dispose(),
  }
}
