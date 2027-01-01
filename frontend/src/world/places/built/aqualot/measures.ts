import type { Spot } from '../../kit/building/Faces'
import { smooth } from '../../kit/noise'

// Aqualot in metres. She is our own yacht, worked out from the one on the board: x runs from her stern at nought to her bow at 112, y up from the
// water, z to starboard. Here u is x less 56 and v is z, so the place's middle is amidships. Her bow points to 330 degrees, which `turn` does.

export const TURN = 120
export const LENGTH = 112
const HALF_BEAM = 7.8
const RAKE = 9
export const MIDSHIPS = LENGTH / 2
/** The floor of the sea is laid level round her, so that heights above it are the same on every land. Cameras and lamps are given from it. */
export const SEABED = -4
export const over = (y: number) => y - SEABED

/** Heights of her decks: platform, pool deck, upper deck, and the teak on each of the three roofs. */
export const [PLATFORM, MAIN, UPPER, THIRD, FOURTH, TOP] = [1.45, 6.4, 9.85, 13.48, 16.78, 20.08]
export const COLOURS = { hull: '#e9e6df', house: '#ebe7dc', shade: '#cfcabf', teak: '#ad9070', boot: '#26303a', rim: '#d9d2c4', linen: '#ded5c3', pool: '#58b7c4', steel: '#c9ccce', strip: '#fff0d8', dark: '#1c2227' }

/** Half her width at a point along the hull: full through the middle, a long fine entry at the bow. */
export function halfBeam(x: number): number {
  const t = x / LENGTH
  const entry = Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2.1) ** 0.95
  return HALF_BEAM * (0.86 + 0.14 * smooth(0, 0.3, t)) * entry
}
/** The height of her side: low at the bathing platform, one long curve up, then level to the bow. */
export const sheer = (x: number) => 1.6 + 5.2 * smooth(5, 26, x) + 3.4 * smooth(22, 62, x) + smooth(60, LENGTH, x)
/** Her bow leans back as it rises, so that the waterline is her longest line. */
export const raked = (x: number, y: number) => x - RAKE * Math.max(0, y / 10) * smooth(0.55, 1, x / LENGTH) ** 2
/** Her sides lean out as they rise. */
export const flare = (y: number) => 0.86 + 0.14 * smooth(-1.2, 6, y)

/** The outline of a deck in u and v: it follows the hull, with a round stern end and a fine or a round fore end. */
export function deck(aft: number, fore: number, widest: number, inset: number, points: number, round = 7, y = 0): Spot[] {
  const half = Array.from({ length: points + 1 }, (_, i): Spot => {
    const x = aft + (fore - aft) * (0.5 - 0.5 * Math.cos(Math.PI * i / points))
    const stern = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (x - aft) / round) ** 2))
    const nose = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (fore - x) / 3) ** 2))
    return [raked(x, y) - MIDSHIPS, Math.max(0.02, Math.min(halfBeam(x) - inset, widest) * stern * nose)]
  })
  return [...half.map(([u, v]): Spot => [u, -v]), ...half.toReversed()]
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
