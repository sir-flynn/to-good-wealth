import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { NORTH_HILL, ROW } from './measures'

const RAD = Math.PI / 180

/** The ground under the trees: dry grass and bare earth on the olive terraces, and dark leaves and needles in the woods. */
export function paintLand(pen: Pen) {
  const random = chance(12)
  pen.fillStyle = '#2f3a20'
  pen.fillRect(-200, -190, 300, 300)
  const [u, v] = NORTH_HILL.at
  const turn = (bearing: number) => (bearing - 90) * RAD
  // the terraces, each as wide as its wall is high and a little more, and paler at its edge
  for (let d = 20; d < 100; d += 8.5) {
    for (const [wide, from, colour] of [[8.6, 4.25, '#454a27'], [5, 2.6, '#5d5a32'], [1.2, 0.6, '#7d7049']] as const) {
      pen.strokeStyle = colour
      pen.lineWidth = wide
      pen.beginPath()
      pen.arc(u, v, ROW.radius + 7.4 - d - from, turn(124), turn(193))
      pen.stroke()
    }
  }
  // patches of scrub, earth and shade over all of it
  for (let i = 0; i < 9000; i++) {
    const [x, y, r] = [-200 + random() * 300, -190 + random() * 300, 0.25 + random() ** 2 * 1.1]
    pen.globalAlpha = 0.12 + random() * 0.24
    pen.fillStyle = ['#26301a', '#4c5429', '#6b6340', '#39461f', '#6b6a3b'][Math.floor(random() * 5)]
    pen.beginPath()
    pen.ellipse(x, y, r * 1.5, r, random() * 3, 0, 6.3)
    pen.fill()
  }
  pen.globalAlpha = 1
  // what is trodden and paved: round the square and the way up to the church
  pen.strokeStyle = '#8b7d67'
  pen.lineCap = 'round'
  pen.lineWidth = 3
  pen.beginPath()
  pen.moveTo(-146, -60)
  pen.bezierCurveTo(-170, -66, -186, -84, -176, -98)
  pen.stroke()
}
