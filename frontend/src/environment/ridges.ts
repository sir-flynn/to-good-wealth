import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat } from 'three'
import { fract, smoothstep } from './math'

const WIDTH = 4096
const TURN = Math.PI * 2
/** Eroded desert ridges, nearest first: distance, height, noise scale and offset. */
const LAYERS = [[690, 11, 8, 130], [840, 27, 6, 57], [1000, 46, 5, 3]] as const

const hash = (i: number) => fract(Math.sin(i * 127.1) * 43758.5453)

function wave(x: number) {
  const i = Math.floor(x)
  return hash(i) + (hash(i + 1) - hash(i)) * smoothstep(0, 1, x - i)
}

function ridge(x: number) {
  let sum = 0
  let weight = 0.55
  let scale = 1
  for (let i = 0; i < 6; i++) {
    sum += weight * (i ? 1 - Math.abs(wave(x * scale + i * 31) * 2 - 1) : wave(x))
    weight *= 0.36
    scale *= 2.3
  }
  return sum
}

function slope([distance, height, scale, offset]: (typeof LAYERS)[number], angle: number) {
  const at = (a: number) => Math.pow(ridge(a * scale + offset), 1.5)
  // The last stretch, behind the opening view, eases into the start so the circle has no cliff.
  const seam = smoothstep(2.6 * Math.PI, 3 * Math.PI, angle)
  const shape = seam > 0 ? at(angle) * (1 - seam) + at(angle - TURN) * seam : at(angle)
  return (height * (0.12 + shape)) / distance
}

/** Skyline heights by compass bearing, so the sky and its reflection share one cheap lookup. */
export function createRidgeTexture() {
  const data = new Uint16Array(WIDTH * 4)
  for (let i = 0; i < WIDTH; i++) {
    const angle = ((i + 0.5) / WIDTH) * TURN + Math.PI
    LAYERS.forEach((layer, channel) => {
      data[i * 4 + channel] = DataUtils.toHalfFloat(slope(layer, angle))
    })
  }
  const texture = new DataTexture(data, WIDTH, 1, RGBAFormat, HalfFloatType)
  texture.wrapS = RepeatWrapping
  texture.wrapT = ClampToEdgeWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}
