import { finish, PATTERN } from '../../sculpt/finish'

const stone = { pattern: PATTERN.stone }

export const forestFloor = finish('#6a6153', 0.95, stone)
export const moss = finish('#727f53', 0.95, stone)
export const mossDeep = finish('#5a6848', 0.95, stone)
export const mossPale = finish('#8a955f', 0.95)
export const spruceBark = finish('#6d5a5e', 0.95, stone)
export const mapleBark = finish('#675a55', 0.95, stone)
export const needle = finish('#566b5a', 0.9)
export const needlePale = finish('#6b7f67', 0.9)
export const mapleLeaf = finish('#8b9a63', 0.85, { pattern: PATTERN.leaf })
export const fern = finish('#6d8559', 0.85, { pattern: PATTERN.leaf })
export const heartwood = finish('#a5786a', 0.9)
export const elkHide = finish('#a07e6c', 0.9)
export const elkMane = finish('#583f42', 0.95)
export const antler = finish('#d3c1b4', 0.7)
export const creek = finish('#59608a', 0.08, { glow: 0.12, pattern: PATTERN.water })
