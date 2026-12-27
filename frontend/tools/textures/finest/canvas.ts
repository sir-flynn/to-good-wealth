export type Colour = readonly [r: number, g: number, b: number]
type Paint = (x: number, y: number) => Colour | number

export const mix = (a: Colour, b: Colour, t: number): Colour => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const shade = (colour: Colour, by: number): Colour => [colour[0] * by, colour[1] * by, colour[2] * by]

/** Fills a square picture point by point, from 0 to 1 in each colour. A plain number is a grey. */
export function fill(size: number, paint: Paint): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const image = context.createImageData(size, size) // clamps and rounds by itself
  for (let j = 0, k = 0; j < size; j++) {
    for (let i = 0; i < size; i++, k += 4) {
      const value = paint(i / size, j / size)
      for (let c = 0; c < 3; c++) image.data[k + c] = 255 * (typeof value === 'number' ? value : value[c])
      image.data[k + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}
