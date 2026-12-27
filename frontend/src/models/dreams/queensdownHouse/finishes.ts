import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const render = finish('#e6d2b8', 0.85)
export const band = finish('#efe2d0', 0.75)
export const softBrick = finish('#ad7660', 0.88, { pattern: PATTERN.brick })
export const paleBrick = finish('#c08c72', 0.86, { pattern: PATTERN.brick })
export const clayTile = finish('#93644f', 0.85)
export const clayTileDark = finish('#875a49', 0.88)
export const pot = finish('#a8745a', 0.8)
/** Steel windows, painted the dark green of the period. */
export const steelWindow = finish('#3c5049', 0.5)
export const lead = finish('#6a6076', 0.6)
export const oakDoor = finish('#7a5140', 0.65, { pattern: PATTERN.timber })
export const flagstone = finish('#cdbba8', 0.85, stone)
export const gravel = finish('#c4a88e', 0.95, stone)

export const chalk = finish('#ece4da', 0.95)
export const chalkTrack = finish('#e2d7c8', 0.95)
export const downland = finish('#7d8a5c', 0.95, { pattern: PATTERN.grass })
export const downlandDry = finish('#a09a68', 0.95, { pattern: PATTERN.grass })
export const downlandDeep = finish('#697a54', 0.95, { pattern: PATTERN.grass })
export const lawn = finish('#6a8052', 0.95, { pattern: PATTERN.grass })
export const lawnStripe = finish('#82976a', 0.95, { pattern: PATTERN.grass })
export const gallopSand = finish('#bf9c7c', 0.95)
export const rail = finish('#f0e8ea', 0.5)

export const yew = finish('#50654c', 0.9, { pattern: PATTERN.leaf })
export const beech = finish('#7f8c55', 0.85, { pattern: PATTERN.leaf })
export const beechGold = finish('#9a9352', 0.85, { pattern: PATTERN.leaf })
export const hawthorn = finish('#66784e', 0.88, { pattern: PATTERN.leaf })
export const copperBeech = finish('#7a4048', 0.82, { pattern: PATTERN.leaf })
export const beechBark = finish('#8c8290', 0.85)
export const lavender = finish('#9a84b0', 0.85)
export const roseLeaf = finish('#62754e', 0.85, { pattern: PATTERN.leaf })
export const rose = finish('#e0a0a4', 0.8)
export { windowPane as pane } from '../../kit/buildings/sashWindow'
