import { finish, PATTERN } from '../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const step = finish('#8f7a93', 0.75, stone)
export const drum = finish('#c9b6c6', 0.62, stone)
export const cap = finish('#d3c2cf', 0.6, stone)
export const foot = finish('#4d3b5a', 0.7, stone)
export const door = finish('#bda8ba', 0.6, stone)
/** The stone round the slot, which takes some of the light from inside. */
export const surround = finish('#d8c6cf', 0.6, { ...stone, glow: 0.1 })
export const slot = finish('#ffd7a6', 0.6, { glow: 2.2 })
export const joint = finish('#5f4c66', 0.85)
export const sheet = finish('#a37a63', 0.4, { metalness: 0.7 })
/** The same bronze where hands and weather have kept it bright. */
export const sheetEdge = finish('#d0a583', 0.3, { metalness: 0.7 })
export const engraved = finish('#33202f', 0.6)
