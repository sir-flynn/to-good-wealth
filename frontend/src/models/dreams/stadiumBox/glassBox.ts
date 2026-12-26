import { Matrix4 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { glazing } from '../../sculpt/wall'
import { FRONT_ROW } from './bowl'
import { crust, crustLid, seatPlum } from './finishes'
import { OPENING } from './seating'

const FRONT = FRONT_ROW[1]
const HALF = OPENING - 0.03
const ROOM = FRONT - 0.23
const REAR = FRONT - 0.63
const FLOOR = 0.35
const CEILING = 0.635
const SEATS_IN_ROW = 6

/** One of the twelve: a deep upholstered seat with arms, larger than life so the row can be counted. */
function armchair(s: Sculptor, x: number, y: number, z: number, bevel: number): void {
  const put = (dx: Span, dy: Span, dz: Span, finish: Finish) =>
    box(s, [x + dx[0], x + dx[1]], [y + dy[0], y + dy[1]], [z + dz[0], z + dz[1]], finish, { bevel })
  put([-0.044, 0.044], [0, 0.036], [-0.03, 0.03], seatPlum)
  put([-0.044, 0.044], [0.02, 0.092], [-0.044, -0.024], seatPlum)
  for (const side of [-0.055, 0.043]) put([side, side + 0.012], [0, 0.056], [-0.036, 0.026], P.timberDark)
}

function pie(s: Sculptor, x: number, y: number, z: number, high: boolean): void {
  const sides = high ? 14 : 8
  const place = new Matrix4().setPosition(x, y, z)
  revolve(s, [[0.034, 0], [0.036, 0.003], [0.001, 0.0035]], sides, P.linen, place)
  revolve(s, [[0.021, 0.003], [0.028, 0.021], [0.03, 0.025], [0.026, 0.027]], sides, crust, place)
  revolve(s, [[0.026, 0.025], [0.018, 0.033], [0.005, 0.036], [0.001, 0.033]], sides, crustLid, place)
}

/** The glazed box on the halfway line: a warm room behind glass, twelve seats in front of it, and pies on the table. */
export function glassBox(s: Sculptor, glass: Sculptor, high: boolean): void {
  const bevel = high ? 0.006 : 0
  const put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => box(s, x, y, z, finish, { bevel, ...options })

  // plinth and stepped balcony
  put([-HALF, HALF], [0.1, FLOOR], [REAR, ROOM + 0.01], P.plaster)
  put([-HALF, HALF], [0.1, 0.3], [ROOM - 0.02, FRONT - 0.09], P.plaster)
  put([-HALF, HALF], [0.1, 0.25], [FRONT - 0.12, FRONT + 0.03], P.plaster)
  put([-HALF + 0.02, HALF - 0.02], [0.298, 0.305], [ROOM, FRONT - 0.095], P.timberDeck, { bevel: 0 })
  put([-HALF + 0.02, HALF - 0.02], [0.248, 0.255], [FRONT - 0.09, FRONT + 0.01], P.timberDeck, { bevel: 0 })
  put([-HALF, HALF], [0.25, 0.275], [FRONT + 0.012, FRONT + 0.03], P.bronze)
  put([-HALF, HALF], [0.236, 0.243], [FRONT + 0.029, FRONT + 0.034], P.lampStrip, { bevel: 0 })
  box(glass, [-HALF, HALF], [0.275, 0.325], [FRONT + 0.019, FRONT + 0.023], P.plaster)
  for (const [y, z] of [[0.305, FRONT - 0.15], [0.255, FRONT - 0.045]]) {
    for (let i = 0; i < SEATS_IN_ROW; i++) {
      // a stair runs down the middle, six seats either side of it
      const x = (i - 2.5) * 0.122 + (i < 3 ? -0.03 : 0.03)
      armchair(s, x, y, z, high ? 0.005 : 0)
    }
  }
  for (let i = 0; i < 2; i++) put([-0.026, 0.026], [0.255, 0.28 + i * 0.025], [FRONT - 0.1 - i * 0.1, FRONT - 0.06 - i * 0.1], P.paleStone, { bevel: 0 })

  // the room
  put([-HALF, HALF], [FLOOR, CEILING], [REAR, REAR + 0.02], P.warmWall, { bevel: 0, glow: P.WALL_WASH })
  put([-HALF + 0.02, HALF - 0.02], [FLOOR - 0.002, FLOOR + 0.004], [REAR, ROOM], P.warmFloor, { bevel: 0 })
  put([-HALF + 0.02, HALF - 0.02], [CEILING - 0.008, CEILING], [REAR, ROOM], P.warmCeiling, { bevel: 0 })
  for (const x of [-HALF, HALF - 0.022]) put([x, x + 0.022], [0.25, CEILING], [REAR, ROOM + 0.035], P.timberDeck)
  put([-HALF - 0.025, HALF + 0.025], [CEILING, CEILING + 0.024], [REAR, ROOM + 0.075], P.plaster)
  put([-HALF, HALF], [CEILING - 0.005, CEILING + 0.001], [ROOM + 0.05, ROOM + 0.058], P.lampStrip, { bevel: 0 })
  glazing(s, glass, [-HALF + 0.02, ROOM], [HALF - 0.02, ROOM], [FLOOR, CEILING], high ? 6 : 4, 0.009)

  // a table laid by the window, and a sideboard behind it
  const table = ROOM - 0.13
  put([-0.3, 0.3], [FLOOR + 0.088, FLOOR + 0.1], [table - 0.055, table + 0.055], P.timberDark)
  for (const x of [-0.27, 0.25]) put([x, x + 0.02], [FLOOR, FLOOR + 0.09], [table - 0.03, table + 0.03], P.bronze, { bevel: 0 })
  for (let i = 0; i < 6; i++) pie(s, -0.24 + i * 0.096, FLOOR + 0.1, table + (i % 2 ? 0.016 : -0.012), high)
  put([-0.36, 0.1], [FLOOR, FLOOR + 0.085], [REAR + 0.02, REAR + 0.075], P.upholstery)
  put([0.2, 0.36], [FLOOR + 0.1, FLOOR + 0.2], [REAR + 0.02, REAR + 0.026], P.bronze, { bevel: 0 })
  for (const x of [-0.2, 0, 0.2]) {
    put([x - 0.0015, x + 0.0015], [CEILING - 0.065, CEILING], [table - 0.0015, table + 0.0015], P.bronze, { bevel: 0 })
    revolve(s, [[0.022, 0], [0.006, 0.018]], high ? 10 : 6, P.bulb, new Matrix4().setPosition(x, CEILING - 0.08, table))
  }
}
