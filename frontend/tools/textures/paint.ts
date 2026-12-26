import { globe } from './map'
import { limestone, marble } from './stone'
import { deck } from './timber'

const QUALITY = 0.86

declare global {
  interface Window { pictures?: Record<string, string> }
}

/** Every picture as a WebP data address, for paint.mjs to save. */
window.pictures = Object.fromEntries(
  Object.entries({ ...marble(1024), ...limestone(1024), ...deck(1024), ...globe() }).map(([name, canvas]) => [name, canvas.toDataURL('image/webp', QUALITY)]),
)
