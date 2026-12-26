import { use } from 'react'
import type { Texture } from 'three'
import type { Preset } from '../../settings/quality'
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

type Detail = Preset['detail']
interface Relief { bumpMap?: Texture; roughnessMap?: Texture }
interface Surface extends Relief { map: Texture }

export interface TextureSet { marble: Surface; limestone: Surface; deck: Surface; globe: Surface }

const colour = { colour: true }
const paving = { colour: true, tiles: true }
const relief = { tiles: true }

// The colours of the paving are the same at every level, so they are only fetched once.
let pavingColours: Promise<Texture[]> | undefined
const loadPaving = () => (pavingColours ??= Promise.all([marble, limestone, deck].map(url => loadTexture(url, paving))))

async function loadPlain(): Promise<TextureSet> {
  const [[marbleMap, limestoneMap, deckMap], globeMap] = await Promise.all([loadPaving(), loadTexture(globeSmall, colour)])
  return { marble: { map: marbleMap }, limestone: { map: limestoneMap }, deck: { map: deckMap }, globe: { map: globeMap } }
}

async function loadRich(): Promise<TextureSet> {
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

const sets = new Map<Detail, Promise<TextureSet>>()
const ready = new Map<Detail, TextureSet>()

/** The pictures for a level of detail, kept for the life of the page so that changing level and back costs nothing. */
export function textureSet(detail: Detail): Promise<TextureSet> {
  let set = sets.get(detail)
  if (!set) {
    set = detail === 'high' ? loadRich() : loadPlain()
    set.then(loaded => ready.set(detail, loaded), () => sets.delete(detail)) // a failed download may be tried again
    sets.set(detail, set)
  }
  return set
}

/** Suspends until the pictures are there. */
export const useTextures = (detail: Detail): TextureSet => ready.get(detail) ?? use(textureSet(detail))
