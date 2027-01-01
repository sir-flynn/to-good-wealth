import { use } from 'react'
import type { Texture } from 'three'
import type { Preset } from '../../settings/quality'
import { untilThere } from '../../spare'
import deckBump from './deck-bump.webp'
import deck from './deck.webp'
import globeBump from './globe-bump.webp'
import globeRough from './globe-rough.webp'
import globeSmall from './globe-small.webp'
import globe from './globe.webp'
import { loadTexture } from './load'
import limestoneBump from './limestone-bump.webp'
import limestoneRough from './limestone-rough.webp'
import limestone from './limestone.webp'
import marbleRough from './marble-rough.webp'
import marble from './marble.webp'

type SurfaceLevel = Preset['surface']
interface Relief { bumpMap?: Texture; roughnessMap?: Texture }
export interface Pictures extends Relief { map: Texture }

export interface TextureSet { marble: Pictures; limestone: Pictures; deck: Pictures; globe: Pictures }

const colour = { colour: true }
const paving = { colour: true, tiles: true }
const relief = { tiles: true }

// The paving colours are the same at every level but the finest, so they are only fetched once.
let pavingColours: Promise<Texture[]> | undefined
const loadPaving = () => (pavingColours ??= Promise.all([marble, limestone, deck].map(url => loadTexture(url, paving))).catch((error: unknown) => {
  pavingColours = undefined // and asked for again
  throw error
}))

async function loadPlain(): Promise<TextureSet> {
  const [[marbleMap, limestoneMap, deckMap], globeMap] = await Promise.all([loadPaving(), loadTexture(globeSmall, colour)])
  return { marble: { map: marbleMap }, limestone: { map: limestoneMap }, deck: { map: deckMap }, globe: { map: globeMap } }
}

async function loadFine(): Promise<TextureSet> {
  const [
    [marbleMap, limestoneMap, deckMap], globeMap, marbleShine, limestoneRelief, limestoneShine, deckRelief, globeRelief, globeShine,
  ] = await Promise.all([
    loadPaving(), loadTexture(globe, colour), loadTexture(marbleRough, relief), loadTexture(limestoneBump, relief),
    loadTexture(limestoneRough, relief), loadTexture(deckBump, relief), loadTexture(globeBump), loadTexture(globeRough),
  ])
  return {
    marble: { map: marbleMap, roughnessMap: marbleShine },
    limestone: { map: limestoneMap, bumpMap: limestoneRelief, roughnessMap: limestoneShine },
    deck: { map: deckMap, bumpMap: deckRelief },
    globe: { map: globeMap, bumpMap: globeRelief, roughnessMap: globeShine },
  }
}

const LOADERS: Record<SurfaceLevel, () => Promise<TextureSet>> = {
  plain: loadPlain,
  fine: loadFine,
  finest: async () => (await import('./finest')).loadFinest(),
}

/** Carries the marks React leaves on a promise it has waited for, so that using one already settled never blinks. */
type Settled<T> = Promise<T> & { status?: 'fulfilled'; value?: T }
const sets = new Map<SurfaceLevel, Settled<TextureSet>>()

/** The pictures for a level of surface, asked for until they are there, and kept for the life of the page so that changing level and back costs nothing. */
export function textureSet(surface: SurfaceLevel): Promise<TextureSet> {
  let set = sets.get(surface)
  if (!set) {
    const loading: Settled<TextureSet> = untilThere(`surface ${surface}`, LOADERS[surface])
    void loading.then(value => Object.assign(loading, { status: 'fulfilled', value }))
    sets.set(surface, (set = loading))
  }
  return set
}

/** Suspends until the pictures are there. */
export const useTextures = (surface: SurfaceLevel): TextureSet => use(textureSet(surface))
