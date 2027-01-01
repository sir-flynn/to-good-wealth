import type { Shown } from '../kind'
import { finishes } from './looks'
import { bearing, laid, quay } from './measures'

/** A spot by its height over the quay, whether the quay, the deck or the harbour lies under it. */
const on = ([u, v]: readonly [number, number], y: number) => [u, y - laid(u, v), v] as const

export const shown: Shown = {
  // a little after seven on a clear morning early in September: the sun has just come over the harbour mouth, low and from the side, so that it
  // models the books and the bear, and every shadow lies long across the quay
  air: {
    hour: 'golden', day: 246, morning: true, up: 19, haze: 3,
    change: { top: '#1d5bab', mid: '#4f92d4', low: '#f6dcb8', cloud: '#fff1de', cloudy: 0.55, sun: '#ffd09a', power: 6.4, sky: 0.6, ground: '#9c8a72', fog: '#cfd3d6', lit: 0.45, exposure: 1.1, window: '#9dbdd6', grey: 0.42, pale: 0.6 },
  },
  views: {
    door: { from: on(quay(143, 12), 4), to: on(quay(79, 7), 6.6), lens: 41 },
    books: { from: on(quay(114, 27), 3.4), to: on(quay(87, 19), 4.4), lens: 50 },
    carpet: { from: on(quay(90.6, 10.4), 1.15), to: on(quay(81.5, 7.8), 1.3), lens: 56 },
    castle: { from: on(quay(98.5, 25), 2.6), to: on(quay(90, 30.5), 2.2), lens: 52 },
    bear: { from: on(quay(95, -14), 8.4), to: on(quay(72, -5.5), 9), lens: 44 },
    play: { from: on(bearing(12, 84), 14), to: on(bearing(352, 56), 7), lens: 50 },
    stair: { from: on(bearing(262, 95), 2), to: on(bearing(262, 20), 9), lens: 46 },
    above: { from: on(bearing(28, 196), 62), to: on([4, 4], 2), lens: 42 },
    town: { from: on(bearing(75, 150), 52), to: on(bearing(308, 200), 12), lens: 46 },
  },
  upright: {
    door: { from: on(quay(137, 10), 4), to: on(quay(80, 6.6), 5.6), lens: 28 },
    books: { from: on(quay(111, 27), 3.2), to: on(quay(87, 21), 5), lens: 33 },
    carpet: { from: on(quay(91.5, 9.6), 1.2), to: on(quay(81.5, 8.2), 1.5), lens: 33 },
    castle: { from: on(quay(99, 26.5), 2.4), to: on(quay(90, 30.3), 3), lens: 33 },
    bear: { from: on(quay(95, -12), 7.6), to: on(quay(72, -5.5), 9), lens: 30 },
    play: { from: on(bearing(14, 84), 14), to: on(bearing(348, 56), 7), lens: 30 },
    stair: { from: on(bearing(258, 92), 2), to: on(bearing(262, 20), 9), lens: 31 },
    above: { from: on(bearing(36, 190), 66), to: on(quay(20, 2), 2), lens: 29 },
    town: { from: on(bearing(75, 140), 56), to: on(bearing(312, 200), 12), lens: 28 },
  },
  hand: { round: 100, up: [1, 72], away: [46, 620], above: 2 },
  // lamps that have burnt since before it was light: in the story room, and over the western stair. Each more would cost every picture a twentieth of its time
  pools: [{ at: on(quay(84, 8.2), 3.4), power: 9, reach: 15 }, { at: on(bearing(260, 78), 8), power: 44, reach: 36 }],
  water: { colour: '#3f565d', metal: 0.55, rough: 0.12, waves: 0.3 },
  mirror: on(quay(120, 0), -2.5),
  shadows: { middle: [18, -18], reach: 125 },
  finishes,
}
