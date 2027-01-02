import type { Country } from '../kind'

/** Land made up for the studio: it climbs to a wooded ridge behind the house and falls gently before it. Nobody has measured it. */
export const country: Country = {
  height(x, z) {
    const before = (x + z) * Math.SQRT1_2 // metres in front of the house
    return (before > 0 ? -before / 26 : Math.min(17, -before / 15)) + Math.sin(x / 60) * 0.5 + Math.cos(z / 47) * 0.4 - 0.4
  },
  colour: '#4a5432',
}
