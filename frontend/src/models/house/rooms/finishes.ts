import { Color } from 'three'
import { finish, type Finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }
const timber = { pattern: PATTERN.timber }

// what runs through the house
export const smokedOak = finish('#6b4638', 0.55, timber)
export const smokedPlain = finish('#5e3d32', 0.5)
export const honeyOak = finish('#a8754f', 0.6, timber)
export const honeyPlain = finish('#a8754f', 0.6)
export const paleStone = finish('#c9b4aa', 0.38, { pattern: PATTERN.paving })
export const slabStone = finish('#cdb9ae', 0.4, stone)
export const hearthStone = finish('#8d7770', 0.75, stone)
export const bronze = finish('#33242a', 0.42, { metalness: 0.45 })
export const brass = finish('#c4934e', 0.35, { metalness: 0.5 })
export const steel = finish('#a9a0a4', 0.35, { metalness: 0.6 })
export const plaster = finish('#dccbbd', 0.92)
export const plasterDeep = finish('#b69a88', 0.92)
export const bottleWall = finish('#53645a', 0.9)

// cloth
export const ivory = finish('#eadfd6', 0.92)
export const linen = finish('#d8c8bb', 0.95)
export const aubergine = finish('#6a4466', 0.95)
export const auberginePale = finish('#7d5577', 0.95)
export const clay = finish('#a9573f', 0.92)
export const ochre = finish('#c4934e', 0.9)
export const bottle = finish('#5b6f62', 0.9)
export const ink = finish('#3f4a63', 0.9)
export const rugPale = finish('#c5ae9f', 0.98)
export const rugDark = finish('#6d4c5e', 0.98)
export const curtain = finish('#e4d5c8', 0.95)

// small things
export const paper = finish('#efe6dc', 0.9)
export const dark = finish('#2a2024', 0.6)
export const screen = finish('#17141c', 0.15)
export const leather = finish('#8a5438', 0.6)
export const duck = finish('#e8c02e', 0.45)
export const fruit = [finish('#c98a33', 0.5), finish('#a9573f', 0.5), finish('#8f9a4a', 0.5)]
export const spines = [clay, ochre, bottle, ink, ivory, aubergine, leather, linen, plasterDeep, dark].map((cloth) => ({ ...cloth, roughness: 0.8 }))
export const leafDeep = finish('#64805f', 0.7, { pattern: PATTERN.leaf })
export const soil = finish('#3b2c2c', 0.98)
export const petal = finish('#d9a9a0', 0.8)

// what gives light. The colour only tints it: how warm each room is comes from its lamps
export const bulb = finish('#fff0dc', 0.6, { glow: 4.2 })
export const shadeLit = finish('#f6dfc2', 0.9, { glow: 1.25 })
export const drop = finish('#ffeede', 0.2, { glow: 2.2 })
export const strip = finish('#ffe3c2', 0.6, { glow: 2.2 })
export const moon = finish('#fff6ea', 0.9, { glow: 1.6 })
export const embers = finish('#7a4a3c', 0.9, { glow: 0.5 })
export const poolLight = finish('#e6f4ff', 0.4, { glow: 1.6 })
export const clearGlass = finish('#efe6ea', 0.05)

/** The same, a little lighter or darker, so that no two boards or books are quite alike. */
export function shifted(from: Finish, by: number): Finish {
  return { ...from, colour: new Color().copy(from.colour).multiplyScalar(1 + by) }
}
/** The slabs outside, as they are in palette.ts, for light that is worked out rather than cast. */
export const terrace = finish('#c0aabd', 0.6, { pattern: PATTERN.paving })
export const joint = finish('#6d5870', 0.9)
/** What a looking-glass shows of a lit room, as nothing here is really mirrored. */
export const mirror = finish('#cdb8ac', 0.12)
