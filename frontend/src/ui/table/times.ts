/** How long everything on the table takes, in ms, from section 5 of the rules in design/table. What is heard goes by these too. */
export const TIMES = {
  dealt: 320, slide: 220, turned: 240, answer: 160, gone: 280, slip: 260, nextSlip: 180, filed: 200, opens: 300, closes: 220, stamp: 180, turn: 240,
  strip: 400, nextStrip: 100, // four of them in 700
  keysIn: 400, toFront: 500, laid: 300, pause: 60, // out of The Grind, in 1600 with the card before them
  die: 320, lift: 500, fade: 120, newTable: 200,
} as const

/** When the next card comes after the one before has begun to go, and is on most of its way. */
export const AFTER_ANOTHER = 140
