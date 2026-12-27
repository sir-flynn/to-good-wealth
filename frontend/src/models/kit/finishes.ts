import { finish, PATTERN } from '../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const brick = finish('#93605a', 0.88, { pattern: PATTERN.brick })
export const brickPale = finish('#a87a6c', 0.88, { pattern: PATTERN.brick })
export const slate = finish('#5b4d69', 0.7)
export const earth = finish('#a27468', 0.95, stone)
export const soil = finish('#4d3944', 0.98)
export const grass = finish('#6f7a62', 0.95, { pattern: PATTERN.grass })
export const grassDeep = finish('#66745c', 0.95, { pattern: PATTERN.grass })
export const leafDark = finish('#6a785f', 0.9, { pattern: PATTERN.leaf })
export const leafLight = finish('#8b9776', 0.85, { pattern: PATTERN.leaf })
export const straw = finish('#bd9a66', 0.95)
export const steel = finish('#bdb6c6', 0.55, { metalness: 0.25 })
export const iron = finish('#3b2d49', 0.6)
export const paper = finish('#e8dce3', 0.85)
/** A window lit from the room behind it. */
export const litWindow = finish('#c79d78', 0.4, { glow: 0.95 })
/** The same window with only a corridor lamp on. */
export const dimWindow = finish('#8d7186', 0.3, { glow: 0.3 })

// cloth and paint, all pulled towards the dusk
export const plumCloth = finish('#694a80', 0.85)
export const mauveCloth = finish('#a183a6', 0.85)
export const clayCloth = finish('#a9614f', 0.85)
export const ochreCloth = finish('#bd8f55', 0.85)
export const sageCloth = finish('#7f8f7a', 0.85)
export const slateBlue = finish('#61748c', 0.85)
export const CLOTHS = [plumCloth, clayCloth, slateBlue, ochreCloth, sageCloth, mauveCloth]
