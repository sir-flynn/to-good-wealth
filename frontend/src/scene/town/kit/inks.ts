/** What a surface is made of, as the towns' shader knows it. */
export const K = {
  plain: 0, plaster: 1, brick: 2, stone: 3, slate: 4, tile: 5, boards: 6, window: 7, ground: 8, leaf: 9, bulb: 10, sign: 11, cloth: 12,
  glasshouse: 13, clock: 14, thatch: 15, flowers: 16, rock: 17, paving: 18, water: 19, machines: 20,
} as const

/** The openings the shader can draw in a wall. */
export const OPENING = { sash: 0, casement: 1, shop: 2, door: 3, arched: 4, cafe: 5, laundry: 6, workshop: 7, round: 8, small: 9, plainDoor: 10, shutter: 11, office: 12 } as const

/** A finish: a kind of surface, a colour, and up to four numbers for the shader. What they mean depends on the kind. */
export interface Ink { kind: number; rgb: readonly [number, number, number]; info: readonly [number, number, number, number] }

const known = new Map<string, readonly [number, number, number]>()
/** A colour of six letters as amounts of light, which is what three.js makes of it too. */
export function colour(hex: string) {
  let rgb = known.get(hex)
  if (!rgb) {
    const light = (at: number) => { const v = parseInt(hex.slice(at, at + 2), 16) / 255; return v < 0.04045 ? v * 0.0773993808 : (v * 0.9478672986 + 0.0521327014) ** 2.4 }
    known.set(hex, (rgb = [light(1), light(3), light(5)]))
  }
  return rgb
}
export const ink = (kind: number, hex: string, a = 0, b = 0, c = 0, d = 0): Ink => ({ kind, rgb: colour(hex), info: [a, b, c, d] })
export const tint = (from: Ink, by: number): Ink => ({ ...from, rgb: [from.rgb[0] * by, from.rgb[1] * by, from.rgb[2] * by] })
export const plain = (hex: string) => ink(K.plain, hex)
export const bulb = (power = 3, hex = '#ffe0b4') => ink(K.bulb, hex, power)

export const PALE = plain('#e6dad8')
export const IRON = plain('#2a2033')
export const DARK = plain('#3a2d44')
export const WOOD = ink(K.boards, '#8a6a58', 0.2)
export const TIMBER = plain('#8a6a58')
export const POT = plain('#a85c43')
export const SOIL = plain('#4a3634')
export const STONE = ink(K.stone, '#a08f98')
export const COPPER = plain('#5f8a7c')
export const GILT = plain('#d9a95a')
export const BLOOMS = ['#d3435a', '#e7a04f', '#e9dfe6', '#b86aa8', '#e8c65a', '#d9738a']
export const COATS = ['#7a8fa8', '#b07a94', '#c98a6a', '#efe4e2', '#5d6f5a', '#d9a058', '#46405f', '#a6483e']
