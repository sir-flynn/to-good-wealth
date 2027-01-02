import type { Spot } from '../../kit/building/Faces'

// Claridge's in metres. u runs along Brook Street to the east, v along Davies Street to the south, y is up from the pavement. The storeys,
// the bays and what each part is made of are as the list of historic buildings tells them; the rest is proportion, read from what anybody
// sees from the crossing.

/** Degrees that the two streets are turned from the map. */
export const TURN = 17
/** The block, from the corner tower to the party wall, and where the house of 1898 meets the ballroom wing. */
export const [WEST, EAST, NORTH, SOUTH, WING] = [-39, 39.5, -24.4, 23.4, 15.8]
export const STOREY = 3.4
/** The floor of each storey of the old house: 0 is the ground floor, and 6 the first of the attics, behind the iron verandah. */
export const floor = (n: number) => (n ? 4.6 + (n - 1) * STOREY : 0)
/** The cornice, the two attics, the white storeys on top, and the highest of them. */
export const [CORNICE, ATTIC, SLATES, WHITE1, WHITE2, TOP] = [21.6, 25, 28, 31, 34, 41.6]
/** The corner tower: an octagon, a little before both fronts. */
export const TOWER = { middle: [WEST + 3.5, NORTH + 3.5] as Spot, across: 9, high: 25.5 }
/** Along the main front: the bays on either side of the middle, each of a canted window and a flat one, the middle itself, and the outer bay. */
export const BAY = 3.6
export const FLANK = [-30, -5.4] as const
export const MIDDLE = { from: -15.6, to: -5.4, out: 0.6, peak: 28.4 }
export const DOOR = (MIDDLE.from + MIDDLE.to) / 2
export const OUTER = 9
/** The middles of the canted windows. */
export const CANTED = FLANK.flatMap((from) => [0, 1, 2, 3].map((i) => from + 1.35 + i * BAY))

/** The ground lies so far under the pavement where we build: it shows only in the areas behind the railings. Streets and yards are laid over it. */
export const SUNK = 2.6
/** From a height over the pavement to one over the ground, which is how cameras and strong lamps are told. */
export const over = (y: number) => y + SUNK
/** The streets: the middle of each carriageway, half its width, and how the kerb goes round the corners. */
export const BROOK = { middle: NORTH - 8.5, half: 4.5, far: NORTH - 17 }
export const DAVIES = { middle: WEST - 8, half: 4.5, far: WEST - 16 }
export const CORNER = 4
export const ROAD = -0.13
/** The railings before the sunk areas. */
export const RAILS = { north: NORTH - 2.1, west: WEST - 1.75 }
export const MEWS = { from: SOUTH, to: SOUTH + 11 }
/** What we build ends here on every side, and the map goes on. */
export const REACH = 128

export const COLOURS = {
  brick: '#a85f46', rubbed: '#b6765c', band: '#935a45', stone: '#d3ccbc', granite: '#26272b', ballroom: '#a9826a', buff: '#c3a88a', slate: '#55585e', frames: '#e6e2d6', iron: '#1a1b1e', gilt: '#c9a14a', awning: '#e9e2cf', white: '#dedcd4',
  mahogany: '#4a2418', slabs: '#a39c8e', kerb: '#8c8983', lead: '#6c6e72', green: '#1f3a2c',
}
/** How many of the kerb's cabs wait at the door. */
export const RANK = { from: 7.4, step: 5.9, v: NORTH - 5.1 }
