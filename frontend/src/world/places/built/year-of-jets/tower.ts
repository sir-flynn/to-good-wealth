import type { Work } from '../kind'
import { mix, standing } from './draw'
import { TOWER } from './measures'

/** The control tower: a slim pale shaft with a waist that opens at its top like a trumpet, and a ring of green glass. */
export function tower({ k, whole }: Work) {
  const pen = standing(k, TOWER)
  const sides = whole ? 40 : 20
  k.group = 'own tower'
  const [GREY, LIGHT] = ['#dcddda', '#e2e2dd']
  const waist = (y: number) => 3.35 + 1.5 * ((15 - y) / 15) ** 2 * (y < 15 ? 1 : 0) + (y > 15 ? 3.2 * ((y - 15) / 11) ** 2.3 : 0)
  const rings = whole ? 18 : 10
  pen.sheet('shingles', sides, rings, (a, b) => {
    const [t, y] = [a * Math.PI * 2, b * 26]
    const r = waist(y)
    return [Math.sin(t) * r, y, Math.cos(t) * r]
  }, GREY, { metres: (a, b) => [a * 28, b * 26] })
  for (const t of [0.1, 2.6, 4.4]) for (let n = 0; n < 5; n++) { // slits that light the stair
    const y = 3 + n * 4
    const at = (a: number, up: number) => [Math.sin(t + a) * (waist(y + up) + 0.03), y + up, Math.cos(t + a) * (waist(y + up) + 0.03)] as const
    pen.quad('slot', at(-0.1, 0), at(0.1, 0), at(0.1, 2), at(-0.1, 2), '#1c2329', [[0.2, 0], [1.2, 0], [1.2, 1.4], [0.2, 1.4]])
  }
  pen.turned('steel', [0, 0, 0], [0, 40, 0], [[waist(23.4), 23.4], [waist(23.4) + 1.1, 23.5], [waist(23.4) + 1.1, 23.7], [waist(23.4), 23.75]], '#c3c7c9', sides)
  for (const up of [0.5, 1]) pen.turned('steel', [0, 23.7 + up, 0], [0, 40, 0], [[waist(23.4) + 1.02, 0], [waist(23.4) + 1.08, 0.03], [waist(23.4) + 1.02, 0.06]], '#c3c7c9', sides)
  for (let i = 0; i < 9; i++) { // one side of it is ribbed from foot to head
    const t = mix(-0.55, 0.55, i / 8) + 1.2
    for (let n = 0; n < rings / 2; n++) {
      const [y0, y1] = [n * 52 / rings, (n + 1) * 52 / rings]
      const at = (y: number, out: number) => [Math.sin(t) * (waist(y) + out), y, Math.cos(t) * (waist(y) + out)] as const
      pen.bar('painted', at(y0, 0.05), at(y1, 0.05), 0.16, LIGHT, 4)
    }
  }
  pen.turned('painted', [0, 0, 0], [0, 40, 0], [[6.6, 26], [6.85, 26.3], [6.85, 27.3], [6.5, 27.4], [5.9, 27.5]], LIGHT, sides)
  pen.turned('slot', [0, 0, 0], [0, 40, 0], [[5.95, 27.5], [6.9, 31.4]], '#4f7a70', whole ? 20 : 12)
  for (let i = 0; i < 20; i++) {
    const t = i / 20 * Math.PI * 2
    pen.bar('steel', [Math.sin(t) * 5.97, 27.5, Math.cos(t) * 5.97], [Math.sin(t) * 6.92, 31.4, Math.cos(t) * 6.92], 0.07, '#d5d8d8', 4)
  }
  pen.turned('iron', [0, 0, 0], [0, 40, 0], [[6.3, 31.35], [7.5, 31.45], [7.5, 32], [6.9, 32.3], [0, 32.6]], '#3f464b', sides)
  pen.turned('painted', [0, 0, 0], [0, 40, 0], [[2.2, 32.4], [2.2, 33.6], [0, 33.7]], LIGHT, 14)
  for (const [x, z, high] of [[0, 0, 41], [2.6, 1, 37.5], [-2.2, 1.6, 38.4], [-0.8, -2.8, 36.6], [3.2, -2.4, 36]]) pen.bar('iron', [x, 32, z], [x, high, z], 0.06, '#33383c', 4)
  pen.soft('glow', [-0.18, 41, -0.18], [0.18, 41.4, 0.18], '#e0483c', 1, 5)
  // at its foot a low silver building that bends round it
  const [n, grow] = [whole ? 36 : 16, (a: number) => mix(6, 13, a ** 1.4)]
  const out = (a: number, r: number, y: number) => {
    const t = mix(-2.3, 1.5, a)
    return [Math.sin(t) * r, y, Math.cos(t) * r] as const
  }
  pen.sheet('shingles', n, 1, (a, b) => out(a, 24, b * grow(a)), '#9fa6ab', { metres: (a, b) => [a * 90, b * 10] })
  pen.sheet('ribbed', n, 1, (a, b) => out(a, 11, b * grow(a)), '#aeb3b7', { flip: true, metres: (a, b) => [a * 42, b * 10] })
  pen.sheet('skin', n, 1, (a, b) => out(a, mix(10.4, 24.8, b), grow(a) + 0.1), '#b7bcc0', { flip: true, metres: (a, b) => [b * 14, a * 60] })
  pen.sheet('steel', n, 1, (a, b) => out(a, 24.8, grow(a) - 0.5 + b * 0.6), '#d4d8da')
  pen.sheet('slot', n, 1, (a, b) => out(mix(0.06, 0.94, a), 24.06, 1.2 + b * 2.4), '#1c2329', { metres: (a, b) => [a * 90, b * 2.4] })
  for (let i = 0; i <= 14; i++) pen.bar('steel', out(mix(0.06, 0.94, i / 14), 24.16, 1.1), out(mix(0.06, 0.94, i / 14), 24.16, 3.7), 0.09, '#d5d8d8', 4)
  pen.sheet('slot', n, 1, (a, b) => out(mix(0.62, 0.94, a), 24.06, 8.3 + b * 1.6), '#1c2329', { metres: (a, b) => [a * 30, b * 1.6] })
  pen.sheet('slot', n, 1, (a, b) => out(mix(0.5, 0.94, a), 24.06, 5 + b * 2), '#1c2329', { metres: (a, b) => [a * 45, b * 2] })
  for (const [a, flip] of [[0, true], [1, false]] as const) pen.sheet('ribbed', 1, 1, (p, b) => out(a, mix(11, 24, p), b * grow(a)), '#aeb3b7', { flip: !flip, metres: (p, b) => [p * 13, b * grow(a)] })
}
