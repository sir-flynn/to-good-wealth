import { chance } from '../random'
import type { Pen } from '../land/plan'

const CELL = 256
export const COLUMNS = 4
export const ROWS = 3
export const SHEET = { width: COLUMNS * CELL, height: ROWS * CELL }
/** Where each drawing lies on the sheet, counted along its rows. */
export const SPRAY = 0
export const LOOSE = 1
export const FIR = 2
export const MAPLE = 3
export const FLOWER = 4
export const DENSE = 5
export const BARK = 6
export const LAUREL = 7
/** Hundreds of small leaves, and the same without a gap, for crowns of few sprays: those keep small leaves however large a spray is. */
export const MANY = 8
export const THICK = 9
/** A bough of an evergreen that hangs, full to its edges. */
export const BOUGH = 10
/** Plain oval leaves, broad and glossy, one over another: a magnolia, a camellia, a rubber tree. */
export const OVAL = 11

const FULL = 6.283

/** Draws every leaf, flower and piece of bark that grows at a place, in greys that each plant tints for itself. */
export function drawLeaves(pen: Pen) {
  const random = chance(404)
  const grey = (v: number, warm = 0) => `rgb(${Math.min(255, v * (1 + warm)) | 0},${Math.min(255, v) | 0},${Math.min(255, v * (0.86 - warm)) | 0})`

  function cell(i: number, draw: () => void) {
    pen.save()
    pen.beginPath()
    pen.rect(i % COLUMNS * CELL, Math.floor(i / COLUMNS) * CELL, CELL, CELL)
    pen.clip()
    pen.translate((i % COLUMNS + 0.5) * CELL, (Math.floor(i / COLUMNS) + 0.5) * CELL)
    draw()
    pen.restore()
  }

  function leaf(x: number, y: number, turn: number, long: number, wide: number, shade: number, maple = false, green = false) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    const warm = (random() - 0.5) * 0.16
    pen.fillStyle = green ? `rgb(${shade * 0.5 | 0},${shade * 0.9 | 0},${shade * 0.34 | 0})` : grey(shade, warm)
    pen.beginPath()
    if (maple) {
      for (let i = 0; i < 11; i++) {
        const t = (i / 10 - 0.5) * 4.7
        const size = i % 2 ? 0.5 : 1 - Math.abs(t) * 0.14
        pen.lineTo(Math.cos(t) * long * 0.55 * size + long * 0.35, Math.sin(t) * long * 0.55 * size)
      }
    } else {
      pen.moveTo(0, 0)
      pen.quadraticCurveTo(long * 0.45, -wide, long, 0)
      pen.quadraticCurveTo(long * 0.45, wide, 0, 0)
    }
    pen.closePath()
    pen.fill()
    pen.strokeStyle = green ? pen.fillStyle : grey(shade * 1.22)
    pen.lineWidth = 1.2
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.lineTo(long * 0.86, 0)
    pen.stroke()
    pen.restore()
  }

  const spray = (count: number, reach: number, long: number, wide: number, maple = false) => () => {
    for (let i = 0; i < count; i++) {
      const a = random() * FULL
      const d = Math.sqrt(random()) * reach
      leaf(Math.cos(a) * d, Math.sin(a) * d, a + (random() - 0.5) * 1.7, long * (0.7 + random() * 0.6), wide * (0.8 + random() * 0.4), 118 + i / count * 100 + random() * 34, maple)
    }
  }

  function bough() { // its root is at the bottom
    pen.strokeStyle = grey(96)
    pen.lineWidth = 5
    pen.beginPath()
    pen.moveTo(0, 126)
    pen.lineTo(0, -112)
    pen.stroke()
    for (let i = 0; i < 44; i++) {
      const y = 118 - i * 5.3
      const long = 104 * Math.sin(Math.min(1, (i + 7) / 20) * 1.571) * (1 - i / 50)
      for (const s of [-1, 1]) {
        const a = -1.571 + s * (1.02 + random() * 0.16)
        pen.strokeStyle = grey(116 + random() * 90)
        pen.lineWidth = 7
        pen.lineCap = 'round'
        pen.beginPath()
        pen.moveTo(0, y)
        pen.lineTo(Math.cos(a) * long, y + Math.sin(a) * long * 0.66 + 8)
        pen.stroke()
      }
    }
  }

  /** Many small heads of several tones, thickest in the middle, with green between and under them. The green keeps its own colour whatever the flowers have: see growing.ts. */
  function flowers() {
    const spot = (reach: number) => {
      const [a, d] = [random() * FULL, Math.sqrt(random()) * reach]
      return [Math.cos(a) * d, Math.sin(a) * d] as const
    }
    for (let i = 0; i < 64; i++) leaf(...spot(104), random() * 6.3, 20 + random() * 16, 7, 92 + random() * 74, false, true)
    for (let i = 0; i < 62; i++) {
      const [x, y] = spot(112)
      const [size, tone, a] = [5.5 + random() * 4.5, 166 + random() * 84, random() * 6.3]
      for (let petal = 0; petal < 5; petal++) {
        const t = petal / 5 * FULL + a
        pen.fillStyle = grey(tone + random() * 20 - 10, 0.06)
        pen.beginPath()
        pen.arc(x + Math.cos(t) * size * 0.66, y + Math.sin(t) * size * 0.66, size * 0.58, 0, 7)
        pen.fill()
      }
      pen.fillStyle = grey(tone * 0.66, 0.14)
      pen.beginPath()
      pen.arc(x, y, size * 0.3, 0, 7)
      pen.fill()
      if (i % 4 === 0) leaf(...spot(100), random() * 6.3, 18 + random() * 10, 6, 110 + random() * 60, false, true)
    }
  }

  function dense() {
    pen.fillStyle = grey(70)
    pen.fillRect(-128, -128, CELL, CELL)
    for (let i = 0; i < 620; i++) leaf((random() - 0.5) * 290, (random() - 0.5) * 290, random() * 6.3, 30, 9, 74 + i / 620 * 108 + random() * 34)
  }

  function bark() {
    pen.fillStyle = grey(170)
    pen.fillRect(-128, -128, CELL, CELL)
    for (let i = 0; i < 260; i++) {
      pen.strokeStyle = grey(110 + random() * 120)
      pen.lineWidth = 1 + random() * 4
      const [x, y] = [(random() - 0.5) * CELL, (random() - 0.5) * CELL]
      pen.beginPath()
      pen.moveTo(x, y)
      pen.lineTo(x + (random() - 0.5) * 9, y + 20 + random() * 60)
      pen.stroke()
    }
  }

  // in this order, because they share one run of chance
  cell(SPRAY, spray(150, 88, 34, 10))
  cell(LOOSE, spray(74, 90, 36, 11))
  cell(MAPLE, spray(84, 86, 44, 0, true))
  cell(LAUREL, spray(84, 80, 50, 12))
  cell(FIR, bough)
  cell(FLOWER, flowers)
  cell(DENSE, dense)
  cell(BARK, bark)
  cell(MANY, () => {
    for (let i = 0; i < 560; i++) {
      const [a, d] = [random() * FULL, Math.sqrt(random())]
      // ragged, so that no crown has the edge of a coin
      const reach = 92 + 15 * Math.sin(a * 3 + 1) + 9 * Math.sin(a * 7)
      leaf(Math.cos(a) * d * reach, Math.sin(a) * d * reach, a + (random() - 0.5) * 2.4, 17 + random() * 7, 5.4, 108 + i / 560 * 96 + random() * 40)
    }
  })
  cell(THICK, () => {
    pen.fillStyle = grey(104)
    pen.fillRect(-128, -128, CELL, CELL)
    for (let i = 0; i < 1500; i++) leaf((random() - 0.5) * 280, (random() - 0.5) * 280, random() * FULL, 15, 5, 92 + i / 1500 * 96 + random() * 40)
  })
  cell(BOUGH, () => { // its root is at the bottom
    for (let i = 0; i < 260; i++) {
      const up = i / 260
      const side = (random() - 0.5) * 2
      const wide = 118 * Math.sin(Math.min(1, (1 - up) * 1.5 + 0.06) * Math.PI / 2) * Math.min(1, up * 4 + 0.25)
      pen.strokeStyle = grey(96 + random() * 104, -0.04)
      pen.lineWidth = 3 + random() * 2.5
      pen.lineCap = 'round'
      const [x, y] = [side * wide * 0.8, 122 - up * 226]
      pen.beginPath()
      pen.moveTo(x * 0.55, y + 16)
      pen.lineTo(x, y - 10 - random() * 8)
      pen.stroke()
    }
  })
  cell(OVAL, () => {
    for (let i = 0; i < 96; i++) {
      const [a, d] = [random() * FULL, Math.sqrt(random()) * 92]
      const [x, y, turn, long, wide] = [Math.cos(a) * d, Math.sin(a) * d, random() * FULL, 17 + random() * 7, 7.5 + random() * 2.5]
      const shade = 84 + i / 96 * 84 + random() * 44
      pen.save()
      pen.translate(x, y)
      pen.rotate(turn)
      pen.fillStyle = grey(shade, (random() - 0.5) * 0.1)
      pen.beginPath()
      pen.ellipse(0, 0, long, wide, 0, 0, 7)
      pen.fill()
      pen.fillStyle = grey(shade * 1.28) // where the sky lies on it
      pen.beginPath()
      pen.ellipse(long * 0.1, -wide * 0.36, long * 0.62, wide * 0.3, 0.08, 0, 7)
      pen.fill()
      pen.restore()
    }
  })
}
