import atlas from 'world-atlas/land-10m.json'
import { seeded } from '../../../src/scene/board/noise'
import { colours, drawMap, type LandAtlas, landOf, type Layer, outlines } from '../map'
import { layeredNoise, ramp } from './noise'

/** Shallows in enough steps to read as one slope. */
const SHALLOWS = [74, 56, 42, 30, 21, 13, 7]
/** How far the coast is rounded over, in pixels of the finished picture. */
const EASED = 3

type Tint = (x: number, y: number, isLand: number) => number

/** Multiplies every point by a tint, which is told how much of it is land. */
function weather(picture: HTMLCanvasElement, mask: HTMLCanvasElement, tint: Tint): HTMLCanvasElement {
  const { width, height } = picture
  const context = picture.getContext('2d')!
  const image = context.getImageData(0, 0, width, height)
  const ground = mask.getContext('2d')!.getImageData(0, 0, width, height).data
  for (let j = 0, k = 0; j < height; j++) {
    for (let i = 0; i < width; i++, k += 4) {
      const value = tint(i / width, j / height, ground[k] / 255)
      for (let c = 0; c < 3; c++) image.data[k + c] *= value
    }
  }
  context.putImageData(image, 0, 0)
  return picture
}

/** The same globe with truer coasts, sloping shallows, cloudy stone for its land, and hills worn into it. */
export function globe(width: number, relief: number) {
  const random = seeded(5)
  const drawn = outlines(landOf(atlas as unknown as LandAtlas))
  const cloud = layeredNoise(8, 5, 5, random)
  const grain = layeredNoise(420, 210, 2, random)
  const hills = layeredNoise(38, 19, 5, random)
  const whole: Layer = ['fill', drawn.land, '#fff']
  const mask = (size: number) => drawMap(size, '#000', [whole])
  const height = drawMap(relief, '#000', [])
  const context = height.getContext('2d')!
  context.filter = `blur(${EASED}px)`
  const land = mask(relief)
  for (const turn of [-1, 0, 1]) context.drawImage(land, turn * relief, 0) // the blur carries on round the back
  return {
    'globe-finest': weather(colours(width, drawn, SHALLOWS), mask(width), (x, y, isLand) =>
      1 + (cloud(x, y) * 0.16 + grain(x, y) * 0.06) * (0.35 + 0.65 * isLand)),
    'globe-finest-bump': weather(height, land, (x, y, isLand) =>
      0.8 + isLand * (ramp(-0.5, 0.9, hills(x, y)) * 0.2 + grain(x, y) * 0.03)),
  }
}
