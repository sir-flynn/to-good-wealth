import { finish, PATTERN } from '../../sculpt/finish'
import type { Capping } from '../../kit/buildings/roofs'
import type { Covering } from '../../kit/buildings/slope'

const stone = { pattern: PATTERN.stone }
const snowy = { pattern: PATTERN.snow }

export const snow = finish('#ece6ef', 0.85, snowy)
export const snowShade = finish('#d3c9dd', 0.85, snowy)
export const snowCut = finish('#b3a3c4', 0.9, snowy)
export const trackLine = finish('#a99bbf', 0.95, snowy)
export const rock = finish('#917f95', 0.95)
export const rockDark = finish('#776680', 0.95)
export const castleStone = finish('#a08d8f', 0.9, stone)
export const castleTrim = finish('#b8a5a4', 0.85, stone)
export const slate = finish('#5a4c69', 0.8)
export const spruce = finish('#4a5a50', 0.85, { pattern: PATTERN.leaf })
export const pennant = finish('#a4557f', 0.8)
export const ember = finish('#ffb469', 0.7, { glow: 3.2 })
export const padDeck = finish('#7f7189', 0.8)
export const airframe = finish('#e6dbe4', 0.3)
export const airframeBand = finish('#53336d', 0.3)
export const canopy = finish('#2f2747', 0.1, { metalness: 0.4, glow: 0.3 })

export const snowRoof = (high: boolean): Covering => ({ finish: snow, lay: 'slates', pitch: high ? 0.045 : 0.1, lift: 0.004 })
export const RIDGE: Capping = { finish: snow, radius: 0.012 }
