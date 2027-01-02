import type { Site } from '../maps/site'

/** A made-up piece of country for the tests: a slope, a pond, two houses, a car park, and trees near and far. */
const LINES = [...Array.from({ length: 41 }, (_, i) => (i - 20) * 60)]
const base64 = (numbers: number[]) => btoa(String.fromCharCode(...new Uint8Array(Int16Array.from(numbers).buffer)))

/** Metres above the ground floor: falling a little to the south. */
export const slope = (_: number, z: number) => -z / 50

const tree = (x: number, z: number, h: number, r: number) => [x * 10, z * 10, Math.round(slope(x, z) * 20), h * 20, r * 50, 0]
const box = (x: number, z: number, wide: number, deep: number) => [x, z, x + wide, z, x + wide, z + deep, x, z + deep]
/** Trees stand in pairs, because one tall spike far off by itself is taken for a post. */
const pairs = Array.from({ length: 24 }, (_, i) => i)
const round = (i: number, far: number, h: (i: number) => number, r: number) => {
  const turn = Math.floor(i / 2) / 2
  return tree(30 + Math.cos(turn) * far + (i % 2) * 8, 90 + Math.sin(turn) * far, h(i), r)
}

export const testSite: Site = {
  datum: 0, cx: LINES, cz: LINES,
  h: base64(LINES.flatMap((z) => LINES.map((x) => Math.round(slope(x, z) * 20)))),
  trees: base64([
    ...pairs.flatMap((i) => round(i, 120, () => 12, 4)),
    ...pairs.flatMap((i) => round(i, 250, (n) => (n % 2 ? 20 : 3), 3)),
    ...pairs.flatMap((i) => round(i, 500, () => 14, 4)),
  ]),
  buildings: [
    [-6, -5, 7, 4, 0, ...box(300, 300, 18, 9)],
    [-6, -5, 6, 3, 0, 380, 300, 400, 300, 400, 320, 390, 320, 390, 310, 380, 310],
  ],
  water: [{ y: -9, rings: [box(-400, 400, 100, 60), box(-360, 420, 20, 20)] }],
  areas: { parking: [box(-300, -200, 60, 50)], fairway: [box(200, -300, 100, 100)] },
  lines: [[5, 0, -500, -100, 500, -100], [1, 0, -200, 300, 200, 300]], hedges: [],
}
