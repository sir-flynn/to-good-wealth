import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { arch, pane, slab } from '../../kit/shapes/slab'
import type { Outline } from '../../kit/shapes/slab'
import { squared, turned } from '../../kit/turned/crisp'
import type { Profile } from '../../kit/turned/crisp'
import { brick, brickDark, brickPale, gilded, shrine } from './finishes'
import { finial } from './stupa'

/** A flame pediment: a pointed gable whose edge breaks into rising tongues. */
function flame(width: number, y: number, height: number): Outline {
  const half = width / 2
  const right = [[half, y], [half * 1.06, y + height * 0.28], [half * 0.76, y + height * 0.24], [half * 0.74, y + height * 0.52], [half * 0.46, y + height * 0.48],
    [half * 0.4, y + height * 0.76], [half * 0.17, y + height * 0.7]] as const
  return [...right, [0, y + height], ...right.map(([x, h]) => [-x, h] as const).reverse()]
}

interface Porch { half: number; from: number; to: number; y: Span; steps: number }

/** A gabled entrance hall reaching out of a wall towards +z, its vault lit from within. */
function porch(s: Sculptor, { half, from, to, y, steps }: Porch): void {
  const [foot, eaves] = y
  const tall = eaves - foot
  box(s, [-half, half], y, [from, to], brick)
  box(s, [-half * 1.07, half * 1.07], [eaves - tall * 0.1, eaves], [from, to + 0.008], brickPale)
  box(s, [-half * 1.07, half * 1.07], [foot, foot + tall * 0.12], [from, to + 0.008], brickPale)
  slab(s, [[-half, eaves], [half, eaves], [half * 0.5, eaves + tall * 0.24], [0, eaves + tall * 0.34], [-half * 0.5, eaves + tall * 0.24]], [from, to - 0.006], brickDark)
  slab(s, flame(half * 2.05, eaves - tall * 0.04, tall * 0.62), [to - 0.006, to + 0.01], brickPale)
  if (steps > 4) {
    slab(s, flame(half * 1.3, foot + tall * 0.62, tall * 0.5), [to, to + 0.016], brick)
    slab(s, arch(0, foot, half * 1.12, tall * 0.8, steps, 1.25), [to, to + 0.012], brickPale)
  }
  pane(s, arch(0, foot, half * 0.78, tall * 0.68, steps, 1.25), to + 0.0135, shrine)
}

interface Storey { half: number; y: Span; terraces: number; shrink: number; rise: number }

/** A square storey with moulded foot and cornice, then low terraces stepping in, a spire on every corner. */
function storey(s: Sculptor, { half, y, terraces, shrink, rise }: Storey, high: boolean): void {
  const [foot, head] = y
  const lip = 0.014
  const tall = head - foot
  const walls: Profile = [
    [half + lip, foot], [half + lip, foot + tall * 0.1], [half + lip * 0.5, foot + tall * 0.14], [half, foot + tall * 0.18], [half, head - tall * 0.2],
    [half + lip * 0.5, head - tall * 0.16], [half + lip * 0.5, head - tall * 0.1], [half + lip, head - tall * 0.08], [half + lip, head],
  ]
  const steps = Array.from({ length: terraces }, (_, i) => {
    const [r, at] = [half - shrink * (i + 0.45), head + rise * i]
    return [[r, at], [r, at + rise * 0.66], [r + lip * 0.7, at + rise * 0.72], [r + lip * 0.7, at + rise]] as const
  }).flat()
  squared(s, [...walls, ...steps, [0, head + rise * terraces]], brick)
  for (let i = 0; i <= terraces; i++) {
    const corner = i === 0 ? half - 0.012 : half - shrink * (i - 0.55) - 0.01
    const size = i === 0 ? rise * 1.9 : rise * 1.5
    if (!high && i % 2) continue
    for (const x of [-corner, corner]) for (const z of [-corner, corner]) finial(s, x, head + rise * i, z, size, high, brickPale)
    if (!high || i === terraces) continue
    // the low battlement along each terrace edge
    const count = Math.round(corner * 26)
    for (let side = 0; side < 4; side++) {
      placed(s, place(0, 0, 0, (side * Math.PI) / 2), (edge) => {
        for (let k = 1; k < count; k++) {
          const x = -corner + (2 * corner * k) / count
          pane(edge, [[x - 0.012, 0], [x + 0.012, 0], [x + 0.012, 0.011], [x, 0.022], [x - 0.012, 0.011]], corner + 0.018, brickPale, place(0, head + rise * i, 0))
        }
      })
    }
  }
}

