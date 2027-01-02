import type { Spot } from '../../kit/building/Faces'
import { oval } from '../curves'

// The White House in metres: 168 feet by 85 feet 6 inches without its porticoes, and 70 feet high on its south side, as the White House
// Historical Association gives it. The rest is proportion, read from what anybody sees from the South Lawn. u is east and v is south.

export const [WEST, EAST, NORTH, SOUTH] = [-26.1, 26.1, -17.3, 9.2]
/** Heights: the ground on the south and on the north, the State Floor, the second floor, the top of the capitals, the cornice, the balustrade, and the roof of the third floor. */
export const [GRASS, DRIVE, STATE, SECOND, CAPITALS, CORNICE, RAIL, ROOF] = [-1.6, 1.2, 2.4, 8.35, 13.35, 15.35, 17.3, 18.6]
/** The bow of the Blue Room and the round portico before it. */
export const BOW = { middle: [0, 8] as Spot, radius: 5.3 }
export const PORCH = { middle: [0, 7.05] as Spot, columns: 8.65, radius: 9.65 }
/** From its middle, the bays of the long fronts: three in the bow, one beside it under the portico, and four more. */
export const BAYS = [10.9, 15, 19.1, 23.2]
export const [WHITE, SHADE, STONE, IRON] = ['#ebe7dc', '#d2ccbf', '#dcd5c4', '#17181a']
/** Where somebody arrives, and the spot they look at. */
export const ARRIVAL = { from: [-8, 1.9, 224], to: [-0.6, 7.1 - GRASS, 14], lens: 17.2 } as const
export const SOUTH_FOUNTAIN: Spot = [0.5, 170]
export const NORTH_FOUNTAIN: Spot = [-0.5, -74]
/** Two crescents of flowers on the north lawn, by their angles round its fountain. */
export const NORTH_BEDS = { inner: 13, outer: 16, turns: [[-2.55, -1.75], [1.75, 2.55]] } as const
/** From the west round the south to the east. */
export const SOUTH_FENCE = oval([0, 138], 116, 122.5, -90, 90, 14)
