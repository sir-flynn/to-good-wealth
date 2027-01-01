import type { Spot } from '../../kit/building/Faces'

// A camp of our own on open grass: no camp is copied. Metres from the spot on the map, u east, v south, y up. The places are those of the
// brief, moved a little where the camera at the door hid one thing behind another. Sizes of trees, animals, car and tents are what anybody
// finds in a field guide: an umbrella thorn 11 high and 17 across, an elephant of 3, a giraffe of 5, a leopard of 1.3 without its tail.

const RAD = Math.PI / 180
/** So many metres from a spot in a direction of the compass: 0 is north, 90 east. */
export const from = ([u, v]: Spot, metres: number, towards: number): Spot => [u + Math.sin(towards * RAD) * metres, v - Math.cos(towards * RAD) * metres]
const place = (metres: number, towards: number) => from([0, 0], metres, towards)
/** What turns something that looks to +z so that it looks in a direction of the compass. */
export const heading = (towards: number) => Math.PI - towards * RAD

/** The great thorn: where, how high, how far its crown reaches, and the bough that carries the leopard: its height, the way it leaves the stem and the way it lies, its length. */
export const TREE = place(14, 250)
export const THORN = { high: 11, reach: 8.6, bough: { y: 4.55, leaves: 98, towards: 172, long: 7.6 } }
/** How far along the bough the leopard's chest lies. */
export const LAIR = 5.9
export const CAR = { at: place(18.6, 217) as Spot, towards: 318 }
export const TENT = { at: place(20.5, 293), towards: 118 }
export const FIRE = place(10.5, 283)
/** The smaller tents behind, and which way each opens. */
export const TENTS: { at: Spot; towards: number }[] = [{ at: place(52, 316), towards: 142 }, { at: place(64, 328), towards: 156 }, { at: place(74, 341), towards: 168 }]
/** Another camp's roofs far off. */
export const LODGE: Spot[] = [place(580, 328), place(598, 332), place(618, 336)]
export const KOPJE = place(76, 135)
/** The waterhole: its middle, and half its length and depth. */
export const POOL = { at: place(42, 271) as Spot, wide: 10.5, deep: 8.5, low: 0.5 }
/** The family at the water: two that drink with their feet in it, one with its trunk down and one with its trunk at its mouth, a calf between them, and one that follows. */
export const ELEPHANTS: { at: Spot; towards: number; size: number; does: 'dips' | 'drinks' | 'walks'; young?: boolean }[] = [
  { at: [POOL.at[0] - 5.4, POOL.at[1] - 5.2], towards: 158, size: 1.06, does: 'dips' },
  { at: [POOL.at[0] - 9.4, POOL.at[1] + 1.8], towards: 42, size: 0.95, does: 'drinks' },
  { at: [POOL.at[0] - 10.6, POOL.at[1] - 2.9], towards: 80, size: 0.44, does: 'walks', young: true },
  { at: [POOL.at[0] - 18, POOL.at[1] - 7.4], towards: 128, size: 0.86, does: 'walks' },
]
/** So many metres beyond the edge of the water, in a direction of the compass from its middle. */
const shore = (towards: number, far: number): Spot => [POOL.at[0] + Math.sin(towards * RAD) * (POOL.wide + far), POOL.at[1] - Math.cos(towards * RAD) * (POOL.deep + far)]
export const EGRETS: Spot[] = [shore(96, 0.5), shore(122, -0.5), shore(150, 0.9), shore(52, -0.3)]
/** The fever trees behind it: so far off that their shadows end before the grass where somebody arrives. */
export const FEVER: { at: Spot; high: number; wide: number }[] = [{ at: [POOL.at[0] - 28, POOL.at[1] - 13], high: 14, wide: 12 }, { at: [POOL.at[0] - 35, POOL.at[1] - 15], high: 10, wide: 9 }]
export const HERD = ELEPHANTS[3].at
export const GIRAFFES = place(112, 241)
/** Kopjes on the skyline. */
export const FAR_KOPJES: { at: Spot; size: number }[] = [{ at: place(640, 236), size: 1.5 }, { at: place(980, 281), size: 2.3 }, { at: place(1150, 249), size: 2 }]

/** Where somebody arrives. */
export const DOOR: Spot = [7.9, 2.5]

/**
 * Names of our own finishes. Those who darken corners (light/corners.ts) leave out only what has one of a few names, and leaves, grass, dust and
 * flames must be left out, or each has a dark edge. So they borrow names there that no place uses.
 */
export const LOOSE = { thorn: 'lampglass', grass: 'lamplight', dust: 'halo', flame: 'jet', cloud: 'glassroof', veld: 'pool' } as const

export const [CANVAS, CANVAS_IN, TIMBER, DARK_TIMBER, LINEN, PLUM, IRON] = ['#cbb992', '#e3c79a', '#8d6a4c', '#54392a', '#e6e0d2', '#6d3f56', '#2b2826']
