import { type Finish, finish } from '../../../models/sculpt/finish'
import { WEAVE } from '../light/solid'
import type { Point } from './skin'

export type Hair = 'short' | 'parted' | 'swept' | 'bald' | 'curls' | 'bob' | 'bun' | 'long'
/** Somebody at the table, who is nobody in particular. Hands and elbows in metres, as they sit: x to their left, y up, z towards the table. */
export interface Guest {
  /** Which chair they have. */
  seat: number
  wears: 'suit' | 'shirt' | 'dress'
  cloth: Finish
  /** The lapels, where they shine. */
  trim?: Finish
  tie?: Finish | 'bow'
  skin: Finish
  hair: Hair
  hairs: Finish
  beard?: boolean
  glasses?: boolean
  /** How broad they are, and how tall they sit, beside the usual. */
  broad?: number
  tall?: number
  /** How far forwards they lean, and to their left, in metres at the shoulders. */
  lean: number
  aside?: number
  /** The turn and nod of the head as they begin, in radians. */
  look: readonly [turn: number, nod: number]
  /** The left and the right hand. */
  hands: readonly [Point, Point]
  /** There is a glass in the right one. */
  toast?: boolean
}

const wool = (hex: string) => finish(hex, 0.86, { pattern: WEAVE.wool })
const silk = (hex: string) => finish(hex, 0.38, { pattern: WEAVE.silk })
const skin = (hex: string) => finish(hex, 0.62, { pattern: WEAVE.skin })
const hairs = (hex: string) => finish(hex, 0.55, { pattern: WEAVE.silk })

const [BLACK, NAVY, CHARCOAL, PLUM, SLATE] = ['#17131c', '#1a1f38', '#2b2730', '#2d1a30', '#3a3a48'].map(wool)
const [FAIR, WARM, OLIVE, BROWN, DEEP, EBONY] = ['#e0ac92', '#cf946f', '#b9805a', '#8c5638', '#64392a', '#40251e'].map(skin)
const [JET, UMBER, CHESTNUT, GREY, SAND, SILVER] = ['#15101a', '#2c1b18', '#57301f', '#6d6769', '#a07a4c', '#b9b2ae'].map(hairs)
const ON_CLOTH = 0.8

export const PEOPLE: readonly Guest[] = [
  { seat: 0, wears: 'suit', cloth: NAVY, tie: silk('#6d3a4b'), skin: WARM, hair: 'short', hairs: UMBER, broad: 1.05, lean: 0.1, aside: -0.05, look: [-0.5, 0.05], hands: [[0.2, ON_CLOTH, 0.47], [-0.16, ON_CLOTH, 0.5]] },
  { seat: 2, wears: 'dress', cloth: silk('#1d5a4c'), skin: FAIR, hair: 'bun', hairs: CHESTNUT, broad: 0.86, tall: 0.96, lean: 0.12, aside: 0.04, look: [0.55, 0.02], hands: [[0.24, ON_CLOTH, 0.45], [-0.08, 0.93, 0.42]] },
  { seat: 3, wears: 'suit', cloth: CHARCOAL, tie: silk('#5a5f86'), skin: OLIVE, hair: 'swept', hairs: GREY, glasses: true, lean: 0.17, aside: 0.05, look: [0.45, 0.1], hands: [[0.14, ON_CLOTH, 0.5], [-0.26, ON_CLOTH, 0.44]] },
  { seat: 4, wears: 'shirt', cloth: finish('#f0e9e6', 0.84, { pattern: WEAVE.linen }), tie: silk('#3e4a6a'), skin: BROWN, hair: 'short', hairs: JET, beard: true, broad: 1.06, lean: 0.14, aside: -0.04, look: [-0.35, 0.02], hands: [[0.27, 0.92, 0.36], [-0.18, ON_CLOTH, 0.49]] },
  { seat: 5, wears: 'suit', cloth: BLACK, trim: silk('#0d0a12'), tie: 'bow', skin: FAIR, hair: 'parted', hairs: SAND, tall: 1.03, lean: 0.06, look: [0.3, -0.04], hands: [[0.22, ON_CLOTH, 0.46], [-0.17, 0.97, 0.4]], toast: true },
  { seat: 6, wears: 'dress', cloth: silk('#7b2140'), skin: EBONY, hair: 'curls', hairs: JET, broad: 0.88, tall: 0.98, lean: 0.13, aside: -0.06, look: [-0.4, 0.05], hands: [[0.12, ON_CLOTH, 0.5], [-0.2, ON_CLOTH, 0.46]] },
  { seat: 7, wears: 'suit', cloth: PLUM, tie: silk('#a98a62'), skin: DEEP, hair: 'bald', hairs: GREY, broad: 1.1, lean: 0.07, aside: 0.05, look: [0.55, 0], hands: [[0.24, ON_CLOTH, 0.43], [-0.2, ON_CLOTH, 0.47]] },
  { seat: 8, wears: 'suit', cloth: SLATE, trim: silk('#2a2a36'), skin: WARM, hair: 'bob', hairs: JET, broad: 0.88, tall: 0.96, lean: 0.16, look: [0.4, 0.08], hands: [[0.1, ON_CLOTH, 0.49], [-0.13, ON_CLOTH, 0.47]] },
  { seat: 9, wears: 'suit', cloth: BLACK, tie: silk('#6a2f3c'), skin: OLIVE, hair: 'swept', hairs: SILVER, lean: 0.11, aside: -0.06, look: [-0.5, 0.04], hands: [[0.2, ON_CLOTH, 0.47], [-0.22, 0.9, 0.38]] },
]
