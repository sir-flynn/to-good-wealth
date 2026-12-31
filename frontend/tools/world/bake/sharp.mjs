// One small, careful copy of sharp: little kept in memory, and no picture larger than anything we ask for.
import loaded from 'sharp'

loaded.cache(false)
loaded.concurrency(2)
export const sharp = (input, options) => loaded(input, { limitInputPixels: 8192 * 8192, failOn: 'error', ...options })
