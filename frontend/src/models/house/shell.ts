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
}

const ROOMS: Room[] = [
  { x: [-2.6, 2.3], floor: 0.34, height: 1.04, back: BACK, front: -2.35, bays: 6 },
  { x: [3.0, 5.7], floor: 0.34, height: 1.04, back: BACK, front: -2.1, bays: 3 },
  { x: [-5.3, 1.9], floor: 1.62, height: 0.92, back: -4.4, front: -1.55, bays: 9 },
]

function room(solid: Sculptor, glass: Sculptor, { x, floor, height, back, front, bays }: Room): void {
  const top = floor + height
  const [x0, x1] = x
  box(solid, x, [floor, top], [back, back + 0.06], P.warmWall, { glow: P.WALL_WASH })
  box(solid, x, [top - 0.03, top], [back, front], P.warmCeiling)
  box(solid, x, [floor, floor + 0.02], [back, front], P.warmFloor)
  box(glass, x, [floor, top], [front - 0.006, front + 0.006], P.plaster)
  for (const side of x) box(glass, [side - 0.006, side + 0.006], [floor, top], [back, front], P.plaster)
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

  for (const each of ROOMS) room(solid, glass, each)

  // first floor slab, main roof, wing roof: thin pale planes over timber soffits
  put([-5.7, 2.35], [1.4, 1.62], [-4.7, -1.15], P.plaster)
  put([-5.64, 2.3], [1.385, 1.402], [-4.66, -1.21], P.timberDeck)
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
  for (const x of [-5, -4.2, -3.4, 0, 1.2]) put([x - 0.03, x + 0.03], [1.38, 1.386], [-1.5, -1.44], P.bulb, { bevel: 0 })
  for (const x of [3.3, 4.3, 5.3]) put([x - 0.03, x + 0.03], [1.38, 1.386], [-1.6, -1.54], P.bulb, { bevel: 0 })
}
