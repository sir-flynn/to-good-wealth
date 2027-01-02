import type { Spot } from '../../kit/building/Faces'

// The Treasury at Petra in metres: 24.9 wide and 38.8 high by survey (archnet.org, dome.mit.edu), its parts read off photographs to about 5 %.
// u runs along the front to the north-west, v out of the cliff towards the Siq, y up from the floor of the plaza.

/** Degrees that turn the front to face 69 degrees east of north. */
export const TURN = 111
/** Half the front, and half the niche it stands in at its back. */
export const [HALF, NICHE] = [12.5, 14.5]
/** Heights: the step, the underside and the top of the lower beam, the peak of the lower gable, the upper floor, the upper beam, the cut peaks, the raw overhang. */
export const [STEP, BEAM, CORNICE, GABLE, UPPER, UPPER_BEAM, UPPER_CORNICE, PEAKS, LINTEL] = [0.4, 12.5, 15.4, 18, 19, 28, 30, 33.5, 44]
/** The columns below, from the middle; the columns of an upper pavilion, and its sides. */
export const COLUMNS = [2.8, 6.5, 10.7]
export const PAVILION = { columns: [6.85, 11.55], from: 6.2, to: 12.2 }
export const PORCH = { half: 7, back: -6.4 }
/** The wall behind the upper storey, and the middle of its round temple. */
export const [BACK, TEMPLE] = [-3.9, -2.3]
/** Where the face of the cliff lies at the edge of the niche. */
export const FACE = 6.2

export const [CARVED, PALE, BANDED, SHADE, DEEP] = ['#d09a85', '#e0b6a0', '#bd816c', '#955e4e', '#140c0a']
export const [CLIFF, STREAK, CREAM, VARNISH, SAND] = ['#b47863', '#835349', '#d8b49c', '#4a3534', '#bd9273']

/** The way to the sun at half past nine on an April morning: over the left shoulder of whoever comes out of the Siq. */
export const SUN = [-0.455, 0.707, 0.541] as const

/** Where somebody arrives, and what they look at. */
export const ARRIVAL = { from: [2.75, 1.7, 51.6], to: [0.8, 14.8, 8], lens: 49 } as const

/** The plaza: a round-cornered hollow between the cliffs. */
export const PLAZA = { middle: [0, 26.9] as Spot, long: 39, deep: 20.8, square: 2.8 }
/** Where the Siq opens into it. */
export const MOUTH = 46.5
export const SIQ_END = 410
/**
 * The Siq lies where the journey comes in (journey/path.ts), so that whoever arrives flies down it. It widens on its way out, as a camera so far
 * from the place sees nothing that is nearer than a fiftieth part of the way: its middle, half its width and its floor, so far out.
 */
export const siq = (v: number) => {
  const [bend, climb] = [Math.max(0, v - 76), Math.max(0, v - 137)]
  const dip = Math.min(1, Math.max(0, (v - 57) / 45))
  return { u: 2.8 + Math.min(0.7, Math.max(0, v - 50) * 0.03) - 0.002 * bend ** 1.84, half: 2.45 + Math.max(0, v - 70) * 0.036, floor: -4.7 * dip * dip * (3 - 2 * dip) + 0.00241 * climb ** 1.7 }
}
/** The Outer Siq leaves the plaza to the north-west and bends out of sight. */
export const OUTER = { from: 32, to: 150 }
export const outer = (u: number) => ({ v: 24.5 - 0.0042 * Math.max(0, u - 50) ** 1.9, half: 8.6 })

/** Plain tombs in the walls of the Outer Siq: where, in which wall, how wide, how high, and how far up the rock they begin. */
export const TOMBS = [[56, 1, 9, 11, 0.4], [69, 1, 7, 8, 2.4], [83, 1, 10, 12, 0.4], [59, -1, 8, 10, 0.4], [76, -1, 9, 9, 1.6]] as const
