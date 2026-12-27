import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const brick = finish('#b07a6b', 0.9, { pattern: PATTERN.brick })
export const brickPale = finish('#cda08d', 0.88, { pattern: PATTERN.brick })
export const brickDark = finish('#7d5257', 0.92, { pattern: PATTERN.brick })
export const whitewash = finish('#d9cbd0', 0.75, stone)
/** Matt paint, because a glossy wing lying flat would mirror the moon. */
export const aeroplane = finish('#e9dfe6', 0.6)
export const gilded = finish('#c99a63', 0.4, { metalness: 0.45, glow: 0.25 })
export const dryGrass = finish('#a3957a', 0.95, { pattern: PATTERN.grass })
export const scrub = finish('#7f8468', 0.95)
export const earth = finish('#b08d82', 0.95, stone)
/** A vaulted doorway: shadow by day, oil lamps after dark. */
export const shrine = finish('#4c3040', 0.9, { glow: 1.5 })
