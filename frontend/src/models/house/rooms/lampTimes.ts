import { smoothstep } from '../../../environment/math'
import { ROOMS, type RoomName } from './names'

interface Hours {
  /** How far the evening has come, 0 to 1, when somebody puts these on. */
  on: number
  /** The hour of the day, 0 to 1, at which they go out or are turned down, and how much of them is left. */
  out?: number
  left?: number
}

/** The kitchen is lit first and the younger one last, who also sleeps first. */
const HOURS: Record<RoomName, Hours> = {
  kitchen: { on: 0.08, out: 0.835 }, dining: { on: 0.2, out: 0.855, left: 0.12 }, living: { on: 0.3, out: 0.9, left: 0.45 }, terrace: { on: 0.38 },
  hall: { on: 0.46 }, landing: { on: 0.54, left: 0.6, out: 0.87 }, bedroom: { on: 0.62, out: 0.92, left: 0.5 }, study: { on: 0.7, out: 0.885 },
  bath: { on: 0.76, out: 0.845 }, younger: { on: 0.84, out: 0.8 },
}
/** About a second of a day of a minute and a half. */
const FADES = 0.012

/** How brightly the lamps of a room burn at an hour of the day, for `evening` from 0 to 1. The same for every player, as the sky is. */
export function lampsOf(room: RoomName, t: number, evening: number): number {
  const { on, out, left = 0 } = HOURS[room]
  const lit = smoothstep(on, on + 0.12, evening)
  if (out === undefined) return lit
  // the night runs on past midnight, until the lamps go out for the day
  const late = t < 0.5 ? 1 : smoothstep(out, out + FADES, t)
  return lit * (1 - late * (1 - left))
}

export const allLamps = (t: number, evening: number) => ROOMS.map((room) => lampsOf(room, t, evening))
