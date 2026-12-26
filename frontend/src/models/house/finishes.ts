import { finish, PATTERN } from '../sculpt/finish'

const stone = { pattern: PATTERN.stone }

/** Stone along the lake's edge, darkened by the water that laps at it. */
export const wetStone = finish('#3f3150', 0.3, stone)
/** Decomposed granite, the pale gravel of a desert garden. */
export const gravel = finish('#a88b93', 0.95, stone)
/** Rougher than a mirror, so a lamp overhead leaves a soft gleam rather than a second sun. */
export const pool = finish('#5b5583', 0.32, { glow: 0.4, pattern: PATTERN.water })
export const poolEdge = finish('#4c4669', 0.14, { glow: 0.24, pattern: PATTERN.water })
export const rug = finish('#9c8099', 0.95)
export const throwCloth = finish('#6b4570', 0.9)
/** Sheer curtains, lit through from the room behind. */
export const curtain = finish('#dcc6cc', 0.9, { glow: 0.45 })
export const lampShade = finish('#ffe0b8', 0.8, { glow: 1.7 })
/** Light escaping through the narrow windows of the entrance side. */
export const slitWindow = finish('#d9a878', 0.4, { glow: 1.1 })
export const flame = finish('#ffcf95', 0.6, { glow: 3.2 })
export const solarPanel = finish('#2a2036', 0.4)
/** Paving and decking for the lowest quality, where no light is cast from the rooms: they carry their own warmth. */
export const spillStone = finish('#c0aabd', 0.6, { ...stone, glow: 0.42 })
export const spillDeck = finish('#a07a72', 0.6, { pattern: PATTERN.timber, glow: 0.4 })
export const cushion = finish('#cdb9c6', 0.9)
