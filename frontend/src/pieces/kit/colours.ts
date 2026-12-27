import { Color } from 'three'

const PLASTER = '#F4E9EF'
const MAUVE = '#A183A6'
export const DUSK = '#2B1A40'
export const BRASS = '#D9A066'
export const SMOKED = '#1B1029'
/** Under the midday sun full-strength plaster burns out to white, taking the shape of the piece with it. */
const SUNLIT_PLASTER = 0.8
/** A trace of the owner's own colour in the paint, or blue moonlight turns sage, sky, lilac and lagoon into one another. */
export const OWN_GLOW = 0.12

export const shade = (colour: string) => new Color(colour).multiplyScalar(colour === PLASTER ? SUNLIT_PLASTER : 1)

/** A plaster-coloured piece needs its trim in stone, or the two would merge. */
export const trimFor = (colour: string) => shade(colour === PLASTER ? MAUVE : PLASTER)
