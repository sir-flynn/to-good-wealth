import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const fairway = finish('#7c8868', 0.95, { pattern: PATTERN.grass })
export const green = finish('#93a07a', 0.9, { pattern: PATTERN.grass })
export const collar = finish('#707c5c', 0.95, { pattern: PATTERN.grass })
export const rough = finish('#8a8465', 0.95, { pattern: PATTERN.grass })
export const turf = finish('#6a7056', 0.95, { pattern: PATTERN.grass })
export const sand = finish('#d3bba8', 0.95)
export const burnWater = finish('#4f4a7c', 0.07, { glow: 0.12, pattern: PATTERN.water })
export const ashlar = finish('#ab9184', 0.85, stone)
export const dressed = finish('#cdb5a5', 0.75, stone)
export const slate = finish('#5a4d68', 0.7, stone)
export const lead = finish('#83768f', 0.6)
export const bridgeStone = finish('#9c877c', 0.95, stone)
export const flags = finish('#c2ab9f', 0.9, stone)
export const windowGlow = finish('#caa077', 0.35, { glow: 1.5 })
export const flagCloth = finish('#a34f55', 0.8)
export const clockFace = finish('#3a2942', 0.6)
export const gilt = finish('#d0a468', 0.4, { metalness: 0.4, glow: 0.6 })
