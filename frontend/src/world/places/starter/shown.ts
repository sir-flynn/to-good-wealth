import type { Shown } from '../built/kind'

/** Keep this small, and import nothing here that only the worker needs. */
export const shown: Shown = {
  // the sun goes down to the west: choose the day and the hour that light the front
  air: { hour: 'golden', day: 172 },
  views: {
    door: { from: [-13, 2.2, 40], to: [0, 4.6, 4], lens: 26 },
    porch: { from: [5, 1.7, 15], to: [-1, 3.4, 5], lens: 44 },
    above: { from: [38, 26, 42], to: [0, 3, 0], lens: 34 },
  },
  // the same view for a phone held upright: nearer and lower, with the flowers at its foot
  upright: { door: { from: [-7, 1.8, 30], to: [0, 4.6, 4], lens: 24 } },
  // a hand comes no nearer than this, or the camera stands at a corner of the house when it is turned
  hand: { away: [24, 300] },
  pools: [{ at: [0, 3, 8.5], power: 8, reach: 16 }],
  washes: [{ low: [-10, -1, 5], high: [10, 9, 9], way: [0, 0.3, -1], colour: '#ffe0b4', strength: 0.16, fades: 10 }],
}
