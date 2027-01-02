import type { Work } from '../kind'
import type { Spot } from '../../kit/building/Faces'
import { chance, type Random } from '../../kit/random'
import type { PlaceDetail } from '../../detail'
import { floorOf, type Foot, freeOf, off, offPath, outOfHall, byCreek, offWalk } from './ground'
import { ARCH, beyond, ELK, GIANT, inHall, NURSE, OURS, PATH, PLATE, ROW, spot } from './measures'

/** How much there is of everything at a level. */
export interface Share { limbs: number; moss: number; nap: number; layers: number; leaves: number; ferns: number; plants: number; fine: number; grid: number; trunks: number; solid: number; wall: number }
const SHARES = {
  low: { limbs: 0.3, moss: 0.27, nap: 0.02, layers: 1, leaves: 0.4, ferns: 105, plants: 90, fine: 0, grid: 2.4, trunks: 0.28, solid: 0.38, wall: 56 },
  phone: { limbs: 0.52, moss: 0.6, nap: 0.13, layers: 1, leaves: 0.8, ferns: 340, plants: 480, fine: 0, grid: 1.35, trunks: 0.45, solid: 0.6, wall: 90 },
  medium: { limbs: 0.68, moss: 0.95, nap: 0.42, layers: 2, leaves: 1.3, ferns: 740, plants: 1050, fine: 1, grid: 0.95, trunks: 0.64, solid: 1, wall: 124 },
  high: { limbs: 0.95, moss: 1, nap: 0.85, layers: 3, leaves: 1.7, ferns: 1000, plants: 1800, fine: 1, grid: 0.7, trunks: 0.9, solid: 1, wall: 124 },
  ultra: { limbs: 0.95, moss: 1, nap: 0.95, layers: 3, leaves: 1.7, ferns: 1000, plants: 1900, fine: 1, grid: 0.7, trunks: 0.9, solid: 1, wall: 124 },
} satisfies Record<string, Share>
export const shareOf = ({ shadows, mouldings, corners, mirror }: PlaceDetail): Share => SHARES[!shadows ? 'low' : !mouldings ? 'phone' : !corners ? 'medium' : !mirror ? 'high' : 'ultra']

/** A bigleaf maple: which way it leans and how many degrees, how high it is, how thick, and how many stems rise from its foot. */
export interface Maple extends Foot { lean: number; tilt: number; high: number; stems: number; /** One seen only from far off. */ back?: boolean }
const maple = (at: Spot, lean: number, tilt: number, high: number, thick: number, stems: number, back = false): Maple => ({ at, lean, tilt, high, thick, stems, back })
/** The hall itself, two before its entrance, and some that stand further off. The two of the arch are made for themselves. */
export const MAPLES: readonly Maple[] = [
  maple(inHall(-13.5, -8), 185, 14, 17, 0.46, 2), maple(inHall(3.5, -9.4), 210, 12, 18, 0.5, 3), maple(inHall(11, -8.6), 190, 16, 15, 0.4, 2),
  maple(inHall(-9.4, 8.8), 20, 13, 18, 0.52, 3), maple(inHall(-2.6, 9.6), 5, 17, 16, 0.42, 2), maple(inHall(4.6, 9), 350, 11, 19, 0.5, 2), maple(inHall(11, 8), 15, 15, 16, 0.42, 3), maple(inHall(19.5, 5), 300, 12, 17, 0.45, 2),
  maple(inHall(-27, -9), 165, 12, 17, 0.44, 2), maple(inHall(-27.5, 10.5), 35, 12, 16, 0.42, 2),
  maple(spot(38, 74), 240, 12, 17, 0.45, 2, true), maple(spot(41, 112), 300, 12, 17, 0.5, 3, true), maple(spot(30, 332), 150, 12, 17, 0.45, 2, true), maple(spot(37, 262), 80, 12, 18, 0.5, 2, true), maple(spot(33, 215), 30, 14, 16, 0.45, 2, true), maple(spot(44, 46), 200, 12, 16, 0.42, 2, true),
]
export const ARCH_FEET: readonly [Spot, Spot] = [beyond(ARCH.at, ARCH.half, ARCH.way - 90), beyond(ARCH.at, ARCH.half, ARCH.way + 90)]

export type Sort = 'spruce' | 'hemlock' | 'cedar'
export interface Conifer extends Foot { high: number; sort: Sort }

/** The tall ones, as thick on the ground as the survey found them: a few near the grove, and more and more beyond. */
function conifers(random: Random): Conifer[] {
  const door = spot(14, 280)
  const taken: Foot[] = [...MAPLES, ...ARCH_FEET.map((at) => ({ at, thick: 0.45 })), { at: GIANT.at, thick: 3 }]
  const some: Conifer[] = [[spot(25, 42), 1.02, 47], [spot(27, 128), 0.86, 42], [spot(28, 308), 0.95, 45], [spot(31, 82), 0.74, 40]].map(([at, thick, high]) => ({ at: at as Spot, thick: thick as number, high: high as number, sort: 'spruce' }))
  for (let n = 0; n < 4000 && some.length < 122; n++) {
    const [out, bearing] = [29 + (OURS - 34) * Math.sqrt(random()), random() * 360]
    const at = spot(some.length < 34 ? 29 + random() * 48 : out, bearing)
    const thick = 0.4 + random() ** 1.7 * 0.7
    const free = offPath(...at) > 3.2 && Math.abs(byCreek(...at)[1]) > 4 && offWalk(...at) > 3 && outOfHall(...at) > 1.5 && off([NURSE.at, beyond(NURSE.at, NURSE.long, NURSE.way)], ...at) > 3.4
      && off([door, ELK.at], ...at) > 2.6 && Math.hypot(at[0] - PLATE.at[0], at[1] - PLATE.at[1]) > 5 && off([ROW.at, beyond(ROW.at, 12, ROW.way)], ...at) > 3.5 && off([beyond(PATH[5], 0, 0), spot(30, 20)], ...at) > 2
    if (!free || [...taken, ...some].some((each) => Math.hypot(each.at[0] - at[0], each.at[1] - at[1]) < 4.6)) continue
    const kind = random()
    some.push({ at, thick, high: 30 + random() * 17, sort: kind < 0.45 ? 'spruce' : kind < 0.9 ? 'hemlock' : 'cedar' })
  }
  return some
}

/** What all who build here share. */
export interface Grove {
  work: Work
  share: Share
  /** For what each part does by chance, so that one never changes another. */
  random(seed: number): Random
  trees: Conifer[]
  floor(u: number, v: number): number
  water(along: number): number
  free(u: number, v: number, wide: number): boolean
}

export function groveOf(work: Work): Grove {
  const trees = conifers(chance(71))
  const row = Array.from({ length: ROW.count }, (_, i): Foot => ({ at: beyond(ROW.at, i * ROW.apart, ROW.way), thick: 0.7 }))
  const feet: Foot[] = [...MAPLES, ...ARCH_FEET.map((at) => ({ at, thick: 0.45 })), { at: GIANT.at, thick: 2 }, ...trees, ...row]
  const { floor, water } = floorOf(work.at, feet)
  return { work, share: shareOf(work.detail), random: chance, trees, floor, water, free: freeOf(feet) }
}
