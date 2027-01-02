import type { Point } from '../../kit/building/Faces'
import type { Fine } from './carving'
import { noise } from '../../kit/noise'
import { type Sheets, type Tone, tone } from './sheets'

// Who comes to see it: dusty travellers, each in a pose of their own. They look along their own u, and stand where the sheets are placed.

export interface Visitor {
  pose: 'stand' | 'hips' | 'photo' | 'phone' | 'point' | 'walk' | 'sit'
  skin: string
  hair: string
  top: string
  legs: string
  /** On the head: a sun hat, a cap, a headcloth of the country, or nothing. */
  hat?: readonly ['brim' | 'cap' | 'cloth', string]
  /** A rucksack, a scarf round the neck, and a skirt to the calves in the colour of the legs. */
  pack?: string
  scarf?: string
  skirt?: boolean
  long?: boolean
}

export function visitor(sheets: Sheets, { pose, skin, hair, top, legs, hat, pack, scarf, skirt, long }: Visitor, fine: Fine) {
  const sides = [5, 6, 9, 10][fine]
  const sits = pose === 'sit' ? -0.44 : 0
  const cloth = (hex: string) => (i: number, j: number, [x, y, z]: Point): Tone => tone(hex, 0.78 + 0.3 * noise(x * 9 + i * 0.4, y * 7, z * 9 + j * 0.7)) // creased, and bleached by the dust
  const limb = (line: Point[], radii: (number | readonly [number, number])[], paint: Parameters<Sheets['limb']>[3], n = sides) => sheets.limb('soft', line, radii, paint, n)
  const up = (x: number, y: number, z: number): Point => [x, y + sits, z]

  for (const side of [-1, 1]) {
    const swing = pose === 'walk' ? side * 0.2 : side * 0.03
    const leg: Point[] = sits ? [[0, 0.47, side * 0.1], [0.42, 0.5, side * 0.13], [0.45, 0.28, side * 0.13], [0.43, 0.07, side * 0.13]] : [[0, 0.93, side * 0.085], [swing * 0.7 + 0.03, 0.5, side * 0.09], [swing * 1.1, 0.28, side * 0.09], [swing * 1.3 - (swing < 0 ? 0.05 : 0), 0.07, side * 0.1]]
    limb(leg, skirt ? [0.06, 0.05, 0.045, 0.036] : [[0.098, 0.1], 0.07, 0.066, 0.056], skirt ? tone(skin, 0.9) : cloth(legs))
    const [x, , z] = leg[3]
    sheets.lump('soft', [x + 0.055, 0.045, z], [0.135, 0.055, 0.05], tone('#4e3a2c'), Math.max(5, sides - 2))
  }
  if (skirt && !sits) limb([[0, 0.34, 0], [0, 0.62, 0], [0, 0.95, 0]], [[0.235, 0.22], [0.195, 0.17], [0.15, 0.12]], cloth(legs), sides + 1)
  limb([up(0, 0.84, 0), up(-0.01, 0.98, 0), up(-0.005, 1.16, 0), up(0.005, 1.32, 0), up(-0.01, 1.43, 0), up(-0.01, 1.49, 0)], [[0.165, 0.122], [0.158, 0.118], [0.155, 0.112], [0.188, 0.125], [0.175, 0.095], [0.065, 0.06]], cloth(top), sides + 1)

  const arm = (side: number, elbow: Point, hand: Point) => {
    limb([up(-0.01, 1.41, side * 0.175), up(...elbow)], [0.066, 0.05], cloth(top))
    limb([up(...elbow), up(...hand)], [0.044, 0.032], tone(skin, 0.95))
    sheets.lump('soft', up(...hand), [0.045, 0.045, 0.032], tone(skin), 5)
  }
  for (const side of [-1, 1]) {
    if (pose === 'photo') arm(side, [0.12, 1.2, side * 0.26], [0.27, 1.53, side * 0.075])
    else if (pose === 'phone' && side > 0) arm(side, [0.2, 1.35, 0.25], [0.36, 1.66, 0.12])
    else if (pose === 'point' && side > 0) arm(side, [0.25, 1.5, 0.24], [0.5, 1.64, 0.25])
    else if (pose === 'hips') arm(side, [-0.08, 1.16, side * 0.37], [0.04, 0.99, side * 0.18])
    else if (pose === 'walk') arm(side, [side * -0.1, 1.14, side * 0.25], [side * -0.1 + 0.14, 0.95, side * 0.24])
    else if (sits) arm(side, [0.12, 1.13, side * 0.24], [0.34, 1.02, side * 0.12])
    else arm(side, [side > 0 ? 0.02 : -0.05, 1.14, side * 0.245], side > 0 ? [0.19, 1.16, 0.06] : [0.03, 0.9, -0.235])
  }
  if (pose === 'photo') {
    sheets.lump('soft', up(0.28, 1.57, 0), [0.04, 0.05, 0.075], tone('#1d1b1a'), 6)
    limb([up(0.3, 1.57, 0), up(0.38, 1.57, 0)], [0.036, 0.04], tone('#2b2827'), 6)
  }
  if (pose === 'phone') sheets.net('soft', 2, 2, (i, j) => up(0.39, 1.64 + i * 0.14, 0.085 + j * 0.07), tone('#1b1c20'))

  limb([up(-0.01, 1.44, 0), up(0.01, 1.57, 0)], [0.052, 0.05], tone(skin, 0.8))
  sheets.lump('soft', up(0.02, 1.64, 0), [0.09, 0.122, 0.077], tone(skin), sides + 1)
  if (fine > 1) sheets.lump('soft', up(0.112, 1.63, 0), [0.02, 0.026, 0.014], tone(skin, 0.95), 5)
  if (hat?.[0] !== 'cloth') {
    sheets.lump('soft', up(-0.012, 1.672, 0), [0.096, 0.105, 0.087], tone(hair), sides + 1)
    if (long) limb([up(-0.06, 1.66, 0), up(-0.1, 1.5, 0), up(-0.12, 1.34, 0)], [[0.08, 0.05], [0.07, 0.04], [0.035, 0.025]], tone(hair, 1.1))
  }
  const [cy, by] = [1.715 + sits, hat?.[1] ?? '#ffffff']
  if (hat?.[0] === 'brim') sheets.turned('soft', 0, 0, [[0.2, cy - 0.02], [0.112, cy + 0.005], [0.103, cy + 0.07], [0.07, cy + 0.1], [0.01, cy + 0.095]], (i) => tone(by, i ? 1 : 0.9), sides + 3)
  if (hat?.[0] === 'cap') {
    sheets.turned('soft', 0, 0, [[0.108, cy - 0.015], [0.1, cy + 0.045], [0.06, cy + 0.09], [0.01, cy + 0.1]], tone(by), sides + 1)
    sheets.net('soft', 2, 4, (i, j) => [i ? 0.2 - Math.abs(j - 1.5) * 0.02 : 0.08, cy - 0.012 - i * 0.012, (j - 1.5) * 0.05], tone(by, 0.85))
  }
  if (hat?.[0] === 'cloth') {
    const wide = [0.2, 0.17, 0.125, 0.12, 0.085, 0.01]
    sheets.net('soft', 6, sides + 3, (i, j) => {
      const t = (j / (sides + 2) - 0.5) * 4.5
      return up(-Math.cos(t) * wide[i] * 1.05, [1.35, 1.46, 1.6, 1.7, 1.78, 1.8][i], Math.sin(t) * wide[i])
    }, (i, j) => tone((i + j) % 2 ? by : '#e9dfcf'))
  }
  if (scarf) {
    limb(Array.from({ length: 8 }, (_, i) => up(Math.cos(i * 0.898) * 0.082, 1.475 + Math.cos(i * 0.898) * -0.02, Math.sin(i * 0.898) * 0.095)), [0.036], cloth(scarf), 5)
    limb([up(0.09, 1.46, 0.03), up(0.14, 1.32, 0.05), up(0.14, 1.17, 0.05)], [0.03, [0.05, 0.016], [0.055, 0.014]], cloth(scarf), 5)
  }
  if (pack) {
    limb([up(-0.19, 0.97, 0), up(-0.215, 1.08, 0), up(-0.21, 1.3, 0), up(-0.17, 1.43, 0)], [[0.125, 0.07], [0.148, 0.1], [0.14, 0.09], [0.09, 0.05]], cloth(pack), sides + 1)
    sheets.lump('soft', up(-0.315, 1.11, 0), [0.04, 0.085, 0.1], tone(pack, 0.72), 6)
    for (const side of [-1, 1]) limb([up(-0.12, 1.42, side * 0.1), up(0.02, 1.47, side * 0.115), up(0.125, 1.32, side * 0.11), up(0, 1.08, side * 0.165)], [0.018], tone(pack, 0.6), 4)
  }
}

