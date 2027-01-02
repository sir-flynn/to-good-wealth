import { smooth } from '../../kit/noise'
import { climb, FROM, gallopAt, TO } from './path'

// The lie of the land, all of it made up: level under house and lawn, a bank down to the gallop, a hollow beyond it, and behind the house
// long folds of open down, one ridge over another.

/** One swell of the downs, or a hollow for less than nothing. */
export const swell = (u: number, v: number, [a, b, reach, high]: readonly [number, number, number, number]) => high * Math.exp(-((u - a) ** 2 + (v - b) ** 2) / reach ** 2)

/** A long ridge: its middle, how far it runs either way from there and how broad it is, its height, and the way it runs in radians from u. */
export interface Ridge { at: readonly [u: number, v: number]; long: number; broad: number; high: number; turn: number; /** Beech woods that hang on its steep face: where each begins and ends, as shares of `long` from its middle, and how deep it is. */ woods?: readonly { from: number; to: number; deep: number }[] }
/** Those behind the house, the nearest first, and those at its other sides. Steep where it faces the house, and gentle beyond, as such hills are. */
export const RIDGES: readonly Ridge[] = [
  { at: [-250, -330], long: 250, broad: 92, high: 40, turn: 0.34, woods: [{ from: -0.5, to: 0.42, deep: 34 }] },
  { at: [150, -480], long: 330, broad: 120, high: 60, turn: -0.24, woods: [{ from: -0.15, to: 0.62, deep: 46 }, { from: -0.78, to: -0.5, deep: 30 }] },
  { at: [-620, -700], long: 560, broad: 210, high: 122, turn: 0.2, woods: [{ from: -0.2, to: 0.5, deep: 90 }] },
  { at: [480, -1020], long: 760, broad: 270, high: 168, turn: -0.14, woods: [{ from: -0.62, to: -0.1, deep: 110 }, { from: 0.3, to: 0.6, deep: 90 }] },
  { at: [-500, -1750], long: 1500, broad: 460, high: 270, turn: 0.08 },
  { at: [520, -230], long: 240, broad: 130, high: 40, turn: -0.9, woods: [{ from: -0.5, to: 0.5, deep: 44 }] },
  { at: [-560, 60], long: 330, broad: 130, high: 38, turn: 1.25, woods: [{ from: -0.6, to: 0.3, deep: 46 }] },
  { at: [-120, 480], long: 420, broad: 130, high: 33, turn: 0.12, woods: [{ from: -0.3, to: 0.4, deep: 40 }] },
  { at: [560, 420], long: 420, broad: 170, high: 52, turn: 0.7, woods: [{ from: -0.5, to: 0.1, deep: 50 }] },
  { at: [300, 1250], long: 1100, broad: 340, high: 120, turn: -0.1 },
  { at: [-1250, 420], long: 800, broad: 320, high: 110, turn: 1.3 },
  { at: [1500, 60], long: 900, broad: 360, high: 130, turn: -1.4 },
]
function ridge(u: number, v: number, { at: [a, b], long, broad, high, turn }: Ridge) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const [x, y] = [u - a, v - b]
  const along = (x * c + y * s) / long
  // combes are cut into its face, one beside another
  const across = (y * c - x * s + Math.sin((x * c + y * s) / broad * 1.5 + a) * broad * 0.2) / broad
  const face = across * (b < 0 ? 1 : -1)
  return high * Math.exp(-(along ** 4)) * Math.exp(-((face > 0 ? face * 1.3 : face * 0.8) ** 2))
}

/** Metres outside the level ground of the house and its lawn. */
const beyond = (u: number, v: number) => Math.hypot(Math.max(0, Math.abs(u) - 24), Math.max(0, v - 34, -19 - v))

/** The land near the house, before the gallop is laid in it. */
export function field(u: number, v: number) {
  const before = -2.6 * smooth(34, 66, v) - 5 * smooth(66, 120, v) + 9 * smooth(125, 290, v)
  // higher on the right, where the beeches are, and open on the left to what lies beyond; then a hollow where the mist lies
  const behind = (3.4 + 4.2 * smooth(-70, 90, u)) * smooth(-18, -120, v) - 9 * smooth(-130, -230, v)
  return before + behind + (climb(Math.max(-215, Math.min(280, u))) + 0.75) * smooth(0, 60, beyond(u, v)) + swell(u, v, [72, -92, 62, 5.4]) * smooth(0, 40, beyond(u, v))
    + RIDGES.reduce((sum, each) => sum + ridge(u, v, each), 0) * smooth(60, 230, beyond(u, v))
}

/** Metres from the middle within which the land is ours, and where it has become the given one. */
const [OURS, GIVEN] = [1500, 2700]
/** What the land becomes: ours round the house, the given one far off, and the gallop laid evenly through it. */
export function ground(u: number, v: number, given: number) {
  const near = smooth(GIVEN, OURS, Math.hypot(u, v))
  const land = near ? given + (field(u, v) - given) * near : given
  const aside = v - gallopAt(u)
  // towards the lawn there is a bank, and on every other side a slope that nobody notices
  const wide = aside < 0 ? 9 + 30 * smooth(24, 60, Math.abs(u)) : 34
  const laid = smooth(wide, 3.6, Math.abs(aside)) * smooth(FROM - 50, FROM, u) * smooth(TO + 50, TO, u)
  return land + (climb(u) - 0.1 - land) * laid
}
