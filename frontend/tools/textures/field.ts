/** A value from 0 to 1 at every point of the unit square. */
export type Field = (x: number, y: number) => number
/** How fast red, green and blue fall away as a colour darkens; higher fades sooner. */
export type Shade = readonly [r: number, g: number, b: number]

const GREY: Shade = [1, 1, 1]

const byte = (value: number) => Math.min(255, Math.max(0, Math.round(value * 255)))

/** Works a field out once for a picture of this size, for use in more than one of them. */
export function cached(size: number, field: Field): Field {
  const values = new Float32Array(size * size)
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) values[k] = field(i / size, j / size)
  return (x, y) => values[Math.round(y * size) * size + Math.round(x * size)]
}

/** Pale where the field is high, falling towards the shade's own hue where it is low. */
export function paint(size: number, value: Field, shade: Shade = GREY): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const image = context.createImageData(size, size)
  for (let j = 0, k = 0; j < size; j++) {
    for (let i = 0; i < size; i++, k += 4) {
      const v = Math.max(0, value(i / size, j / size))
      for (let c = 0; c < 3; c++) image.data[k + c] = byte(v ** shade[c])
      image.data[k + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}
