import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const savanna = finish('#b39a7c', 0.95, stone)
export const savannaDry = finish('#c0a78b', 0.95, stone)
export const savannaGreen = finish('#8f8f70', 0.95, { pattern: PATTERN.grass })
export const straw = finish('#c4ab84', 0.9)
export const thornLeaf = finish('#77805f', 0.9, { pattern: PATTERN.leaf })
export const thornShade = finish('#626d56', 0.9)
export const thornBark = finish('#6a5354', 0.92)
export const elephantHide = finish('#85747c', 0.95)
export const ivory = finish('#e4d8d2', 0.5)
export const giraffeHide = finish('#d6bd9f', 0.85)
export const giraffePatch = finish('#855a4a', 0.85)
export const leopardHide = finish('#cfa374', 0.8)
export const leopardPale = finish('#d9bfa2', 0.85)
export const leopardSpot = finish('#3f2b35', 0.85)
export const canvas = finish('#cdbdae', 0.92)
export const canvasShade = finish('#a99589', 0.92)
/** Tent canvas, faintly warm from the lamps behind it. */
export const litCanvas = finish('#cdbdae', 0.92, { glow: 0.13 })
export const khaki = finish('#8d8472', 0.6)
export const embers = finish('#ffb469', 0.6, { glow: 4 })
