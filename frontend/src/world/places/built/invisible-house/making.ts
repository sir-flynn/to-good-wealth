import { flat, rect } from '../curves'
import type { Made } from '../kind'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import { shade } from '../../plain/paint'
import { house } from './house'
import { land, pathAt, STONES } from './land'
import { chance } from '../../kit/random'
import { life } from './life'
import { shaped, TURN } from './measures'

/** The ground under and about the sand that is built: the same colours, for where that thins out and for the smallest screens. */
function paint(pen: Pen) {
  const random = chance(19)
  const spot = (u: number, v: number, r: number, flat: number, colour: string) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, r, r * flat, random() * 3, 0, 7)
    pen.fill()
  }
  // wide patches where the grit is darker or paler, then scrub, each with the shade it throws, and gravel
  for (let i = 0; i < 260; i++) spot((random() - 0.5) * 270, (random() - 0.5) * 270, 3 + random() * 9, 0.4 + random() * 0.5, random() < 0.5 ? 'rgba(112,88,66,.09)' : 'rgba(222,200,170,.1)')
  for (let i = 0; i < 1500; i++) {
    const [u, v, r] = [(random() - 0.5) * 270, (random() - 0.5) * 270, 0.16 + random() ** 2 * 0.55]
    spot(u - r * 0.3, v - r * 0.9, r, 0.8, 'rgba(58,44,38,.2)')
    spot(u, v, r, 0.85, ['rgba(88,98,54,.6)', 'rgba(118,92,62,.5)', 'rgba(160,136,96,.5)', 'rgba(140,120,100,.45)'][i % 4])
  }
  // the shade of the ranges, which the sun has not yet left, on all that lies beyond the sand that is built: see `dawn` in finishes.ts
  const fade = pen.createLinearGradient(0, -130, 0, -34)
  for (const [stop, alpha] of [[0, 0.1], [0.3, 0.44], [0.8, 0.48], [1, 0]] as const) fade.addColorStop(stop, `rgba(92,92,108,${alpha})`)
  pen.fillStyle = fade
  for (let u = -130; u < 130; u += 2) { // and it runs out to either side
    pen.globalAlpha = smooth(130, 84, Math.abs(u + 1))
    pen.fillRect(u, -130, 2, 96)
  }
  pen.globalAlpha = 1
  pen.strokeStyle = '#cdb697'
  pen.lineWidth = 1.5
  pen.beginPath()
  for (let v = 8; v < 74; v += 1) pen.lineTo(pathAt(v), v)
  pen.stroke()
  for (const { at: [u, v], half, on } of STONES) if (!on) shade(pen, u, v, Math.max(...half) * 1.5, 0.5)
  pen.fillStyle = 'rgba(30,24,20,.5)'
  pen.fillRect(-20.5, -2.6, 41, 5.2)
}

/** A house of mirrors among the boulders of a high desert. */
export const made: Made = {
  turn: TURN,
  clears: [{ ring: flat(rect(-80, -60, 80, 80)) }],
  finer: { step: 3, reach: 27 },
  // as it was shaped about the house, and as it was given from sixty metres off
  ground: (u, v, y) => y + (shaped(u, v) - y) * smooth(62, 26, Math.hypot(u * 0.8, v < 0 ? v * 1.8 : v * 0.85)),
  look: { land: { base: ['#c9ac85', 0.84], tufts: ['98,86,58', '120,92,62', '172,146,108', '84,76,54', '206,182,146'] } },
  near: { x: -130, z: -130, span: 260 },
  build(work) {
    house(work)
    land(work)
    life(work)
  },
  paint,
}