/** A dog of no breed, curled up asleep. */
export function dog(sheets: Sheets, fine: Fine) {
  const sides = fine > 1 ? 9 : 6
  const coat = (_: number, __: number, [x, y, z]: Point): Tone => tone(y < 0.06 ? '#8d6a49' : '#b98d60', 0.85 + 0.25 * noise(x * 14, y * 14, z * 14))
  const round = (from: number, to: number, r: number, y: number, count: number) => Array.from({ length: count }, (_, i): Point => {
    const a = from + (to - from) * i / (count - 1)
    return [Math.cos(a) * r, y, Math.sin(a) * r * 0.85]
  })
  sheets.limb('soft', round(-0.5, 3.5, 0.24, 0.13, 8), [0.08, 0.13, 0.15, 0.14, 0.13, 0.15, 0.13, 0.08], coat, sides)
  sheets.limb('soft', [[0.2, 0.17, -0.12], [0.3, 0.13, 0.02], [0.24, 0.1, 0.16], [0.17, 0.08, 0.24]], [0.09, 0.085, 0.06, 0.035], coat, sides)
  sheets.limb('soft', round(3.4, 5.6, 0.33, 0.04, 6), [0.035, 0.04, 0.045, 0.035, 0.02], coat, 5)
  for (const [x, z] of [[0.33, -0.06], [0.25, 0]]) sheets.lump('soft', [x, 0.2, z], [0.03, 0.05, 0.02], tone('#7d5b3e'), 5)
  for (const side of [0, 0.1]) sheets.limb('soft', [[-0.1 + side, 0.05, 0.08], [0.08 + side, 0.04, 0.12], [0.2, 0.035, 0.05 + side]], [0.045, 0.035, 0.03], coat, 5)
}
