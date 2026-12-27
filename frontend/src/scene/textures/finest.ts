import deckBump from './deck-finest-bump.webp'
import deck from './deck-finest.webp'
import globeBump from './globe-finest-bump.webp'
import globe from './globe-finest.webp'
import globeRough from './globe-rough.webp'
import limestoneBump from './limestone-finest-bump.webp'
import limestoneRough from './limestone-finest-rough.webp'
import limestone from './limestone-finest.webp'
import { loadTexture } from './load'
import marbleRough from './marble-finest-rough.webp'
import marble from './marble-finest.webp'
import type { TextureSet } from './sets'

const ANISOTROPY = 16 // three holds it to what the graphics card offers
const paving = { colour: true, tiles: true, anisotropy: ANISOTROPY }
const shine = { tiles: true, anisotropy: ANISOTROPY }
const height = { tiles: true, anisotropy: ANISOTROPY, single: true }

/** Larger pictures, painted afresh, that only the finest surfaces fetch. */
export async function loadFinest(): Promise<TextureSet> {
  const [
    marbleMap, marbleShine, limestoneMap, limestoneRelief, limestoneShine, deckMap, deckRelief, globeMap, globeRelief, globeShine,
  ] = await Promise.all([
    loadTexture(marble, paving), loadTexture(marbleRough, shine),
    loadTexture(limestone, paving), loadTexture(limestoneBump, height), loadTexture(limestoneRough, shine),
    loadTexture(deck, paving), loadTexture(deckBump, height),
    loadTexture(globe, paving), loadTexture(globeBump, height), loadTexture(globeRough),
  ])
  return {
    marble: { map: marbleMap, roughnessMap: marbleShine },
    limestone: { map: limestoneMap, bumpMap: limestoneRelief, roughnessMap: limestoneShine },
    deck: { map: deckMap, bumpMap: deckRelief },
    globe: { map: globeMap, bumpMap: globeRelief, roughnessMap: globeShine },
  }
}
