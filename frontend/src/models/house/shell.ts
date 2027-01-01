import type { Detail } from '../materials/solid'
import { box } from '../sculpt/box'
import type { Span } from '../sculpt/box'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { boxes } from './kit'

const BACK = -4.6

interface Room {
  x: Span
  floor: number
  height: number
  back: number
  front: number
  bays: number
  /** Which of them, from the left, has its door open. */
  open: number
}

const ROOMS: Room[] = [
  { x: [-2.6, 2.3], floor: 0.34, height: 1.04, back: BACK, front: -2.35, bays: 6, open: 3 },
  { x: [3.0, 5.7], floor: 0.34, height: 1.04, back: BACK, front: -2.1, bays: 3, open: 1 },
  { x: [-5.3, 1.9], floor: 1.62, height: 0.92, back: -4.4, front: -1.55, bays: 9, open: 3 },
]

/** Where the stairs go up through the first floor, and the edges of that floor. */
const WELL = { x: [-0.35, 0.86], z: [-4.36, -3.6] } as const

/** A floor left open over the stairs, as four pieces round them. */
function round([x0, x1]: Span, back: number, front: number): { x: Span; z: Span }[] {
  const [[left, right], [deep, edge]] = [WELL.x, WELL.z]
  const pieces: { x: Span; z: Span }[] = [{ x: [x0, x1], z: [edge, front] }, { x: [x0, left], z: [deep, edge] }, { x: [right, x1], z: [deep, edge] }]
  return back < deep ? [...pieces, { x: [x0, x1], z: [back, deep] }] : pieces
}

function room(solid: Sculptor, glass: Sculptor, { x, floor, height, back, front, bays, open }: Room, framed: boolean): void {
  const top = floor + height
  const [x0, x1] = x
  box(solid, x, [floor, top], [back, back + 0.06], P.warmWall, { glow: P.WALL_WASH })
  // rooms/ lines all of this a moment later
  const whole = [{ x, z: [back, front] as Span }]
  for (const part of floor < 1 && x0 < 0 ? round(x, back, front) : whole) box(solid, part.x, [top - 0.03, top], part.z, P.warmCeiling)
  for (const part of floor > 1 ? round(x, back, front) : whole) box(solid, part.x, [floor, floor + 0.02], part.z, P.warmFloor)
  // the door that stands open leaves half its bay clear
  const wide = (x1 - x0) / bays
  for (const pane of [[x0, x0 + open * wide], [x0 + (open + 0.55) * wide, x1]] as const) box(glass, pane, [floor, top], [front - 0.006, front + 0.006], P.plaster)
  for (const side of x) box(glass, [side - 0.006, side + 0.006], [floor, top], [back, front], P.plaster)
  if (!framed) return
  for (let i = 0; i <= bays; i++) {
    const at = x0 + ((x1 - x0) * i) / bays
    box(solid, [at - 0.014, at + 0.014], [floor, top], [front - 0.02, front + 0.02], P.bronze)
  }
  box(solid, x, [floor, floor + 0.035], [front - 0.02, front + 0.02], P.bronze)
}

/** Walls, floors, roof planes and glazing of the main house. */
export function houseShell(solid: Sculptor, glass: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.012 : 0)

  for (const each of ROOMS) room(solid, glass, each, !high) // where there are finer frames, in rooms/, the edges of these would show in them as threads of light

  // first floor slab, main roof, wing roof: thin pale planes over timber soffits
  for (const part of round([-5.7, 2.35], -4.7, -1.15)) put(part.x, [1.4, 1.62], part.z, P.plaster, { bevel: 0 })
  put([-5.64, 2.3], [1.385, 1.402], [-2.36, -1.21], P.timberDeck)
  put([-5.64, -2.62], [1.385, 1.402], [-4.66, -2.36], P.timberDeck)
  put([-6.15, 2.35], [2.54, 2.68], [-4.9, -0.72], P.plaster)
  put([-6.09, 2.3], [2.525, 2.542], [-4.86, -0.78], P.timberDeck)
  put([2.2, 6.5], [1.4, 1.54], [-4.9, -1.25], P.plaster)
  put([2.25, 6.44], [1.385, 1.402], [-4.86, -1.31], P.timberDeck)

  // blade walls anchor the floating planes
  put([2.35, 2.72], [-0.2, 3.0], [-4.95, -1.35], P.bladeStone)
  put([-3.0, -2.62], [0.3, 1.4], [-4.7, -1.9], P.bladeStone)
  for (const x of [-5.5, 6.2]) put([x, x + 0.06], [0.1, 1.4], [-1.6, -1.54], P.bronze)

  // timber screen shading the bedroom end of the upper floor
  const fins = high ? 11 : 6
  for (let i = 0; i < fins; i++) {
    const x = -5.24 + (i * 1.0) / (fins - 1)
    put([x, x + 0.035], [1.62, 2.53], [-1.47, -1.36], P.timberDeck, { bevel: 0 })
  }

  // balcony rail
  box(glass, [-5.6, 2.25], [1.62, 1.9], [-1.206, -1.194], P.plaster)
  put([-5.6, 2.25], [1.9, 1.915], [-1.21, -1.19], P.bronze, { bevel: 0 })

  if (!high) return
  // lamps let into the soffits
  for (const x of [-5, -4.2, -3.4, 0, 1.2]) put([x - 0.012, x + 0.012], [1.38, 1.3855], [-1.482, -1.458], P.bulb, { bevel: 0 })
  for (const x of [3.3, 4.3, 5.3]) put([x - 0.012, x + 0.012], [1.38, 1.3855], [-1.582, -1.558], P.bulb, { bevel: 0 })
}
