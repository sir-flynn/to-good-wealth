import { chance } from '../random'
import type { Pen } from '../land/plan'

const CELL = 256
export const COLUMNS = 4
export const ROWS = 2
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

  function leaf(x: number, y: number, turn: number, long: number, wide: number, shade: number, maple = false) {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    pen.fillStyle = grey(shade, (random() - 0.5) * 0.16)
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
    pen.strokeStyle = grey(shade * 1.22)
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

  function flowers() {
    for (let i = 0; i < 17; i++) leaf((random() - 0.5) * 150, (random() - 0.5) * 150, random() * 6.3, 44, 14, 88 + random() * 40)
    for (let i = 0; i < 15; i++) {
      const a = random() * 6.3
      const d = Math.sqrt(random()) * 92
      const [x, y, size] = [Math.cos(a) * d, Math.sin(a) * d, 15 + random() * 9]
      for (let petal = 0; petal < 5; petal++) {
        const t = petal / 5 * FULL + a
        pen.fillStyle = grey(212 + random() * 40, 0.1)
        pen.beginPath()
        pen.arc(x + Math.cos(t) * size * 0.62, y + Math.sin(t) * size * 0.62, size * 0.62, 0, 7)
        pen.fill()
      }
      pen.fillStyle = '#ffe27a'
      pen.beginPath()
      pen.arc(x, y, size * 0.26, 0, 7)
      pen.fill()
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
}
