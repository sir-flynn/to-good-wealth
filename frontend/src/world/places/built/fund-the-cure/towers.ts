import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { rect } from '../curves'
import { COWL, DEEP, floorOf, innerAt, STEEL, STOREYS, TOWER, WHITE } from './measures'
import { rod, solid, under } from './parts'

// The air of the laboratories is handled outside them, in four silver towers against their outer walls.

const [WIDE, LONG, HIGH, CORNER] = [7, 9, 24, 1.5]
/** The slot in the face towards the front, where the landings of the stairs are open to the air. */
const SLOT = { wide: 2.6, deep: 1.9, to: 19.4 }
/** The middle of each along its arm. */
const PLACES = [-17.5, 18]

/** One face of the tower, its round corners lit as round. Its shingles run on round it. */
function skin(k: Kit, line: readonly { at: Spot; facing: Spot }[], y0: number, y1: number) {
  let run = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]]
    const long = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1])
    const n = [[b.facing[0], 0, b.facing[1]], [a.facing[0], 0, a.facing[1]]] as [Point, Point]
    k.quad('shingles', [b.at[0], y0, b.at[1]], [a.at[0], y0, a.at[1]], [a.at[0], y1, a.at[1]], [b.at[0], y1, b.at[1]], TOWER, [[-run - long, y0], [-run, y0], [-run, y1], [-run - long, y1]], [n[0], n[1], n[1], n[0]])
    run += long
  }
}

function tower({ k, detail, lamps }: Work, u: number, v: number, side: number) {
  const steps = detail.mouldings ? 5 : 2
  const [w, l] = [WIDE / 2 - CORNER, LONG / 2 - CORNER]
  const slot = side * 0.9
  // clockwise from the slot in the front face round to it again; 0 is out of the front
  const around: { at: Spot; facing: Spot }[] = []
  for (const [x, z, from] of [[-w, l, 0], [-w, -l, -90], [w, -l, -180], [w, l, -270]]) for (let i = 0; i <= steps; i++) {
    const a = (from - 90 * i / steps) * Math.PI / 180
    around.push({ at: [u + x + Math.sin(a) * CORNER, v + z + Math.cos(a) * CORNER], facing: [Math.sin(a), Math.cos(a)] })
  }
  const front = v + LONG / 2
  const edge = (x: number): { at: Spot; facing: Spot } => ({ at: [u + slot + x, front], facing: [0, 1] })
  const [left, right] = [edge(-SLOT.wide / 2), edge(SLOT.wide / 2)]
  skin(k, [left, ...around, right], -0.3, SLOT.to)
  skin(k, [...around, around[0]], SLOT.to, HIGH)
  // the slot: its three walls and its head, warm from the lamps on the landings
  const [a, b, back] = [left.at[0], right.at[0], front - SLOT.deep]
  k.quad('hall', [a, -0.3, back], [b, -0.3, back], [b, SLOT.to, back], [a, SLOT.to, back], '#5b5852')
  k.quad('hall', [a, -0.3, front], [a, -0.3, back], [a, SLOT.to, back], [a, SLOT.to, front], '#45433f')
  k.quad('hall', [b, -0.3, back], [b, -0.3, front], [b, SLOT.to, front], [b, SLOT.to, back], '#45433f')
  under(k, 'hall', rect(a, back, b, front), SLOT.to, '#c9c2b5')
  for (let floor = 0; floor < STOREYS; floor++) {
    const y = floorOf(floor + 1) - 0.05
    k.box('hall', [a, y - 0.22, back], [b, y, front - 0.05], '#a8a59e', '')
    k.quad('glowing', [a + 0.5, y - 0.24, front - 0.9], [b - 0.5, y - 0.24, front - 0.9], [b - 0.5, y - 0.24, front - 0.7], [a + 0.5, y - 0.24, front - 0.7], '#ffe0b4')
    k.quad('hall', [a + 0.7, y, back + 0.03], [a + 1.6, y, back + 0.03], [a + 1.6, y + 2.1, back + 0.03], [a + 0.7, y + 2.1, back + 0.03], '#2c3033') // a door
    for (const h of detail.mouldings ? [0.35, 0.7, 1.05] : [1.05]) rod(k, 'steel', [a, y + h, front - 0.1], [b, y + h, front - 0.1], 0.03, STEEL, 4)
  }
  // the cowl: dark louvres that lean in under a white lid
  k.cap('painted', around.map(({ at }) => at), HIGH, '#9fa2a3')
  const ring = (inset: number): Spot[] => rect(u - WIDE / 2 + inset, v - LONG / 2 + inset, u + WIDE / 2 - inset, v + LONG / 2 - inset)
  const [low, high, foot, head] = [ring(0.55), ring(1.15), HIGH - 0.1, HIGH + 4]
  low.forEach((p, i) => {
    const j = (i + 1) % 4
    k.quad('louvres', [low[j][0], foot, low[j][1]], [p[0], foot, p[1]], [high[i][0], head, high[i][1]], [high[j][0], head, high[j][1]], COWL)
    for (const [a, b] of [[low[i], high[i]]]) rod(k, 'steel', [a[0], foot, a[1]], [b[0], head, b[1]], 0.09, STEEL, 5)
    if (!detail.mouldings) return
    for (const t of [1 / 3, 2 / 3]) {
      const mix = (c: Spot, d: Spot): Spot => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]
      const [c, d] = [mix(low[i], low[j]), mix(high[i], high[j])]
      rod(k, 'steel', [c[0], foot, c[1]], [d[0], head, d[1]], 0.06, STEEL, 4)
    }
  })
  solid(k, 'painted', ring(0.7), head, head + 0.3, WHITE, 'tb')
  // what joins it to the arm
  const wall = side * (innerAt(v) + DEEP)
  for (const y of [floorOf(1) - 0.9, floorOf(2) - 0.9, floorOf(3) - 0.9]) k.box('band', [Math.min(wall, u), y, v - 2], [Math.max(wall, u), y + 0.8, v + 2], STEEL, '')
  lamps.push({ u: u + slot, v: front + 0.25, y: 2.9, round: false })
}

export function towers(work: Work) {
  work.k.group = 'own towers'
  for (const side of [-1, 1]) for (const v of PLACES) {
    const reach = Math.max(innerAt(v - LONG / 2), innerAt(v), innerAt(v + LONG / 2)) + DEEP
    tower(work, side * (reach + 0.5 + WIDE / 2), v, side)
  }
}
