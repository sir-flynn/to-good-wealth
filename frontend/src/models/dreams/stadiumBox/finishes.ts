import { finish, PATTERN } from '../../sculpt/finish'

/** The pitch, bright under the floodlights once they are on. */
const floodlit = { pattern: PATTERN.floodlit, glow: 0.45 }
export const mownLight = finish('#829a78', 0.95, floodlit)
export const mownDark = finish('#6a8264', 0.95, floodlit)
export const chalk = finish('#efe6e6', 0.8, floodlit)
export const concrete = finish('#a493a5', 0.85, { pattern: PATTERN.stone })
export const terrace = finish('#8b798f', 0.9)
export const aisle = finish('#b9a8b6', 0.85)
export const brickwork = finish('#8a606b', 0.9, { pattern: PATTERN.brick })
export const steel = finish('#3a2b48', 0.5, { metalness: 0.35 })
export const roofSkin = finish('#b4a9bd', 0.45, { metalness: 0.25 })
export const hoarding = finish('#4d3560', 0.6, { glow: 0.12 })
export const netting = finish('#e2d6dd', 0.9)
export const crust = finish('#c98f58', 0.7, { glow: 0.35 })
export const crustLid = finish('#dba868', 0.65, { glow: 0.45 })
export const seatPlum = finish('#6b4582', 0.7)
export const seatMauve = finish('#9c7ea6', 0.7)
export const seatPale = finish('#d2c2cf', 0.75)
export const coatRust = finish('#a0604f', 0.85)
export const coatDark = finish('#40304f', 0.85)
export const windowGlow = finish('#caa077', 0.4, { glow: 1.1 })
