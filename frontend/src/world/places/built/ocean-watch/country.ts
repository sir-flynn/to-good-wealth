import type { Country } from '../kind'

/** Nothing but deep water: the island is no part of the land here, as it is drawn by hand in island.ts. */
export const country: Country = { height: () => -40, sea: { y: 0, edge: [-9000, -9000, 9000, -9000] }, colour: '#27506b' }
