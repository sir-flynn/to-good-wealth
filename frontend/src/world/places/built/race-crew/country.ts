import type { Country } from '../kind'

/** Nothing but water: the port and its shore are drawn by hand in shore.ts. */
export const country: Country = { height: () => -40, sea: { y: 0, edge: [-9000, -9000, 9000, -9000] }, colour: '#27506b' }
