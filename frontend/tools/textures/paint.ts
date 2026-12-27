import { globe as finestGlobe } from './finest/globe'
import { limestone as finestLimestone, marble as finestMarble } from './finest/stone'
import { deck as finestDeck } from './finest/timber'
import { globe } from './map'
import { limestone, marble } from './stone'
import { deck } from './timber'

const QUALITY = 0.86

declare global {
  interface Window { pictures?: Record<string, string> }
}

const plain = () => ({ ...marble(1024), ...limestone(1024), ...deck(1024), ...globe() })
/** For the finest surfaces only. Stone runs over several slabs, so it needs more than the decking of a single space. */
const finest = () => ({ ...finestMarble(4096, 1024), ...finestLimestone(4096, 1024), ...finestDeck(2048), ...finestGlobe(4096, 2048) })

/** Every picture as a WebP data address, for paint.mjs to save. */
window.pictures = Object.fromEntries(
  Object.entries({ ...plain(), ...finest() }).map(([name, canvas]) => [name, canvas.toDataURL('image/webp', QUALITY)]),
)
