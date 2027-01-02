import { BOOM, BRONZE, MAST, RED, SAIL, SPAR, WIRE } from './measures'
import { deckAt } from './hull'
import type { At, Solid } from '../../kit/building/Solid'

// Mast, wires and sails, all set to leeward, which is -z. The seams, the stripes and the class's own 12 are painted by the finish `sail`,
// for which each dot knows where it lies: 0 to 1 from luff to leech, and 2 more on the headsail; and 0 to 1 from foot to head.

const { sin, cos, PI } = Math
type Sheet = (u: number, v: number) => At
const TACK: At = [18.7, 1.42, 0]

/** The belly is 11 per cent deep, deepest two fifths back from the luff, and the sail opens towards its head. */
function sail(foot: At, head: At, long: number, board: number, [low, high]: readonly [number, number], roach: number, rise: number): Sheet {
  return (u, v) => {
    const chord = long * (1 - v) + board * v + roach * sin(PI * v ** 0.85)
    const open = low + (high - low) * v
    const belly = chord * 0.115 * sin(PI * u ** 0.75) * (1 - 0.25 * (1 - v) ** 6)
    const [x, y, z] = foot.map((from, i) => from + (head[i] - from) * v)
    return [x - cos(open) * chord * u - sin(open) * belly * 0.3, y + rise * u * (1 - v), z - sin(open) * chord * u - belly]
  }
}
const bend = (y: number) => MAST.x - MAST.bend * (y / MAST.head) ** 2
/** The luff follows the mast where it bends. */
const main: Sheet = (u, v) => {
  const [x, y, z] = sail([0, BOOM + 0.12, 0], [0, MAST.head - 0.25, 0], 7.4, 0.3, [0.08, 0.27], 0.55, 0)(u, v)
  return [bend(y) - 0.16 + x, y, z]
}
const genoa = sail(TACK, [MAST.x + 0.2, MAST.hounds, 0], 10, 0.1, [0.17, 0.31], -0.35, 0.6)

export function sails(s: Solid, fine: boolean) {
  const [across, up] = fine ? [18, 30] : [9, 14]
  s.skin('sail', across, up, main, SAIL, { metres: (u, v) => [u, v] })
  s.skin('sail', across, up, genoa, SAIL, { metres: (u, v) => [u + 2, v] })
}

/** `thin` is for wires and ropes, whose shade would be a row of dots. */
export function spars(s: Solid, thin: Solid, fine: boolean) {
  const mast = (y: number, side = 0, aft = 0): At => [bend(y) - aft, y, side]
  s.pipe('metal', Array.from({ length: 9 }, (_, i) => mast(0.9 + i * (MAST.head - 0.9) / 8)), [0.17, 0.09], SPAR)
  const clew = main(1, 0)
  s.pipe('metal', [[MAST.x - 0.15, BOOM, 0], [clew[0] - 0.25, BOOM, clew[2] - 0.03]], [0.13, 0.11], SPAR)
  s.pipe('metal', [[MAST.x + 0.12, 2.6, 0], [18.3, 1.75, 0.55]], 0.06, SPAR, 5) // the pole, lashed down along the deck
  const line = (from: At, to: At, r = 0.034, colour = WIRE) => thin.pipe('metal', [from, to], r, colour, 3)
  for (const side of [1, -1]) {
    let last: At = [MAST.x - 0.25, deckAt(11, 1.6), side * 1.62]
    for (const [y, reach] of [[7.2, 1.35], [13, 1.15], [18.6, 0.85]] as const) {
      const tip = mast(y + 0.08, side * reach, 0.25)
      s.pipe('metal', [mast(y), tip], [0.065, 0.04], SPAR, fine ? 6 : 4)
      line(last, tip)
      if (fine) line(mast(y), last, 0.024)
      last = tip
    }
    line(last, mast(MAST.head - 0.6))
    if (fine) line([1.4, deckAt(1.4, 0.8), side * 0.9], mast(MAST.hounds), 0.026) // running stays
  }
  line(TACK, mast(MAST.hounds), 0.04)
  line([0.95, deckAt(1, 0), 0], mast(MAST.head - 0.1))
  // sheets: the mainsail's to its track, the headsail's to the winch on the lee side
  line([4.45, deckAt(4.4, 0.4), -0.35], [clew[0] + 0.5, BOOM - 0.1, clew[2]], 0.03, '#d8d2c2')
  line([4.45, deckAt(4.4, 0.1), -0.1], [clew[0] + 0.8, BOOM - 0.1, clew[2]], 0.03, '#d8d2c2')
  const corner = genoa(1, 0)
  line([6.9, deckAt(6.9, 1.4), -1.42], corner, 0.03, '#d8d2c2')
  line([5, deckAt(5, 1.4) + 0.2, -1.35], [6.9, deckAt(6.9, 1.4), -1.42], 0.022, '#d8d2c2')
  s.ball('metal', corner, [0.07, 0.07, 0.05], BRONZE, 6)
  // a pennant at the masthead tells where the wind blows, and the lamp is under it
  const top = mast(MAST.head)
  line(top, [top[0], top[1] + 0.7, 0], 0.02)
  s.skin('sail', 6, 1, (u, v) => [top[0] - u * 1.05, top[1] + 0.42 + 0.24 * v * (1 - u), -u * 0.75 + 0.1 * sin(u * 7)], RED, { metres: () => [6, 0] })
  s.pipe('glow', [[top[0], top[1] - 0.02, 0], [top[0], top[1] + 0.16, 0]], 0.1, '#fff0d4', 6)
}
