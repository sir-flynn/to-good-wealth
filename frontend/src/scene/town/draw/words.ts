import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat } from 'three'
import { WORDS } from '../kit/words'

/** Lines of words on the sheet, two words to a line. */
export const SIGN_ROWS = 32
const [WIDE, HIGH] = [1024, SIGN_ROWS * 32]

/** Lines written in one task, and the dots from one to the next. */
const [LINES, LINE] = [4, 32]

let sheet: DataTexture | undefined
/** The words over the shops, written once for every town on the page. Only the page itself can write them: a worker has no lettering. */
export function wordSheet() {
  if (sheet) return sheet
  const made = new DataTexture(new Uint8Array(WIDE * HIGH), WIDE, HIGH, RedFormat)
  Object.assign(made, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8 })
  /** A few lines to a task, since reading them back takes a while. Signs stay blank until it is done. */
  const write = async () => {
    const canvas = document.createElement('canvas')
    Object.assign(canvas, { width: WIDE, height: LINES * LINE })
    const pen = canvas.getContext('2d', { willReadFrequently: true })!
    Object.assign(pen, { fillStyle: '#fff', textAlign: 'center', textBaseline: 'middle' })
    const ink = made.image.data as Uint8Array
    for (let first = 0; first * 2 < WORDS.length; first += LINES) {
      pen.clearRect(0, 0, WIDE, LINES * LINE)
      WORDS.slice(first * 2, (first + LINES) * 2).forEach((word, i) => {
        let size = 24
        do pen.font = `${size}px "Krona One", "Albert Sans Variable", "Segoe UI", sans-serif`
        while (pen.measureText(word).width > 480 && --size > 9)
        pen.fillText(word, 256 + (i % 2) * 512, 17 + Math.floor(i / 2) * LINE)
      })
      const { data } = pen.getImageData(0, 0, WIDE, LINES * LINE)
      // the sheet is kept the right way up for the graphics card, whose first line is the lowest
      for (let y = 0; y < LINES * LINE && first * LINE + y < HIGH; y++) {
        const row = (HIGH - 1 - first * LINE - y) * WIDE
        for (let x = 0; x < WIDE; x++) ink[row + x] = data[(y * WIDE + x) * 4 + 3]
      }
      await new Promise((resolve) => setTimeout(resolve))
    }
    made.needsUpdate = true
  }
  void document.fonts.load('24px "Krona One"').then(write, write)
  return (sheet = made)
}
