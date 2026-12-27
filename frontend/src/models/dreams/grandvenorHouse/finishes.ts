import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const redBrick = finish('#b56a4f', 0.88, { pattern: PATTERN.brick })
/** The rusticated corners, rubbed bricks and pilasters are a shade brighter than the walls. */
export const rubbedBrick = finish('#c67a5a', 0.86, { pattern: PATTERN.brick })
export const portland = finish('#e4d8d6', 0.72)
export const sash = finish('#efe6ea', 0.7)
export const lead = finish('#5b5068', 0.7)
export const doorBlack = finish('#241a2c', 0.35)
export const gravel = finish('#b8957f', 0.95, stone)
export const setts = finish('#d8c9c4', 0.85)
export const lawn = finish('#6f8355', 0.95, { pattern: PATTERN.grass })
export const lawnStripe = finish('#8a9c6a', 0.95, { pattern: PATTERN.grass })
export const box = finish('#667a58', 0.92, { pattern: PATTERN.leaf })
export const laurel = finish('#607552', 0.88, { pattern: PATTERN.leaf })
/** The two clipped photinias that stand either side of the door. */
export const photinia = finish('#7d3644', 0.8, { pattern: PATTERN.leaf })
export const pineNeedle = finish('#61775a', 0.9, { pattern: PATTERN.leaf })
export const pineBark = finish('#9a6a58', 0.9)
export const oakLeaf = finish('#8b9160', 0.88, { pattern: PATTERN.leaf })
export const gateTimber = finish('#7d5f56', 0.75, { pattern: PATTERN.timber })
/** Dark glass by day, a lamplit room at dusk. */
export { windowPane as pane } from '../../kit/buildings/sashWindow'
