import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { chance } from '../../kit/random'

const SIDE = 128
const WAVES = 44
/** The steepest slope the picture can hold, where the usual one is 1. */
export const STEEPEST = 3.2

/**
 * A patch of ripples that joins on to itself: how steep the water stands along x and along z, and the squares of both. The card makes the
 * smaller copies, and what is lost in them, the mean of the squares less the square of the mean, says how rough the water is where its
 * ripples are too small to be seen. So nothing in it ever flickers, and a reflection knows how far to spread.
 */
export function ripples(): DataTexture {
  const random = chance(4711)
  let usual = 0
  const waves = Array.from({ length: WAVES }, (_, w) => {
    // most run with the wind, some athwart it, the small ones every way
    const size = 1.5 + 26 * (w / WAVES) ** 1.5
    const way = 0.5 + (random() + random() - 1) * (1.1 + w / WAVES)
    const [m, n] = [Math.round(Math.cos(way) * size) || 1, Math.round(Math.sin(way) * size)]
    const long = Math.hypot(m, n)
    usual += long ** -0.5 / 4
    return [m, n, long ** -1.25, random() * 6.2832]
  })
  usual = Math.sqrt(usual) * STEEPEST
  const dots = new Uint8Array(SIDE * SIDE * 4)
  for (let i = 0; i < SIDE * SIDE; i++) {
    let [a, b] = [0, 0]
    for (const [m, n, high, start] of waves) {
      const s = Math.cos((i % SIDE * m + Math.floor(i / SIDE) * n) / SIDE * 6.283185 + start) * high / usual
      a += s * m
      b += s * n
    }
    dots.set([a * 127.5 + 127.5, b * 127.5 + 127.5, a * a * 255, b * b * 255].map((each) => Math.min(255, Math.max(0, Math.round(each)))), i * 4)
  }
  const picture = new DataTexture(dots, SIDE, SIDE)
  Object.assign(picture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 2, needsUpdate: true })
  return picture
}
