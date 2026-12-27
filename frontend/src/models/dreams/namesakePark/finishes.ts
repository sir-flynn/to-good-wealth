import { finish, PATTERN } from '../../sculpt/finish'

export const lawn = finish('#6f7a62', 0.95, { pattern: PATTERN.grass })
export const gravel = finish('#b79fa6', 0.95, { pattern: PATTERN.stone })
export const brick = finish('#8e6470', 0.9, { pattern: PATTERN.brick })
export const ironwork = finish('#33243f', 0.5, { metalness: 0.35 })
export const copperRoof = finish('#7f9a92', 0.6, { metalness: 0.15 })
export const brass = finish('#c79a63', 0.35, { metalness: 0.5, glow: 0.5 })
export const lime = finish('#7f8a68', 0.85)
export const copperBeech = finish('#75505f', 0.85)
export const blossom = finish('#c7a2b0', 0.85)
