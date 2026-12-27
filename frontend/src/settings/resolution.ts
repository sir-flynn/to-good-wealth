import type { Preset } from './quality'

/** As many as a 4K screen has. A canvas is never larger. */
const MOST_PIXELS = 3840 * 2160
/** Room to draw an ordinary screen nearly twice over along each side, at a pace that a strong graphics card keeps up with. */
const MOST_DRAWN = 7_400_000
/** The colour and depth of every sample are kept until the picture is done, so this bounds the memory it takes. */
const MOST_SAMPLES = 36_000_000
/** What the levels below use at any size, which the finest never goes under. */
export const USUAL_SAMPLES = 4

type Drawn = Pick<Preset, 'dpr' | 'oversample'>

const within = (budget: number, width: number, height: number) => Math.sqrt(budget / Math.max(1, width * height))

/** Pixels on the canvas for each point of the page. A level that draws more than the canvas holds never lets a huge screen run away. */
export function canvasRatio({ dpr: [least, most], oversample }: Drawn, width: number, height: number, screenRatio: number): number {
  const ratio = Math.min(most, Math.max(least, screenRatio))
  return oversample === 1 ? ratio : Math.min(ratio, Math.max(least, within(MOST_PIXELS, width, height)))
}

/** How many pixels to draw along each side of one on the canvas, up to the most that the level wants for each point of the page. `largest` is the biggest picture the graphics card can hold. */
export function oversampling({ dpr: [, most], oversample }: Drawn, width: number, height: number, ratio: number, largest: number): number {
  const room = Math.min(within(MOST_DRAWN, width * ratio, height * ratio), largest / (Math.max(width, height) * ratio))
  return Math.max(1, Math.min(oversample, most / ratio, room))
}

/** Edges are smoothed with up to `most` samples a pixel. A picture so large that they would fill the memory gets the usual few. */
export const samplesFor = (width: number, height: number, most: number): number =>
  Math.min(most, most * width * height > MOST_SAMPLES ? USUAL_SAMPLES : most)
