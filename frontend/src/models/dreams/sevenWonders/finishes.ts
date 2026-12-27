import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const roseCliff = finish('#b07e7c', 0.92, stone)
export const roseCarved = finish('#cf9f92', 0.8, { ...stone, glow: 0.09 })
export const roseShade = finish('#7c5160', 0.9)
export const marble = finish('#e6dbe2', 0.45)
export const limestone = finish('#bfb0b4', 0.8, stone)
export const travertine = finish('#c3aca4', 0.8, stone)
export const forest = finish('#5d6a5c', 0.95)
export const meadow = finish('#7a8468', 0.95, { pattern: PATTERN.grass })
/** Dark by day, lit from inside once the lamps are on. */
export const litOpening = finish('#5a3b4c', 0.9, { glow: 1.1 })
