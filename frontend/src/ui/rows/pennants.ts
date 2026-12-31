/** What each country flies, on a drawing 100 wide and 100 high. The picture tells them apart, and never the colour alone. */
export const PENNANTS: Record<string, { about: string; cloth: string; mark: string }> = {
  // A stamp, with a perforated edge.
  Perrimund: { about: 'a stamp', cloth: '#7FA3C7', mark: 'M36 26 h6 v5 h6 v-5 h6 v5 h6 v-5 h6 v34 h-6 v-5 h-6 v5 h-6 v-5 h-6 v5 h-6 Z M44 36 h14 v14 h-14 Z' },
  // A raised hand.
  Quorrow: { about: 'a raised hand', cloth: '#D9B36C', mark: 'M40 62 V32 h5 v12 h2 V26 h5 v18 h2 V28 h5 v18 h2 V34 h5 v18 q0 10 -9 10 Z' },
}
