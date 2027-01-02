/** Half the side of the table, and the height of its top, in metres. */
export const TABLE = { half: 1.8, top: 0.76 } as const
/** Half the side of the balcony, and how high its walls are. */
export const BALCONY = { half: 4, wall: 1.1 } as const
/** From the edge of the table to the middle of a chair. */
const BACK = 0.36

/** `turn` is how far they face round from +z, in radians. */
export interface Seat { x: number; z: number; turn: number }

const SIDES: readonly [turn: number, along: readonly number[]][] = [
  [Math.PI, [-1.2, 0, 1.2]], // nearest the lens, and so with their backs to it
  [-Math.PI / 2, [0.78, -0.78]],
  [0, [1.2, 0, -1.2]],
  [Math.PI / 2, [-0.78, 0.78]],
]

/** Ten chairs round a square table: three, two, three and two. */
export const SEATS: readonly Seat[] = SIDES.flatMap(([turn, along]) => along.map((side): Seat => {
  const out = -(TABLE.half + BACK)
  return { x: Math.sin(turn) * out + Math.cos(turn) * side, z: Math.cos(turn) * out - Math.sin(turn) * side, turn }
}))

/** The chair in the middle of the near side is free: it is the player's. */
export const FREE = 1

/** A place on the cloth in front of a seat: `ahead` from the edge of the table, and `aside` to the left of whoever sits there. */
export function before({ x, z, turn }: Seat, ahead: number, aside = 0): [x: number, z: number] {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
  return [x + sin * (BACK + ahead) + cos * aside, z + cos * (BACK + ahead) - sin * aside]
}
/** Every place has a small lamp of its own. */
export const LAMPS = SEATS.map(seat => before(seat, 0.5, 0.36))
