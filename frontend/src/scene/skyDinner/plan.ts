import { smoothstep } from '../../environment/math'

/** Where the lens is, what it looks at, and how wide it sees from top to bottom, in degrees. Metres from the middle of the balcony's floor. */
export interface Shot { eye: [number, number, number]; at: [number, number, number]; fov: number }

/** When each part of the evening begins, in seconds. The clock stands still at the table until they are seated. */
export const AT = { veiled: 0.6, clear: 1.2, table: 13, after: 13, home: 22, end: 23.6 } as const
/** How long the veil takes alone, for whoever skips or goes home at once. */
export const VEIL_S = 0.6
/** The picture breathes at the table for so long, and then comes to rest. */
export const RESTS_AFTER_S = 90

type Key = readonly [second: number, eye: Shot['eye'], at: Shot['at'], fov: number]

const WIDE: readonly Key[] = [
  [0, [-5.5, -296.5, 17], [5.5, -284, -3], 62],
  [1.2, [-5.8, -294.5, 17], [5, -277, -3], 62],
  [3, [-7, -262, 17], [4, -245, -5], 60],
  [5, [-8.5, -150, 17.5], [2, -140, -12], 58],
  [7, [-9, -44, 17.5], [-1, -42, -20], 57],
  [8.6, [-8.2, -7, 17], [-0.5, -3, -14], 56],
  [10.2, [-5.2, 4.9, 14], [0, -0.6, -8], 55],
  [11.6, [-2.2, 6.6, 11.2], [0.2, -0.3, -7], 54],
  [13, [-0.9, 6.1, 9.9], [0.25, 0.1, -6], 54],
  [16, [-0.4, 4.1, 6.4], [0, 0.6, -2.4], 48],
  [19, [0.2, 2.7, 0.6], [-0.6, -0.4, -12], 48],
  [22, [-0.6, 4.6, -9], [-3, -20, -120], 54],
  [23.6, [-1, 9, -14], [-4, -4, -120], 56],
]
/** What is different in a tall window, by the second. */
const TALL: Readonly<Record<number, Shot>> = {
  3: { eye: [-7, -262, 17], at: [5.5, -245, -4], fov: 62 }, // more of the tower, as there is less room beside it
  5: { eye: [-8.5, -150, 17.5], at: [5, -141, -9], fov: 62 },
  7: { eye: [-9, -44, 17.5], at: [2.6, -42, -14], fov: 62 },
  8.6: { eye: [-8.2, -7, 18], at: [1, -2.6, -10], fov: 62 },
  10.2: { eye: [-4.6, 5.4, 18], at: [0, 0, -8], fov: 62 },
  11.6: { eye: [-1.8, 6.8, 16.6], at: [0.2, 0.9, -7], fov: 62 },
  13: { eye: [-0.4, 6.7, 15.4], at: [0.2, 1.15, -6], fov: 62 },
  16: { eye: [-0.2, 4.5, 8.8], at: [0, 1.1, -2.4], fov: 58 },
}

const numbers = ({ eye, at, fov }: Shot) => [...eye, ...at, fov]
const track = (tall: number) => WIDE.map(([second, eye, at, fov]) => {
  const wide = numbers({ eye, at, fov })
  const other = TALL[second] ? numbers(TALL[second]) : wide
  return { second, values: wide.map((value, i) => value + (other[i] - value) * tall) }
})

/** It stands still at these, whatever comes before and after. */
const RESTS: readonly number[] = [0, AT.table]

/** The journey at one second, as one smooth movement. `tall` is how much the window is a tall one, 0 to 1. */
export function shotAt(seconds: number, tall = 0): Shot {
  const keys = track(tall)
  const time = Math.min(AT.end, Math.max(0, seconds))
  const i = Math.min(keys.length - 2, keys.findLastIndex(({ second }) => second <= time))
  const [a, b] = [keys[i], keys[i + 1]]
  const long = b.second - a.second
  const t = (time - a.second) / long
  const slope = (k: number, value: number) => {
    const [before, here, next] = [keys[k - 1], keys[k], keys[k + 1]]
    if (!here || RESTS.includes(here.second)) return 0
    if (!before || !next) return before ? (here.values[value] - before.values[value]) / (here.second - before.second) : 0
    const [left, right] = [here.second - before.second, next.second - here.second]
    const [into, out] = [(here.values[value] - before.values[value]) / left, (next.values[value] - here.values[value]) / right]
    // no steeper than either side allows, so that it never swings out past a stop
    return into * out <= 0 ? 0 : (into * out * (left + right)) / (into * left + out * right)
  }
  const [x, y, z, ax, ay, az, fov] = a.values.map((from, value) => {
    const to = b.values[value]
    const [t2, t3] = [t * t, t * t * t]
    return from * (2 * t3 - 3 * t2 + 1) + slope(i, value) * long * (t3 - 2 * t2 + t) + to * (3 * t2 - 2 * t3) + slope(i + 1, value) * long * (t3 - t2)
  })
  return { eye: [x, y, z], at: [ax, ay, az], fov }
}

/** How far the lens drifts at the table, as if somebody held it. `share` brings it to rest. */
export function breathAt(seconds: number, share: number): [number, number, number] {
  const reach = 0.2 * share
  return [Math.sin(seconds * 0.23) * reach, Math.sin(seconds * 0.31 + 1) * reach * 0.4 - Math.sin(1) * reach * 0.4, Math.sin(seconds * 0.17) * reach * 0.7]
}

/** How much of the picture the veil hides on a journey that nobody cuts short. */
export const veilAt = (seconds: number) =>
  seconds < AT.clear ? smoothstep(0, AT.veiled * 0.95, seconds) * (1 - smoothstep(AT.veiled, AT.clear, seconds)) : smoothstep(AT.home + 0.3, AT.home + 1, seconds) * (1 - smoothstep(AT.end - 0.55, AT.end, seconds))
