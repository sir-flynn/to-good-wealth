import { finish, PATTERN } from '../../sculpt/finish'

export const render = finish('#e3d8e0', 0.75)
export const soffit = finish('#c0a5a0', 0.85, { glow: 0.35 })
/** Floodlit for the opening night. */
export const carpet = finish('#983a49', 0.95, { glow: 0.17, pattern: PATTERN.floodlit })
export const carpetEdge = finish('#7a2f41', 0.95, { glow: 0.12, pattern: PATTERN.floodlit })
/** Dark joints and machinery that the lamps leave alone. */
export const joint = finish('#8f7a93', 0.85)
export const steel = finish('#b7aabf', 0.25, { metalness: 0.7 })
export const black = finish('#2c2236', 0.7)
export const curtainWall = finish('#5d5c80', 0.12, { metalness: 0.3, glow: 0.14 })
