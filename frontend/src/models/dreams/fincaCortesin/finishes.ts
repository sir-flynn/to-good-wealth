import { finish, PATTERN } from '../../sculpt/finish'
import type { Capping } from '../../kit/buildings/roofs'
import type { Covering } from '../../kit/buildings/slope'

export const limewash = finish('#ede3e1', 0.75)
export const roofTile = finish('#bd9274', 0.85)
export const roofTileDark = finish('#ad8268', 0.85)
export const ridgeTile = finish('#d8c0b0', 0.8)
export const terracotta = finish('#bd8a76', 0.75, { pattern: PATTERN.stone })
export const cloisterStone = finish('#cdbab6', 0.7, { pattern: PATTERN.stone })
export const lawn = finish('#77835f', 0.95, { pattern: PATTERN.grass })
export const lawnStripe = finish('#808c68', 0.95, { pattern: PATTERN.grass })
export const green = finish('#8c9a70', 0.95, { pattern: PATTERN.grass })
export const bunker = finish('#dccbb8', 0.95)
export const cypressLeaf = finish('#4d5c49', 0.85, { pattern: PATTERN.leaf })
export const orangeLeaf = finish('#5f7052', 0.75, { pattern: PATTERN.leaf })
export const orange = finish('#d08a48', 0.6)
export const blossom = finish('#a4557f', 0.75)
/** The hotel's long pool is lined in dark tile, so the water reads a deep green blue. */
export const darkPool = finish('#3a5a68', 0.06, { glow: 0.35, pattern: PATTERN.water })
export const awning = finish('#3a2a48', 0.9)

export const tiles = (high: boolean): Covering =>
  ({ finish: roofTile, second: roofTileDark, lay: 'tiles', pitch: high ? 0.034 : 0.15, lift: high ? 0.009 : 0.006 })
export const CAPPING: Capping = { finish: ridgeTile, radius: 0.009 }
