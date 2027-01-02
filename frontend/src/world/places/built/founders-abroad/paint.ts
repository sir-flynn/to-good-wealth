import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import { BAKERY, EARTH, EDGES, GRASS, HALF, HALLS, NORTH, SOUTH, STAIR, STREET, VERANDA } from './measures'

/** Each with its crop. */
const PLOTS = [[38, -14, 50, -3, '#6f8f38'], [38, -1, 50, 8.5, '#87a044'], [43, 11, 56, 21, '#5f8434'], [43, 23.5, 56, 34, '#7d9a3e'], [-46, -15, -33, -5, '#87a044'], [-47, 5, -33, 13, '#5f8434'], [-47, 15.5, -37, 26, '#7d9a3e'], [14, 47, 27, 55, '#6f8f38'], [-26, 47, -13, 56, '#87a044']] as const
const [PAVED, JOINT, TAR, PATH] = ['#a07a66', 'rgba(70,40,30,.28)', '#55535a', '#7f5a4e']

/** The school's ground: red earth swept clean, clipped grass, paths of brick, and the street with its pavement. */
export function paint(pen: Pen) {
  const random = chance(70)
  const box = (u0: number, v0: number, u1: number, v1: number, colour: string) => { pen.fillStyle = colour; pen.fillRect(u0, v0, u1 - u0, v1 - v0) }
  const blots = (many: number, [u0, v0, u1, v1]: readonly [number, number, number, number], colours: readonly string[], size: number) => {
    for (let i = 0; i < many; i++) {
      const r = size * (0.3 + random())
      pen.fillStyle = colours[i % colours.length]
      pen.beginPath()
      pen.ellipse(u0 + random() * (u1 - u0), v0 + random() * (v1 - v0), r, r * (0.4 + random() * 0.5), random() * 3, 0, 7)
      pen.fill()
    }
  }
  // gardens all round, and the slope below
  box(-72, -18, 78, 74, '#6b7f42')
  blots(4200, [-72, -18, 78, 74], ['rgba(120,140,70,.12)', 'rgba(64,92,40,.12)', 'rgba(164,104,70,.16)', 'rgba(146,152,84,.12)'], 1.5)

  // plots beside the school, as every slope here has: rows of beans, maize and sweet potatoes on red soil
  const plot = (u0: number, v0: number, u1: number, v1: number, leaf: string) => {
    box(u0, v0, u1, v1, '#85583f')
    for (let v = v0 + 0.5; v < v1 - 0.2; v += 0.9) for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.42) {
      const r = 0.2 + random() * 0.17
      pen.fillStyle = random() < 0.5 ? leaf : '#4f6e2b'
      pen.beginPath()
      pen.ellipse(u + random() * 0.12, v + random() * 0.1, r, r * 0.85, random() * 3, 0, 7)
      pen.fill()
    }
  }
  for (const [u0, v0, u1, v1, leaf] of PLOTS) plot(u0, v0, u1, v1, leaf)

  // the terraces and the yard
  box(NORTH, EDGES.back, SOUTH, EDGES.yard, EARTH)
  const grass = (u0: number, v0: number, u1: number, v1: number) => {
    box(u0 - 0.22, v0 - 0.22, u1 + 0.22, v1 + 0.22, '#b3a592')
    box(u0, v0, u1, v1, GRASS)
    for (let u = u0, i = 0; u < u1; u += 1.1, i++) box(u, v0, Math.min(u1, u + 1.1), v1, i % 2 ? 'rgba(170,190,100,.08)' : 'rgba(40,64,20,.08)')
    blots(Math.round((u1 - u0) * (v1 - v0) * 0.5), [u0 + 0.4, v0 + 0.4, u1 - 0.4, v1 - 0.4], ['rgba(150,160,80,.12)', 'rgba(50,76,30,.12)'], 0.6)
  }
  grass(NORTH + 1, -17, -3.2, -7.4)
  grass(NORTH + 1, 11.2, -8, 14)
  grass(NORTH + 1, 17.6, -8, 21)
  grass(3.4, -2.2, SOUTH - 1, 3.4)
  grass(NORTH + 1, 27.6, -7.6, 37)
  // earth that has been raked in long soft lines
  for (let v = 25; v < EDGES.yard; v += 0.34) { pen.strokeStyle = random() < 0.5 ? 'rgba(214,142,100,.16)' : 'rgba(96,46,28,.13)'; pen.lineWidth = 0.13; pen.beginPath(); pen.moveTo(-5, v); for (let u = -5; u <= SOUTH; u += 2) pen.lineTo(u, v + Math.sin(u * 0.35 + v * 0.2) * 0.25); pen.stroke() }
  blots(900, [NORTH, EDGES.back, SOUTH, EDGES.yard], ['rgba(200,150,116,.12)', 'rgba(92,44,28,.09)', 'rgba(226,170,126,.07)'], 1)

  // brick underfoot: along every veranda, and up the middle
  const bricks = (u0: number, v0: number, u1: number, v1: number) => {
    box(u0, v0, u1, v1, PAVED)
    pen.strokeStyle = JOINT
    pen.lineWidth = 0.022
    pen.beginPath()
    for (let v = v0; v <= v1; v += 0.12) { pen.moveTo(u0, v); pen.lineTo(u1, v) }
    for (let v = v0, i = 0; v < v1; v += 0.12, i++) for (let u = u0 + (i % 2) * 0.12; u < u1; u += 0.24) { pen.moveTo(u, v); pen.lineTo(u, Math.min(v1, v + 0.12)) }
    pen.stroke()
    blots(Math.round((u1 - u0) * (v1 - v0) * 3), [u0 + 0.3, v0 + 0.1, u1 - 0.3, v1 - 0.1], ['rgba(70,36,26,.11)', 'rgba(222,160,126,.11)', 'rgba(150,84,58,.14)'], 0.24)
  }
  bricks(-STAIR - 0.6, EDGES.back, STAIR + 0.6, EDGES.yard)
  for (const { u, v } of HALLS) bricks(u - HALF - 0.6, v + VERANDA, u + HALF + 0.6, v + VERANDA + 1.7)
  bricks(NORTH + 1, 14.4, -2, 17.2)
  bricks(BAKERY.u0, BAKERY.v1 + 1.2, SOUTH - 0.4, BAKERY.v1 + 4.2)
  bricks(NORTH + 1, EDGES.cd + 2.8, SOUTH - 1, EDGES.cd + 4.4)

  // the street: a pavement of slabs, a red path for bicycles, tar, and the far pavement
  const [a, b] = [-74, 78]
  box(a, STREET.wall - 0.1, b, STREET.wall + 1.5, '#6a5038')
  box(a, STREET.walk, b, STREET.wall - 0.1, '#b9aa98')
  box(a, STREET.cycle, b, STREET.walk, '#9a5a48')
  box(a, STREET.far, b, STREET.near, TAR)
  box(a, STREET.far - 3.4, b, STREET.far, '#b3a594')
  pen.strokeStyle = 'rgba(80,70,62,.4)'
  pen.lineWidth = 0.05
  pen.beginPath()
  for (let u = a; u < b; u += 1.2) for (const [v0, v1] of [[STREET.walk, STREET.wall], [STREET.far - 3.4, STREET.far]]) { pen.moveTo(u, v0); pen.lineTo(u, v1) }
  pen.stroke()
  for (let u = a; u < b; u += 6) box(u, (STREET.near + STREET.far) / 2 - 0.07, u + 3, (STREET.near + STREET.far) / 2 + 0.07, '#d8d2c2')
  for (const v of [STREET.near - 0.5, STREET.far + 0.5]) box(a, v - 0.05, b, v + 0.05, '#cbc4b4')
  blots(900, [a, STREET.far, b, STREET.near], ['rgba(40,38,42,.05)', 'rgba(130,124,120,.05)'], 0.6)
  for (let u = -60; u <= 62; u += 9) { pen.beginPath(); pen.arc(u, STREET.walk + 2.1, 0.75, 0, 7); pen.fillStyle = '#5b4030'; pen.fill() }

  // a lane of red earth below the yard, and a path that climbs from it
  const line = (points: readonly Spot[], wide: number, colour: string) => { pen.beginPath(); points.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v))); pen.strokeStyle = colour; pen.lineWidth = wide; pen.lineJoin = pen.lineCap = 'round'; pen.stroke() }
  line([[-1.5, EDGES.yard], [-1.8, 46], [-6, 56], [-9, 74]], 2.4, PATH)
  line([[-1.5, EDGES.yard], [-1.8, 46], [-6, 56], [-9, 74]], 1.9, '#a8694a')

  // where walls meet the ground the sky does not reach
  for (const { u, v } of HALLS) for (let x = -HALF; x <= HALF; x += 1) { shade(pen, u + x, v + VERANDA + 0.3, 1.5, 0.1); shade(pen, u + x, v - 3.4, 1.9, 0.11) }
  for (let u = NORTH; u < SOUTH; u += 0.8) if (Math.abs(u) > STAIR + 1) shade(pen, u, EDGES.cd + 2.9, 1.3, 0.08)
  shade(pen, -3.4, 33.6, 3.4, 0.3)
}