/** The curved, ribbed tower (sikhara) and round spire that crown a Bagan temple. */
function crown(s: Sculptor, half: number, y: number, height: number, high: boolean, tower: Finish): void {
  const tall = height * 0.5
  const swell: Profile = [[1.12, 0], [1.12, 0.06], [1, 0.08], [1.03, 0.3], [0.98, 0.55], [0.84, 0.8], [0.62, 0.98], [0.66, 1], [0.66, 1.05], [0, 1.05]].map(([r, h]) => [r * half, y + h * tall])
  squared(s, swell, tower)
  if (high) {
    for (let side = 0; side < 4; side++) {
      placed(s, place(0, 0, 0, (side * Math.PI) / 2), (face) => {
        const rib: Outline = [[half * 0.9, y], [half * 1.13, y + tall * 0.08], [half * 1.15, y + tall * 0.32], [half * 1.08, y + tall * 0.58], [half * 0.92, y + tall * 0.83], [half * 0.64, y + tall], [half * 0.3, y + tall]]
        slab(face, rib, [-half * 0.34, half * 0.34], tower, place(0, 0, 0, -Math.PI / 2))
        for (let i = 0; i < 3; i++) pane(face, arch(0, y + tall * (0.16 + i * 0.22), half * 0.22, tall * 0.14, 4, 1.3), half * 1.165 - (i === 2 ? half * 0.05 : 0), shrine)
      })
    }
  }
  const foot = y + tall * 1.05
  const reach = height * 0.475
  const r = half * 0.58
  turned(s, [
    [r, foot], [r * 1.04, foot + reach * 0.05], [r * 0.86, foot + reach * 0.12], [r * 0.9, foot + reach * 0.16], [r * 0.7, foot + reach * 0.24], [r * 0.73, foot + reach * 0.29],
    [r * 0.52, foot + reach * 0.4], [r * 0.54, foot + reach * 0.45], [r * 0.32, foot + reach * 0.62], [r * 0.36, foot + reach * 0.68], [r * 0.16, foot + reach * 0.8],
  ], high ? 14 : 7, brickPale)
  turned(s, [[r * 0.3, foot + reach * 0.79], [r * 0.16, foot + reach * 0.87], [r * 0.08, foot + reach * 0.95], [0, foot + reach * 1.02]], 7, gilded)
}

/** The Sulamani of 1183: two storeys of brick, each with three terraces, the great porch facing +z. About 1.4 wide and 1.35 tall. */
export function sulamani(s: Sculptor, high: boolean): void {
  const steps = high ? 8 : 4
  squared(s, [[0.67, 0], [0.67, 0.03], [0.64, 0.034], [0.64, 0.055], [0, 0.055]], brickDark)
  storey(s, { half: 0.56, y: [0.055, 0.275], terraces: 3, shrink: 0.062, rise: 0.05 }, high)
  storey(s, { half: 0.3, y: [0.425, 0.65], terraces: 3, shrink: 0.045, rise: 0.05 }, high)
  crown(s, 0.125, 0.8, 0.56, high, brick)
  for (let side = 0; side < 4; side++) {
    const main = side === 0
    placed(s, place(0, 0, 0, (side * Math.PI) / 2), (face) => {
      porch(face, { half: 0.15, from: 0.4, to: main ? 0.76 : 0.62, y: [main ? 0.03 : 0.055, 0.27], steps })
      porch(face, { half: 0.085, from: 0.2, to: main ? 0.4 : 0.34, y: [0.425, 0.6], steps })
      for (const x of high ? [-0.46, -0.27, 0.27, 0.46] : [-0.36, 0.36]) {
        if (high) slab(face, flame(0.1, 0.19, 0.06), [0.55, 0.57], brickPale, place(x, 0, 0))
        pane(face, arch(x, 0.1, 0.052, 0.095, steps, 1.2), 0.5615, shrine)
      }
    })
  }
  box(s, [-0.1, 0.1], [0, 0.028], [0.6, 0.86], brickDark)
  box(s, [-0.08, 0.08], [0.027, 0.04], [0.6, 0.81], brickPale)
}

/** One of the thousands of small temples: a single storey, two terraces and a spire, for a half width of about 0.2. */
export function smallTemple(s: Sculptor, high: boolean): void {
  squared(s, [[0.24, 0], [0.24, 0.02], [0, 0.02]], brickDark)
  storey(s, { half: 0.19, y: [0.02, 0.19], terraces: 2, shrink: 0.045, rise: 0.035 }, high)
  crown(s, 0.075, 0.26, 0.32, high, brick)
  porch(s, { half: 0.085, from: 0.1, to: 0.29, y: [0.012, 0.15], steps: high ? 7 : 4 })
}
