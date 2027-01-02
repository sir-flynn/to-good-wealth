import type { Spot } from '../../kit/building/Faces'
import { chance } from '../../kit/random'
import { CHURCH } from './measures'

// The lanes of the village and the houses of ours that stand along them. Its streets run with the valley, which is along v; `aside` counts
// from the church towards the castle.

const drawn = (long: number, at: (t: number) => Spot): Spot[] => {
  const steps = Math.round(long / 8)
  return Array.from({ length: steps + 1 }, (_, i) => at(i / steps))
}
const lane = (from: number, to: number, aside: (along: number) => number) => drawn(to - from, (t) => {
  const along = from + (to - from) * t
  return [CHURCH[0] + aside(along), CHURCH[1] + along]
})
const across = (along: number, from: number, to: number, bend: number) => drawn(to - from, (t) => [CHURCH[0] + from + (to - from) * t, CHURCH[1] + along + (bend + 9 * Math.sin(t * 7 + along)) * Math.sin(t * Math.PI)])
const main = (a: number) => 33 + 15 * Math.sin(a / 120)
const upper = (a: number) => 128 + 20 * Math.sin(a / 93 + 1)
const beyond = (a: number) => -112 + 17 * Math.sin(a / 104 + 2)
/** The main street first, one above it under the castle, one beyond the river, and those that join them. */
export const LANES: readonly Spot[][] = [
  lane(-520, 560, main), lane(-330, 400, upper), lane(-350, 380, beyond),
  ...([[-300, 14], [-150, -18], [70, 16], [235, -14]] as const).map(([along, bend]) => across(along, beyond(along), upper(along), bend)),
  across(395, main(395), upper(395), 20),
]

/** Metres from the middle of the nearest lane. */
export function offLane(u: number, v: number): number {
  let best = Infinity
  for (const line of LANES) for (const [a, b] of line) best = Math.min(best, (u - a) ** 2 + (v - b) ** 2)
  return Math.max(0, Math.sqrt(best) - 0.5)
}

export interface Ours { at: Spot; turn: number; size: 0 | 1 | 2; floors: number }
/** Chalets on both sides of every lane, each with its gable or its long side to it, and here and there a garden. */
export const CHALETS: readonly Ours[] = (() => {
  const random = chance(1865)
  const all: Ours[] = []
  LANES.forEach((line, n) => {
    for (const side of [-1, 1]) for (let i = 2 + (side > 0 ? 1 : 0); i < line.length - 1;) {
      const [[a, b], [c, d]] = [line[i - 1], line[i + 1]]
      const long = Math.hypot(c - a, d - b)
      const [p, q] = [(c - a) / long, (d - b) / long]
      const size = Math.floor(random() * 3) as 0 | 1 | 2
      const out = side * (11.5 + size * 1.2 + random() * 5)
      const at: Spot = [line[i][0] - q * out, line[i][1] + p * out]
      i += 2 + Math.ceil(size / 2) + Math.floor(random() * 2.1)
      if (random() < 0.1 || Math.hypot(at[0] - CHURCH[0], at[1] - CHURCH[1]) < 31 || Math.hypot(at[0] - CHURCH[0], at[1] - CHURCH[1] + 17) < 24) continue
      if (offLane(...at) < 9.5 + size || all.some((each) => Math.hypot(each.at[0] - at[0], each.at[1] - at[1]) < 15.5 + size)) continue
      // the gable looks down the valley or over the lane, as the ground allows
      all.push({ at, turn: Math.atan2(p, q) + (random() < 0.6 ? Math.PI / 2 : 0) + (random() - 0.5) * 0.16 + (side < 0 ? Math.PI : 0), size, floors: n === 0 ? 2 + Math.floor(random() * 1.7) : 1 + Math.floor(random() * 2) })
    }
  })
  return all
})()

/** Lamps on posts, now on one side of a lane and now on the other. */
export const LAMPS: readonly Spot[] = LANES.flatMap((line, n) => line.flatMap((spot, i): Spot[] => {
  if (!i || i === line.length - 1 || i % (n ? 5 : 4) !== 2) return []
  const [[a, b], [c, d]] = [line[i - 1], line[i + 1]]
  const long = Math.hypot(c - a, d - b)
  const out = (i >> 2) % 2 ? 3.6 : -3.6
  return [[spot[0] - (d - b) / long * out, spot[1] + (c - a) / long * out]]
}))
