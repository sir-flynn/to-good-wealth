import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { CLUMP } from './measures'
import { bend, FROM, gallopAt, TO } from './path'
import { shade } from '../../plain/paint'

/** A field without a hedge: where its middle is, how large, how turned, its colour, and how far apart its drills run. */
interface Field { at: Spot; wide: number; deep: number; turn: number; colour: string; line: string; every: number }
const FIELDS: readonly Field[] = [
  { at: [-250, -330], wide: 300, deep: 150, turn: 0.35, colour: '#a79a62', line: 'rgba(120,104,60,.35)', every: 7 }, { at: [40, -420], wide: 240, deep: 190, turn: -0.12, colour: '#5d7a35', line: 'rgba(50,76,30,.22)', every: 16 },
  { at: [-560, -150], wide: 260, deep: 230, turn: 0.1, colour: '#5f8038', line: 'rgba(50,76,30,.2)', every: 18 }, { at: [470, -210], wide: 280, deep: 170, turn: -0.3, colour: '#a59a66', line: 'rgba(120,104,60,.35)', every: 8 },
  { at: [360, -520], wide: 320, deep: 190, turn: 0.15, colour: '#66823c', line: 'rgba(50,76,30,.2)', every: 18 }, { at: [-470, -640], wide: 380, deep: 210, turn: -0.2, colour: '#b0a677', line: 'rgba(130,114,70,.3)', every: 9 },
  { at: [-330, 340], wide: 300, deep: 210, turn: -0.25, colour: '#62803a', line: 'rgba(50,76,30,.2)', every: 17 }, { at: [90, 420], wide: 340, deep: 230, turn: 0.18, colour: '#ab9f6a', line: 'rgba(120,104,60,.35)', every: 8 },
  { at: [520, 250], wide: 300, deep: 240, turn: 0.4, colour: '#5e7c37', line: 'rgba(50,76,30,.2)', every: 17 }, { at: [-60, -690], wide: 330, deep: 180, turn: 0.1, colour: '#61803a', line: 'rgba(50,76,30,.18)', every: 18 },
]

/** The open down: short grass in greens and straw, great fields with no walls, and white chalk where carts have gone. */
export function paint(pen: Pen) {
  const random = chance(1805)
  const blot = (u: number, v: number, wide: number, deep: number, colour: string) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, wide, deep, random() * 3, 0, 7)
    pen.fill()
  }
  for (let i = 0; i < 900; i++) {
    const [u, v, r] = [(random() - 0.5) * 2300, (random() - 0.5) * 2300, 12 + random() ** 2 * 70]
    blot(u, v, r, r * 0.5, ['rgba(150,146,84,.10)', 'rgba(84,104,50,.10)', 'rgba(128,138,74,.10)', 'rgba(172,160,100,.08)'][i % 4])
  }
  for (const { at, wide, deep, turn, colour, line, every } of FIELDS) {
    pen.save()
    pen.translate(...at)
    pen.rotate(turn)
    pen.beginPath()
    pen.moveTo(-wide / 2, -deep / 2)
    pen.quadraticCurveTo(0, -deep * 0.56, wide / 2, -deep * 0.44)
    pen.quadraticCurveTo(wide * 0.54, 0, wide * 0.47, deep / 2)
    pen.quadraticCurveTo(0, deep * 0.45, -wide * 0.52, deep * 0.46)
    pen.closePath()
    pen.globalAlpha = 0.9
    pen.fillStyle = colour
    pen.fill()
    pen.clip()
    pen.globalAlpha = 1
    pen.strokeStyle = line
    pen.lineWidth = 1.1
    for (let u = -wide * 0.6; u < wide * 0.6; u += every) {
      pen.beginPath()
      pen.moveTo(u, -deep)
      pen.quadraticCurveTo(u + 14, 0, u, deep)
      pen.stroke()
    }
    pen.restore()
  }
  // the chalk track goes on over the hill, and another crosses the far slope
  pen.lineCap = pen.lineJoin = 'round'
  const track = (from: Spot, ...bends: [number, number, number, number, number, number][]) => {
    for (const [colour, wide] of [['rgba(206,196,168,.55)', 4.4], ['rgba(226,218,196,.9)', 2.4], ['rgba(140,142,84,.6)', 0.7]] as const) {
      pen.beginPath()
      pen.moveTo(...from)
      for (const bend of bends) pen.bezierCurveTo(...bend)
      pen.strokeStyle = colour
      pen.lineWidth = wide
      pen.stroke()
    }
  }
  track([4, -126], [-4, -180, -60, -210, -130, -250], [-190, -285, -150, -330, -210, -365], [-280, -410, -330, -560, -500, -900])
  track([-130, -250], [0, -300, 60, -330, 110, -380], [150, -420, 220, -410, 205, -460], [190, -520, 330, -560, 420, -900])
  track([300, -60], [420, -100, 560, -60, 900, -180])
  // the gallop runs on over the brow and into the fold, where it is no more than harrowed turf
  pen.strokeStyle = 'rgba(150,120,82,.75)'
  pen.lineWidth = 4.4
  for (const way of [1, -1]) {
    const ends = way > 0 ? TO : FROM
    pen.beginPath()
    pen.moveTo(ends - way * 2, gallopAt(ends - way * 2))
    pen.bezierCurveTo(ends + way * 50, gallopAt(ends) + way * 50 * bend(ends), ends + way * 110, gallopAt(ends) - 90, ends + way * 120, gallopAt(ends) - 260)
    pen.stroke()
  }
  for (let i = 0; i < 40; i++) blot(-420 + random() * 860, -420 + random() * 190, 1 + random() * 3, 0.7 + random() * 1.4, 'rgba(228,220,200,.5)') // scrapes where the chalk shows
  shade(pen, CLUMP[0], CLUMP[1], 24, 0.5)
}
