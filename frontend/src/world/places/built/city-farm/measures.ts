import type { Spot } from '../../kit/building/Faces'

// The farm of the board at its full size, about nine and a half metres to the model's unit, set down in a real city farm of three acres.
// u is east and v is south, in metres from the middle of its yard. The ground is flat.

/** The barn: its open gable looks west. Ten by fourteen and no more. */
export const BARN = { west: -1, east: 13, north: -18, south: -8, middle: -13, foot: 0.5, eaves: 4.4, ridge: 8.2, opening: 4.6, head: 3.6 } as const
export const PADDOCK = { west: -8, east: 14, north: -4, south: 14 } as const
/** The climbing frame: its lower step, its upper one, and how high each is. */
export const FRAME = { at: [-2.2, 4.4] as Spot, low: 0.8, high: 1.6 } as const
export const BEDS = { west: 17, north: -2, wide: 2.4, long: 4.8, high: 0.6, path: 1.6 } as const
export const TUNNEL = { at: [20, -16] as Spot, wide: 5.6, long: 13, high: 2.9 } as const
export const HENS: Spot = [-16, 2]
export const TABLE: Spot = [-14, 14]
export const GATE: Spot = [-22, 11]
export const POND = { at: [-35.5, -16] as Spot, wide: 7.2, deep: 4.9, water: 0.13 } as const
/** The island in it with the hut, and who swims there: from the middle of the pond, turned so many degrees, and of which look. The water shows all of them. */
export const ISLAND: Spot = [-1.4, -0.9]
export const DUCKS = [[1.9, 1.9, 70, 0], [2.7, 1.3, 95, 1], [0.6, 2.4, 20, 2], [-3.9, 1.5, 200, 1], [3.9, -0.6, -60, 0], [3.4, 2.4, 40, 2]] as const

/** The lane beside the yard runs on 10 degrees: how far east its middle lies at a v. */
export const laneAt = (v: number) => -25.2 - v * 0.176
/** The road in the north runs on 110 degrees: how far south its middle lies at a u. */
export const northRoadAt = (u: number) => -58.5 + u * 0.364
export const EAST_ROAD = 62
/** The road in the south runs on 85 degrees. */
export const southRoadAt = (u: number) => 78.6 - u * 0.0875
export const TERRACE = { front: 72, north: -36.4, wide: 5.6, deep: 9, houses: 5 } as const

/** The church: the middle of its tower, and the way its nave runs from there, which is a little south of east. */
export const CHURCH = { tower: [117, 52] as Spot, turn: 14, high: 25 } as const

/** Colours by neutral daylight. */
export const RED = ['#90382d', '#a64e3e'] as const
export const [TRIM, SHEET, SLEEPER, RAIL, CHIPS, MUD, FILM, SOIL, SAGE, BRICK] = ['#e6e0d0', '#8b9094', '#4b3b2e', '#8d7355', '#a37f55', '#6e5a44', '#dfe6e4', '#3d2f26', '#8fa184', '#8a6a52']
export const [STRAW, GALVANISED, CREAM] = ['#c9a75e', '#9aa0a1', '#e3dccb']

/** Where somebody arrives, and what they look at. */
export const ARRIVAL = { from: [-53, 4.3, -19], to: [-11.7, 3.86, -1.2], lens: 32 } as const

/** Our leaves, film, dust and grass. The film and the dust go by names of the kit's, as the kit lets such things throw no shadow. */
export const LOOSE = { leaf: 'foliage', film: 'glassroof', dust: 'jet', sward: 'sward' } as const
