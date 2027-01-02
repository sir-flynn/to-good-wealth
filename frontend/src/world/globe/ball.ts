import { type BufferGeometry, type DataTexture, SphereGeometry } from 'three'
import { EARTH, RELIEF } from './enamel'

/**
 * A ball of radius 1 with the land standing up from it, much too high as on any made globe. `sides` is how many it has all the way round.
 * `land` gives heights in metres, row by row from the north, starting at the date line.
 */
export function buildBall(land: DataTexture, sides: number): BufferGeometry {
  const ball = new SphereGeometry(1, sides, Math.round(sides * 0.625))
  const { position, uv } = ball.attributes
  const { data, width, height } = land.image as { data: Float32Array; width: number; height: number }
  for (let i = 0; i < position.count; i++) {
    const x = Math.min(width - 1, Math.floor(uv.getX(i) * width))
    const y = Math.min(height - 1, Math.floor((1 - uv.getY(i)) * height))
    const out = 1 + (Math.max(0, data[y * width + x]) * RELIEF) / EARTH
    position.setXYZ(i, position.getX(i) * out, position.getY(i) * out, position.getZ(i) * out)
  }
  return ball
}
