import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import { lampStrip, litPaving, WALL_WASH, warmCeiling, warmWall } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { cutFace, mainStand, place, stations, sweep } from './bowl'
import type { Station } from './bowl'
import { brickwork, concrete, roofSkin, steel, terrace, windowGlow } from './finishes'
import { aisles, inAisle, OPENING, seats } from './seating'
import type { Tier } from './seating'

const FIELD = 0.1
const FRONT = 0.98
/** Where the single tier and the concourse behind it end. */
const LOWER_REAR = 0.5
const CONCOURSE = 0.62
/** Distances back from the front row and heights, for the main stand; the ends use the lower one made shallower. */
const LOWER: Tier = { back: 0, y: 0.15, rows: 8, tread: 0.05, rise: 0.028 }
const UPPER: Tier = { back: 0.47, y: 0.66, rows: 8, tread: 0.05, rise: 0.036 }
const REAR = 1.0
const ROOF = 1.14

const steps = ({ back, y, rows, tread, rise }: Tier) => {
  const section: [number, number][] = [[back, y - 0.05], [back, y + rise * 0.8]]
  for (let i = 0; i < rows; i++) section.push([back + (i + 1) * tread, y + (i + 0.8) * rise], [back + (i + 1) * tread, y + (i + 1.8) * rise])
  section.pop()
  return section
}

/** A light cantilevered roof over the main stand, hung from trusses. */
function roof(s: Sculptor, line: readonly Station[], high: boolean): void {
  const [lip, rear] = [0.56, REAR + 0.02]
  sweep(s, line, [[lip, ROOF + 0.05], [rear, ROOF - 0.02]], roofSkin)
  sweep(s, line, [[rear, ROOF - 0.035], [lip, ROOF + 0.035]], steel)
  sweep(s, line, [[lip, ROOF + 0.035], [lip, ROOF + 0.05]], roofSkin)
  const gable = [[lip, ROOF + 0.05], [rear, ROOF - 0.02]] as const
  cutFace(s, line[0], gable, ROOF - 0.035, -1, steel)
  cutFace(s, line[line.length - 1], gable, ROOF - 0.035, 1, steel)
  sweep(s, line, [[lip + 0.05, ROOF + 0.03], [lip + 0.03, ROOF + 0.03]], lampStrip)
  const trusses = high ? 9 : 5
  for (let i = 0; i < trusses; i++) {
    const x = line[0].at[0] * (0.99 - (1.98 * i) / (trusses - 1))
    const station: Station = { ...line[0], at: [x, line[0].at[1]] }
    limb(s, place(station, rear, ROOF + 0.05), place(station, lip, ROOF + 0.055), 0.006, 0.004, 4, steel)
    limb(s, place(station, rear, FIELD), place(station, rear, ROOF + 0.05), 0.009, 0.008, 5, steel)
    limb(s, place(station, rear, ROOF + 0.05), place(station, 0.78, ROOF + 0.095), 0.004, 0.004, 3, steel)
    limb(s, place(station, 0.78, ROOF + 0.095), place(station, lip, ROOF + 0.055), 0.004, 0.004, 3, steel)
  }
}

/** A single tier round three sides, a second tier and roof over the main stand, and both ends cut open to show how they are made. */
export function stands(s: Sculptor, high: boolean, random: Random): void {
  const [bowl, main] = [stations(high, FRONT), mainStand()]
  const [lower, upper] = [steps(LOWER), steps(UPPER)]
  const lowerTop = lower[lower.length - 1]
  const upperTop = upper[upper.length - 1]
  const walk = lowerTop[1]

  sweep(s, bowl, lower, terrace)
  sweep(s, bowl, [lowerTop, [LOWER_REAR, walk]], litPaving)
  for (const half of [bowl.filter(({ at }) => at[0] < 0), bowl.filter(({ at }) => at[0] > 0)]) {
    sweep(s, half, [[LOWER_REAR - 0.03, walk], [LOWER_REAR - 0.03, walk + 0.07], [LOWER_REAR, walk + 0.07], [LOWER_REAR, FIELD]], brickwork)
  }
  bowl.forEach((end, i) => {
    if (i > 0 && i < bowl.length - 1) return
    const side = i ? 1 : -1
    cutFace(s, end, [...lower, [LOWER_REAR, walk]], FIELD, side, concrete)
    // where the cut goes through it, a lit room under the seats
    const [a, b] = [place(end, 0.3, 0), place(end, LOWER_REAR - 0.04, 0)]
    wall(s, [a.x, a.z + 0.003], [b.x, b.z + 0.003], [FIELD + 0.01, walk - 0.09], 0.006, warmWall, { glow: WALL_WASH })
  })

  // the main stand: a lit concourse under a raked upper tier
  sweep(s, main, [[LOWER_REAR - 0.01, walk], [CONCOURSE, walk], [CONCOURSE, UPPER.y - 0.05]], warmWall)
  sweep(s, main, [[CONCOURSE, UPPER.y - 0.05], [UPPER.back, UPPER.y - 0.05]], warmCeiling)
  sweep(s, main, [...upper, [REAR, upperTop[1]], [REAR, ROOF - 0.03]], terrace)
  sweep(s, main, [[REAR + 0.02, ROOF - 0.03], [REAR + 0.02, FIELD]], brickwork)
  for (const [end, side] of [[main[0], -1], [main[2], 1]] as const) {
    cutFace(s, end, [...upper, [REAR + 0.02, upperTop[1]]], UPPER.y - 0.05, side, concrete)
    const [a, b] = [place(end, CONCOURSE, 0), place(end, REAR + 0.02, 0)]
    wall(s, [a.x, a.z], [b.x, b.z], [FIELD, UPPER.y - 0.05], 0.02, brickwork)
    limb(s, place(end, UPPER.back + 0.03, FIELD), place(end, UPPER.back + 0.03, UPPER.y - 0.05), 0.012, 0.012, 6, steel)
  }
  // tall windows light the stairs behind
  for (const x of [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84]) {
    const z = main[0].at[1] - REAR - 0.02
    box(s, [x + 0.05, x + 0.13], [FIELD + 0.16, FIELD + 0.82], [z - 0.006, z + 0.002], windowGlow)
    if (high) for (const y of [0.32, 0.49, 0.66]) box(s, [x + 0.05, x + 0.13], [FIELD + y, FIELD + y + 0.012], [z - 0.01, z], brickwork)
  }

  const spacing = high ? 0.036 : 0.085
  seats(s, bowl, LOWER, spacing, random, high, (x, z) => inAisle(x, z) || (Math.abs(x) < OPENING && z < -0.28))
  seats(s, main, UPPER, spacing, random, high, inAisle)
  aisles(s, bowl, LOWER)
  aisles(s, main, UPPER)
  roof(s, main, high)
}
