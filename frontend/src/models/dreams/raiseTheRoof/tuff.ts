import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

/** The red volcanic rock of Lalibela, weathered outside and smoother where it has been dressed. */
export const rawTuff = finish('#74505c', 0.95, stone)
/** The sun-bleached skin of the hill. */
export const hillTop = finish('#a47f80', 0.95, stone)
export const dressedTuff = finish('#b87a68', 0.85, stone)
export const moulding = finish('#cc9883', 0.85, stone)
export const lichen = finish('#c4a75c', 0.95, stone)
export const trodden = finish('#a98279', 0.95, stone)
export const shade = finish('#3a2838', 0.95)
export const newTimber = finish('#c09a7c', 0.6)
