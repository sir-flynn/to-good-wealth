import type { Spot } from '../../kit/building/Faces'
import { LENGTH, outline } from './lines'

// Aqualot in metres. She is our own yacht, built on the same lines as the one on the board, which are in lines.ts: x runs from her stern at nought to her bow at 112, y up from the
// water, z to starboard. Here u is x less 56 and v is z, so the place's middle is amidships. Her bow points to 330 degrees, which `turn` does.

export const TURN = 120
export const MIDSHIPS = LENGTH / 2
/** The floor of the sea is laid level round her, so that heights above it are the same on every land. Cameras and lamps are given from it. */
export const SEABED = -4
export const over = (y: number) => y - SEABED

export const COLOURS = { hull: '#e9e6df', house: '#ebe7dc', shade: '#cfcabf', teak: '#ad9070', boot: '#26303a', rim: '#d9d2c4', linen: '#ded5c3', pool: '#58b7c4', steel: '#c9ccce', strip: '#fff0d8', dark: '#1c2227' }

/** The outline of a deck in u and v, all the way round. */
export function deck(...how: Parameters<typeof outline>): Spot[] {
  const own = outline(...how)
  return [...own.map(([x, w]): Spot => [x - MIDSHIPS, -w]), ...own.toReversed().map(([x, w]): Spot => [x - MIDSHIPS, w])]
}

/** Whether there is room for her rails, her furniture and the finest of her curves: everywhere but at Low. */
export const rich = ({ detail }: { detail: { shadows: false | number; garden: string } }) => detail.garden === 'whole' || detail.shadows !== false

const RAD = Math.PI / 180
/** A spot by its bearing from her and its distance, in u and v. */
export const bearing = (degrees: number, away: number): Spot => [Math.cos((degrees - 330) * RAD) * away, Math.sin((degrees - 330) * RAD) * away]
/** The bearing of a spot in u and v, from 150 to 510, so that it runs on evenly over the whole of the shore. */
export const bearingOf = (u: number, v: number) => {
  const found = Math.atan2(v, u) / RAD + 330
  return found < 150 ? found + 360 : found > 510 ? found - 360 : found
}

/** The Rock of Monaco: its middle, half its length and half its width, the way it lies, and the height of its top. */
export const ROCK = { middle: bearing(253.5, 850), long: 352, wide: 152, way: 71 - 330, top: 58 }
/** Along the Rock towards its tip, and out from its middle towards the open sea, as u and v; and back again. */
const [rc, rs] = [Math.cos(ROCK.way * RAD), Math.sin(ROCK.way * RAD)]
export const onRock = (along: number, out: number): Spot => [ROCK.middle[0] + rc * along - rs * out, ROCK.middle[1] + rs * along + rc * out]
export const fromRock = (u: number, v: number): Spot => {
  const [a, b] = [u - ROCK.middle[0], v - ROCK.middle[1]]
  return [a * rc + b * rs, b * rc - a * rs]
}
/** The half width of the Rock so far along it, where 0 is its middle: blunt at the land, narrower at its tip. */
export const rockHalf = (along: number) => ROCK.wide * Math.max(0, 1 - Math.abs(along / ROCK.long) ** 2.6) ** 0.5 * (along > 0 ? 1 - 0.35 * (along / ROCK.long) ** 2 : 1)

/** Where the museum stands along the Rock, and how far out its front is. */
export const MUSEUM = { along: 118, half: 50, out: rockHalf(118) - 13, foot: 6, floor: ROCK.top + 1 }
/** It looks a little further east than the cliff runs, as whoever lies off the harbour sees its front. Across it, and out from its front. */
const [mc, ms] = [Math.cos(0.58), Math.sin(0.58)]
export const atMuseum = (a: number, o: number): Spot => onRock(MUSEUM.along + a * mc + o * ms, MUSEUM.out + o * mc - a * ms)
