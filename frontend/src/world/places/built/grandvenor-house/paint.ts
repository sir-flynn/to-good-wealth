import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import { courtLine, driveLine } from './grounds'
import { BACK, CAR, CAR_TURN, COURT, DRIVE_WIDE, FRONT, GATE, GRAVEL, HALF, LANE, LAWN, LAWNS, NEEDLES, TERRACE, WING } from './measures'

const [LOAM, MOSS, FERN, TRACK] = ['#3f4e26', '#485f2a', '#5f6d35', '#a88f6b']

/** The lawns: one before the house on either side of the court, and one behind. Their edges towards the trees are soft. */
function lawnBefore(pen: Pen, more = 0) {
  pen.beginPath()
  pen.moveTo(-23 - more, 3)
  pen.bezierCurveTo(-27 - more, 14, -21 - more, 27, -15 - more, 34)
  pen.bezierCurveTo(-10, 41 + more, 0, 45.5 + more * 0.3, 8, 46)
  pen.bezierCurveTo(18, 46 + more * 0.3, 23 + more, 36, 24 + more, 25)
  pen.bezierCurveTo(25 + more, 16, 24 + more, 10, 23.5 + more, 3)
  pen.closePath()
}

/** Paints the floor of the wood, the lawns in their stripes, gravel, soil and the lane. */
export function paint(pen: Pen, { size }: { size: number }) {
  // without shadows the red sun lies on all of it, and only a greener lawn stays green: so on the small paintings
  const lawn = size < 2048 ? '#52883a' : LAWNS
  const random = chance(23)
  const blot = (colour: string, u: number, v: number, a: number, b: number) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, a, b, random() * 3, 0, 7)
    pen.fill()
  }
  const trace = (line: readonly Spot[]) => {
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
  }
  pen.fillStyle = NEEDLES
  pen.fillRect(-150, -150, 300, 300)
  const SOFT = ['55', '40', '66', '4d']
  for (let i = 0; i < 2600; i++) { // needles, loam, moss and young fern
    const r = 0.5 + random() ** 2 * 4
    blot([LOAM, MOSS, FERN, '#56612f'][i % 4] + SOFT[i % 4], (random() - 0.5) * 220, (random() - 0.5) * 220, r, r * (0.4 + random() * 0.5))
  }
  pen.lineCap = pen.lineJoin = 'round'
  // the lawns
  for (const more of [1.6, 1, 0.5]) {
    lawnBefore(pen, more)
    pen.fillStyle = `${lawn}4d`
    pen.fill()
  }
  pen.save()
  lawnBefore(pen)
  pen.clip()
  pen.fillStyle = lawn
  pen.fillRect(-60, -10, 120, 70)
  for (let u = -36, i = 0; u < 36; u += 1.8, i++) {
    pen.fillStyle = i % 2 ? 'rgba(178,200,104,.13)' : 'rgba(18,44,10,.13)'
    pen.fillRect(u, -10, 1.8, 70)
  }
  pen.restore()
  pen.fillStyle = lawn
  pen.fillRect(-LAWN.half - 3, LAWN.to - 1, LAWN.half * 2 + 6, LAWN.from - LAWN.to + 4)
  for (let u = -LAWN.half, i = 0; u < LAWN.half; u += 1.8, i++) {
    pen.fillStyle = i % 2 ? 'rgba(178,200,104,.14)' : 'rgba(18,44,10,.14)'
    pen.fillRect(u, LAWN.to - 1, 1.8, LAWN.from - LAWN.to + 4)
  }
  for (let i = 0; i < 1500; i++) {
    const [u, v, r] = [(random() - 0.5) * 50, -58 + random() * 104, 0.3 + random() * 1.6]
    if (Math.abs(u) > LAWN.half && v < 3) continue
    blot(random() < 0.5 ? 'rgba(150,165,84,.09)' : 'rgba(26,48,14,.09)', u, v, r, r * 0.6)
  }
  pen.fillStyle = '#3d2f22' // the long borders
  for (const side of [-1, 1]) pen.fillRect(side > 0 ? LAWN.half : -LAWN.half - 2.7, LAWN.from - 41, 2.7, 43)
  // beside the house
  pen.fillStyle = '#b3a68c'
  pen.fillRect(-WING.out - 2.2, BACK - 4, WING.out * 2 + 4.4, WING.front - BACK + 8)
  // the lane, of worn sand between its verges
  trace([[-120, LANE + 1.2], [-40, LANE], [10, LANE - 0.4], [60, LANE + 0.4], [130, LANE + 3]])
  for (const [wide, colour] of [[9.4, '#5f6f34'], [5, TRACK], [4, '#b39b76']] as const) {
    pen.strokeStyle = colour
    pen.lineWidth = wide
    pen.stroke()
  }
  for (let u = -100; u < 110; u += 0.7) blot(random() < 0.5 ? 'rgba(92,74,50,.16)' : 'rgba(206,186,150,.16)', u, LANE + (random() - 0.5) * 4, 0.5 + random() * 1.6, 0.2 + random() * 0.4)
  // the court and the drive
  const line = driveLine()
  trace([...courtLine(-0.16), [-HALF, FRONT - 0.5], [HALF, FRONT - 0.5]])
  pen.closePath()
  pen.fillStyle = '#4c3d2c'
  pen.fill()
  trace(line.filter(([, v]) => v < GATE.v + 1))
  pen.strokeStyle = '#4c3d2c'
  pen.lineWidth = DRIVE_WIDE + 0.5
  pen.stroke()
  trace([...courtLine(), [-HALF, FRONT - 0.5], [HALF, FRONT - 0.5]])
  pen.closePath()
  pen.fillStyle = pen.strokeStyle = GRAVEL
  pen.fill()
  trace(line)
  pen.lineWidth = DRIVE_WIDE
  pen.stroke()
  const wide = GATE.half - GATE.pier
  trace([[GATE.u - wide, GATE.v - 1], [GATE.u + wide, GATE.v - 1], [GATE.u + 4.4, GATE.v + 5], [GATE.u + 10, LANE - 2], [GATE.u - 11, LANE - 2], [GATE.u - 5, GATE.v + 5]])
  pen.closePath()
  pen.fill()
  // setts across the gate, and the marks that wheels leave in gravel
  for (let i = 0; i < 4; i++) for (let u = GATE.u - wide + 0.02; u < GATE.u + wide - 0.1; u += 0.24) {
    pen.fillStyle = ['#a59c8c', '#b9b09f', '#948b7c'][Math.floor(random() * 3)]
    pen.fillRect(u, GATE.v - 0.5 + i * 0.25, 0.21, 0.22)
  }
  for (const aside of [-0.85, 0.85]) {
    trace(driveLine(aside))
    for (const [wide, colour] of [[0.7, 'rgba(96,76,50,.12)'], [0.35, 'rgba(96,76,50,.16)']] as const) {
      pen.strokeStyle = colour
      pen.lineWidth = wide
      pen.stroke()
    }
  }
  for (let i = 0; i < 900; i++) {
    const [u, v] = i < 500 ? [(random() - 0.5) * 24, FRONT + random() * COURT.deep] : line[Math.floor(random() * line.length)].map((at) => at + (random() - 0.5) * 4) as unknown as Spot
    if ((u / COURT.wide) ** 2 + ((v - COURT.from) / COURT.deep) ** 2 < 0.97 || i >= 500) blot(random() < 0.5 ? 'rgba(120,98,70,.10)' : 'rgba(226,208,176,.12)', u, v, 0.3 + random(), 0.2 + random() * 0.5)
  }
  // where walls meet the ground the sky does not reach
  for (let u = -14; u <= 14; u += 3) shade(pen, u, FRONT + 1.4, 3, 0.26)
  for (let u = -14; u <= 14; u += 3) shade(pen, u, TERRACE.out, 2.4, 0.3)
  for (const side of [-1, 1]) for (let v = WING.back; v <= WING.front; v += 2) shade(pen, side * WING.out, v, 2.6, 0.3)
  for (const t of [-1.4, 0, 1.4]) shade(pen, CAR[0] + Math.sin(CAR_TURN) * t, CAR[1] + Math.cos(CAR_TURN) * t, 1.5, 0.4)
}
