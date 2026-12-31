import type { Bag } from './bag'
import type { Dice } from './dice'
import { K, ink, plain, tint } from './inks'

export type Tree = 'round' | 'blossom' | 'poplar' | 'cypress' | 'pine' | 'umbrella' | 'bush' | 'fruit'

/** How wide each kind spreads for its height, from the middle out. */
export const SPREAD: Record<Tree, number> = { round: 0.42, blossom: 0.42, poplar: 0.16, cypress: 0.1, pine: 0.24, umbrella: 0.4, bush: 0.55, fruit: 0.42 }
const LEAVES = ['#8fa556', '#7c9a55', '#a3a558', '#6f8f58']

/** A tree `size` metres tall. From far off it is one lump; close to it is a crown of several. */
export function tree(bag: Bag, x: number, y: number, z: number, kind: Tree, tall: number, luck: Dice) {
  const r = luck.apart()
  const size = kind === 'bush' ? Math.min(tall, 2) : tall
  const bark = plain('#5b4450')
  const spread = size * SPREAD[kind]
  bag.shadeRound(x, z, spread * 0.86, y + size * 0.86)
  if (!bag.shows(Math.max(spread * 1.1, size * 0.2))) return
  const simple = bag.least > 0.35
  const crown = (hex: string, lumps: number, reach: number, high: number, flat: number) => {
    const by = ink(K.leaf, hex)
    if (simple) return bag.blob([x, y + size * high, z], [spread * 0.94, size * (1 - high) * flat, spread * 0.94], tint(by, r.between(0.9, 1.08)), r, 0.2, bag.least > 1 || size < 5 ? 0 : 1)
    for (let i = 0; i < lumps; i++) {
      const a = i * 2.4 + r()
      const out = i ? spread * reach : 0
      const q = spread * (i ? r.between(0.5, 0.64) : 0.7)
      bag.blob([x + Math.sin(a) * out, y + size * (i ? high - 0.06 + r() * 0.16 : high + 0.12), z + Math.cos(a) * out], [q, q * r.between(0.72, 0.9), q], tint(by, r.between(0.86, 1.14)), r, 0.16, 1)
    }
  }
  const trunk = (to: number, thick: number) => bag.rod([x, y - 0.4, z], [x, y + size * to, z], thick, thick * 0.65, bark, 5)
  switch (kind) {
    case 'round': trunk(0.5, 0.034 * size); crown(r.pick(LEAVES), 6, 0.55, 0.62, 0.95); break
    case 'blossom': trunk(0.5, 0.03 * size); crown('#e79aae', 6, 0.55, 0.64, 0.95); break
    case 'fruit':
      trunk(0.45, 0.034 * size)
      crown('#7f9c50', 5, 0.52, 0.62, 0.95)
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4
        bag.blob([x + Math.sin(a) * spread * 0.86, y + size * (0.5 + (i % 3) * 0.12), z + Math.cos(a) * spread * 0.86], [0.13, 0.13, 0.13], plain('#c9483c'), undefined, 0, 0)
      }
      break
    case 'umbrella': trunk(0.82, 0.03 * size); crown('#5a7449', 6, 0.55, 0.86, 0.9); break
    case 'poplar':
      trunk(0.3, 0.022 * size)
      if (simple) { bag.lathe(x, z, [[spread * 0.5, size * 0.12], [spread, size * 0.4], [0, size]], ink(K.leaf, '#66794b', r() * 9), 6, 0, y); break }
      for (let i = 0; i < 4; i++) bag.blob([x + r.between(-0.12, 0.12), y + size * (0.26 + i * 0.2), z + r.between(-0.12, 0.12)], [spread * (1 - i * 0.18), size * 0.17, spread * (1 - i * 0.18)], ink(K.leaf, '#66794b'), r, 0.14, 1)
      break
    case 'cypress': bag.lathe(x, z, [[spread * 0.5, 0.2], [spread, size * 0.22], [spread * 0.9, size * 0.5], [spread * 0.5, size * 0.8], [0, size]], ink(K.leaf, '#4b6246', r() * 9), 9, r(), y); break
    case 'pine':
      trunk(0.4, 0.024 * size)
      for (let i = 0; i < (simple ? 2 : 4); i++) {
        const k = simple ? i * 2 : i
        bag.lathe(x, z, [[spread * (1.05 - k * 0.22), size * (0.17 + k * 0.19)], [spread * 0.12, size * (simple ? 0.6 + i * 0.4 : 0.45 + k * 0.19)]], ink(K.leaf, '#4a6450', r() * 9), 9, r(), y)
      }
      break
    case 'bush': bag.blob([x, y + size * 0.36, z], [spread, size * 0.5, spread], ink(K.leaf, r.pick(LEAVES)), r, 0.16, simple ? 0 : 1); break
  }
}

/** A clipped hedge, or a bed of flowers when it is given a colour. */
export function hedge(bag: Bag, x0: number, x1: number, z0: number, z1: number, high = 0.9, flowers?: string) {
  bag.box([x0, x1], [-0.2, high], [z0, z1], flowers ? ink(K.flowers, flowers, x0 % 9) : ink(K.leaf, '#5c7347', Math.abs(x0 * 3) % 9))
  if (high > 0.6) bag.shade(x0, x1, z0, z1, high)
}
