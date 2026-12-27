import { finish, PATTERN } from './finish'

const stone = { pattern: PATTERN.stone }
const timber = { pattern: PATTERN.timber }

export const terraceStone = finish('#8f7a93', 0.75, { pattern: PATTERN.paving })
export const paleStone = finish('#c0aabd', 0.6, { pattern: PATTERN.paving })
/** Paving that catches the light from the rooms beside it. */
export const litPaving = finish('#c0aabd', 0.6, { pattern: PATTERN.paving, glow: 0.22 })
export const darkStone = finish('#5d4a69', 0.85, stone)
export const bladeStone = finish('#7b6581', 0.8, stone)
export const sandstone = finish('#b08f86', 0.85, stone)
export const plaster = finish('#d6c7d1', 0.7)
export const timberDeck = finish('#a07a72', 0.6, timber)
export const timberDark = finish('#76565a', 0.6, timber)
export const bronze = finish('#2b1c38', 0.45, { metalness: 0.4 })
export const upholstery = finish('#5c4258', 0.9)
export const linen = finish('#e2d4dc', 0.85)
/** Lamplight washing down a wall from the ceiling. */
export const WALL_WASH = [0.5, 1.8] as const
export const warmWall = finish('#c48f62', 0.9, { glow: 0.8 })
export const warmCeiling = finish('#dcb48a', 0.9, { glow: 1.8 })
export const warmFloor = finish('#b58d74', 0.5, { glow: 0.8 })
export const lampStrip = finish('#ffe3c2', 0.6, { glow: 2.4 })
export const bulb = finish('#fff0dc', 0.6, { glow: 4.5 })
export const poolWater = finish('#5d5790', 0.06, { glow: 0.4, pattern: PATTERN.water })
/** Wet stone under a thin sheet of falling water. */
export const poolSpill = finish('#51466f', 0.12)
export const poolLining = finish('#a992b4', 0.6)
export const teak = finish('#b58f82', 0.6)
export const hullWhite = finish('#e9dfe6', 0.24)
export const mirror = finish('#efe9f2', 0.03, { metalness: 1, pattern: PATTERN.mirror })
export const desertSand = finish('#b3949a', 0.95, stone)
export const granite = finish('#a98a8e', 0.92, stone)
export const bark = finish('#6b5566', 0.9)
export const palmLeaf = finish('#647060', 0.65, { pattern: PATTERN.leaf })
export const agaveLeaf = finish('#7f8c84', 0.6, { pattern: PATTERN.leaf })
export const oliveLeaf = finish('#76806c', 0.75, { pattern: PATTERN.leaf })
