import { DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three'
import { hash01, lerp, smoothstep } from '../math'

/** How far the hollows go before they start again, in the units of the board. */
export const HOLLOWS_SPAN = 8
const SIZE = 256
/** Hollows across the whole span, and how much each size of them counts for. The span holds a whole number of each, so the edges meet. */
const LAYERS = [[8, 0.62], [20, 0.27], [52, 0.11]] as const
const BENDS = 13
const BENT_BY = 0.5 / HOLLOWS_SPAN

/** Smooth noise from 0 to 1 that repeats after `cells` whole steps. */
function createNoise(cells: number, seed: string) {
  const corners = Float32Array.from({ length: cells * cells }, (_, i) => hash01(`${seed}/${i}`))
  const corner = (column: number, row: number) => corners[(row % cells) * cells + (column % cells)]
  return (u: number, v: number) => {
    const [x, y] = [(((u % 1) + 1) % 1) * cells, (((v % 1) + 1) % 1) * cells]
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const across = smoothstep(0, 1, x - i)
    return lerp(lerp(corner(i, j), corner(i + 1, j), across), lerp(corner(i, j + 1), corner(i + 1, j + 1), across), smoothstep(0, 1, y - j))
  }
}

/** 0 to 1 for each point of a square that repeats: how low the ground lies, in broad hollows with ragged edges. */
export function hollowsAt(size: number): Float32Array {
  const layers = LAYERS.map(([cells, weight]) => ({ noise: createNoise(cells, `hollows ${cells}`), weight }))
  const [bendU, bendV] = [createNoise(BENDS, 'bend across'), createNoise(BENDS, 'bend along')]
  return Float32Array.from({ length: size * size }, (_, i) => {
    const [u, v] = [(i % size) / size, Math.floor(i / size) / size]
    const [s, t] = [u + bendU(u, v) * BENT_BY, v + bendV(u, v) * BENT_BY]
    return layers.reduce((sum, { noise, weight }) => sum + noise(s, t) * weight, 0)
  })
}

/** Level ground, for as long as no puddles are drawn. */
export const createLevelGround = () => new DataTexture(new Uint16Array(1), 1, 1, RedFormat, HalfFloatType)

/** Worked out once, as every wet point on the screen would otherwise do it again in every frame. */
export function createHollows(): DataTexture {
  const texture = new DataTexture(Uint16Array.from(hollowsAt(SIZE), DataUtils.toHalfFloat), SIZE, SIZE, RedFormat, HalfFloatType)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
