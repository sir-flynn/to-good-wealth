import type { Spot } from '../kit/building/Faces'
import { arc } from '../kit/building/Kit'
import { PAINTS, type Pen, type Square } from '../kit/land/plan'
import { TURN } from './axes'

/** The gardens, painted finely, and the golf round them. */
export const GARDENS: Square = { x: -110, z: -70, span: 270 }
export const GOLF: Square = { x: -960, z: -920, span: 1960 }

const LAWN = '#576b2b'
const FOUNTAIN: Spot = [41.85, 138.6]
const CIRCLE: Spot = [-15.5, 68]

type Draw = (pen: Pen, line: readonly Spot[], width: number, colour: string) => void

function trace(pen: Pen, outline: readonly Spot[]) {
  pen.beginPath()
  outline.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
}

function shape(pen: Pen, outline: readonly Spot[]) {
  trace(pen, outline)
  pen.closePath()
}

const line: Draw = (pen, points, width, colour) => {
  trace(pen, points)
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.stroke()
}

const curve: Draw = (pen, points, width, colour) => {
  pen.beginPath()
  pen.moveTo(...points[0])
  for (let i = 1; i < points.length - 1; i++) pen.quadraticCurveTo(...points[i], (points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2)
  pen.lineTo(...points[points.length - 1])
  pen.strokeStyle = colour
  pen.lineWidth = width
  pen.stroke()
}

/** A lawn mown both ways. */
function lawn(pen: Pen, outline: readonly Spot[], angle: number) {
  const STRIPE = 1.7
  shape(pen, outline)
  pen.save()
  pen.fillStyle = LAWN
  pen.fill()
  pen.clip()
  const middle = (of: 0 | 1) => {
    const all = outline.map((spot) => spot[of])
    return (Math.min(...all) + Math.max(...all)) / 2
  }
  pen.translate(middle(0), middle(1))
  for (const [turn, colour] of [[angle, 'rgba(140,155,70,.22)'], [angle + Math.PI / 2, 'rgba(25,60,15,.17)']] as const) {
    pen.save()
    pen.rotate(turn)
    pen.fillStyle = colour
    for (let i = -70; i < 70; i += 2) pen.fillRect(-140, i * STRIPE, 280, STRIPE)
    pen.restore()
  }
  pen.restore()
}

function disc(pen: Pen, [u, v]: Spot, radius: number, colour: string) {
  pen.beginPath()
  pen.arc(u, v, radius, 0, 7)
  pen.fillStyle = colour
  pen.fill()
}

/** Lawns, drives and beds next to the hotel. */
export function paintGrounds(pen: Pen) {
  const [c, s] = [Math.cos(TURN), Math.sin(TURN)]
  const kerbed = (draw: Draw, points: readonly Spot[], width: number, colour = PAINTS.drive) => {
    draw(pen, points, width + 0.5, PAINTS.kerb)
    draw(pen, points, width, colour)
  }
  pen.save()
  pen.transform(c, -s, s, c, 0, 0)
  lawn(pen, [[-46, 84], [-17.2, 84], [-17.2, 136.5], [-46, 136.5]], 0.62)
  lawn(pen, [[-13.6, 84], [2, 90.5], [18, 94.5], [28, 104], [34, 121], [30, 136.5], [-13.6, 136.5]], 0.62)
  lawn(pen, [[48, 121], [55, 105], [70, 97], [92, 92], [120, 92], [120, 136.5], [53, 136.5]], 0.62)
  lawn(pen, [[92, 44], [134, 44], [134, 90], [92, 90]], 0.62)
  lawn(pen, [[-52, 26], [-17, 26], [-20, 52], [-29, 62], [-52, 62]], 0.4)
  pen.lineCap = 'butt'
  kerbed(line, [[-15.4, 80], [-15.4, 137.8]], 2.9)
  kerbed(curve, [[-14, 88.5], [2, 90.8], [16, 93], [26, 97], [31, 107], [38, 112], [46, 112], [53, 107], [58, 98], [70, 96], [92, 91], [97, 60], [100, 44.5]], 2.5)
  kerbed(line, [[41.85, 110], [41.85, 136]], 4.8)
  kerbed(line, [[-15.4, 144.6], [-15.4, 172], [-8, 196], [10, 226]], 3.2, PAINTS.path)
  aroundTheFountain(pen)
  drives(pen, () => kerbed(line, [[-15, 56], [-15, 32], [-24, 25.5], [-51, 25.5], [-51, 66]], 5.6))
  beds(pen)
  pen.restore()
}

function aroundTheFountain(pen: Pen) {
  pen.save()
  shape(pen, [[10, 100], [74, 100], [74, 138], ...arc([43.5, 131.2], 15.6, 1.13, -1.13, 16), [10, 138]])
  pen.clip()
  disc(pen, FOUNTAIN, 17, PAINTS.kerb)
  disc(pen, FOUNTAIN, 16.7, PAINTS.drive)
  pen.restore()
}

/** The avenue, the turning circle and the forecourt. */
function drives(pen: Pen, serviceRoad: () => void) {
  pen.fillStyle = PAINTS.kerb
  pen.fillRect(-128, 63.9, 104, 9.6)
  disc(pen, CIRCLE, 14.3, PAINTS.kerb)
  pen.fillStyle = PAINTS.drive
  pen.fillRect(-128, 64.2, 106, 9)
  disc(pen, CIRCLE, 14, PAINTS.drive)
  shape(pen, [[-12, 54.5], [-6, 48], [1, 56], [2, 62], [2, 80], [-9, 82]])
  pen.fill()
  serviceRoad()
  disc(pen, CIRCLE, 6.3, PAINTS.kerb)
  disc(pen, CIRCLE, 6, LAWN)
  pen.fillStyle = 'rgba(56,48,50,.5)'
  pen.beginPath()
  pen.arc(...CIRCLE, 8.6, 0, 7)
  pen.arc(...CIRCLE, 7.1, 0, 7, true)
  pen.fill()
}

/** Earth, where the flowers grow. */
function beds(pen: Pen) {
  pen.fillStyle = '#4d4a2a'
  for (const m of [-1, 1]) {
    const from = -Math.PI / 2 + m * 0.2
    const to = from + m * 0.62
    pen.beginPath()
    pen.arc(...FOUNTAIN, 18.2, from, to, m < 0)
    pen.arc(...FOUNTAIN, 21.6, to, from, m > 0)
    pen.fill()
  }
  for (const [u, v, w, h] of [[9.3, 74.6, 7.2, 1.4], [15, 90.8, 8, 1.6], [62, 90.8, 7, 1.7], [-5.5, 45, 12, 1.4], [-34, 16.8, 26, 1.4], [4.6, 46, 3.6, 14]]) pen.fillRect(u, v, w, h)
}
