import { smooth } from '../../kit/noise'

// The lines of Aqualot, for the yacht on the board and for the one at the real place alike, so that they are one and the same ship. In metres: x runs
// from her stern at nought to the tip of her bow at 112, and y up from the water. No drawing was followed: every curve here is worked out.

export const LENGTH = 112
const HALF_BEAM = 7.8

/** Heights of her decks: the platform at the water, the pool deck, the upper deck, and the three above it. */
export const [PLATFORM, MAIN, UPPER, THIRD, FOURTH, TOP] = [1.45, 6.4, 9.85, 13.48, 16.78, 20.08]
/** The underside of the long roof over the upper deck, which ends in the brow over her bow, and its top. */
export const [BROW, COVER] = [12.7, 13.4]

/** Half of her width at the water: full through the middle, and a long, fine, slightly hollow entry. */
export function halfBeam(x: number): number {
  const t = x / LENGTH
  const entry = Math.max(0, 1 - Math.max(0, (t - 0.36) / 0.64) ** 1.75)
  return HALF_BEAM * (0.84 + 0.1 * smooth(0, 0.3, t)) * entry ** 1.08
}
/** Half of her width at the edge of her upper deck, which stays broad much further forward. */
function halfDeck(x: number): number {
  const t = x / LENGTH
  return HALF_BEAM * (0.88 + 0.12 * smooth(0, 0.28, t)) * Math.max(0, 1 - Math.max(0, (t - 0.5) / 0.5) ** 2.7) ** 0.74
}
/** Half of her width at a height: her sides lean out as they rise, most of all at the bow and there mostly near the top, which is her flare. */
export function half(x: number, y: number): number {
  const up = Math.min(1, Math.max(0, y / 10.4))
  const hollow = 0.75 + 0.95 * smooth(0.45, 0.9, x / LENGTH)
  const own = halfBeam(x) + (halfDeck(x) - halfBeam(x)) * up ** hollow
  return own * (y < 0 ? Math.max(0.2, 1 + 0.07 * y) : 1)
}
/** Where a station stands at a height. Her stem leans forward as it rises, in a hollow curve, so that the deck reaches furthest. */
export const raked = (x: number, y: number) => x - 5.2 * (1 - Math.min(1, Math.max(0, (y + 1.2) / 13)) ** 1.5) * smooth(0.6, 1, x / LENGTH) ** 1.6

/** The edge of her side: low at the platform, one long sweep up past the pool, a hardly seen dip amidships, up again, and down under the window of her bow. */
export const sheer = (x: number) => 1.62 + 5.6 * smooth(1, 23.5, x) + 2.1 * smooth(19, 52, x) + 1.15 * smooth(58, 90, x) - 3.35 * smooth(91.5, 104, x)
/** Her side begins here, where the round after end of the platform meets it. */
export const QUARTER = 2.2
/** From here forward the window of the lounge in her bow stands on her side, one pane from the sill to the brow. */
export const WINDOW = 89.5

/** A spot on half an outline: how far forward, and how far from the middle. */
export type Half = readonly [x: number, w: number]

/** Half the outline of a deck from aft forward, by what is at most its half width: round at its after end, and round or fine at the other. */
export function outline(aft: number, fore: number, widest: number, { inset = 0, points = 16, round = 7, nose = 3, y = 12 } = {}): Half[] {
  const end = (away: number, long: number) => (long <= 0 ? 1 : Math.max(0, 1 - Math.max(0, 1 - away / long) ** 2.3) ** (1 / 2.3))
  return Array.from({ length: points + 1 }, (_, i): Half => {
    // closer together towards the ends, where it bends
    const t = i / points
    const x = aft + (fore - aft) * (0.35 * t + 0.65 * (0.5 - 0.5 * Math.cos(Math.PI * t)))
    return [raked(x, y), Math.max(i === 0 || i === points ? 0 : 0.02, Math.min(half(x, y) - inset, widest) * end(x - aft, round) * end(fore - x, nose))]
  })
}

/** How many waves there are from the platform up to the pool, and how high each is. */
export const WAVES = 5
export const RISE = (MAIN - PLATFORM) / WAVES
/**
 * The edge of each wave: how far forward it lies, for a place across her from -1 to 1. In the middle, where the water falls, it swells aft like a
 * tongue; on either side of that it draws back for the stair, and again where it meets her side, which is always the higher of the two.
 */
export function waveEdge(wave: number, across: number): number {
  const s = Math.abs(across)
  return 6.2 + wave * 2.7 - 1.75 * Math.exp(-((s / 0.33) ** 4)) + 1.15 * Math.exp(-(((s - 0.55) / 0.16) ** 2)) + 1.2 * smooth(0.78, 1, s)
}
/** So much of the way across is water, and so much is stair. */
export const FALLS = 0.3
export const STAIR = [0.4, 0.7] as const

/** The pad for a helicopter: its middle and its radius, on the long roof before the bridge. */
export const PAD = { x: 92.2, r: 5.1 }
