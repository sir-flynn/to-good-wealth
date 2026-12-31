// One small, careful copy of sharp: little kept in memory, and no picture larger than anything we ask for. It is loaded when first
// used, so that what only reckons can be tested where the baker's own packages are not installed.
import { createRequire } from 'node:module'

let loaded
function load() {
  loaded = createRequire(import.meta.url)('sharp')
  loaded.cache(false)
  loaded.concurrency(2)
  return loaded
}
export const sharp = (input, options) => (loaded ?? load())(input, { limitInputPixels: 8192 * 8192, failOn: 'error', ...options })
