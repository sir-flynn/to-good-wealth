// Where a horse bends, for horse.ts that makes it and for the shader that moves it.

/** Joints of a leg, as height and how far forward: where it leaves the body, and the three below. */
export const HIND = [[1.25, -0.62], [0.98, -0.46], [0.58, -0.8], [0.19, -0.76]] as const
export const FORE = [[1.28, 0.42], [0.96, 0.46], [0.53, 0.47], [0.18, 0.46]] as const
/** Where the neck grows from the shoulder. */
export const NECK = [1.42, 0.5] as const
/** About how many corners the shape of a shadow has. */
export const SHADE = 700
