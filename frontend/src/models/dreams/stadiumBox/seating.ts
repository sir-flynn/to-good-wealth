import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from './bowl'
import type { Station } from './bowl'
import { aisle, coatDark, coatRust, seatMauve, seatPale, seatPlum } from './finishes'

/** Where the bowl leaves room for the glazed box, on the halfway line. */
export const OPENING = 0.46

export interface Tier {
  back: number
  y: number
  rows: number
  tread: number
  rise: number
}

const CROWD: Finish[] = [seatPlum, seatPlum, seatPlum, seatMauve, seatPlum, seatMauve, seatPale, coatRust, coatDark]

/** Tip-up seats, some taken: a taken seat is a pair of shoulders and a head, no more. */
export function seats(s: Sculptor, line: readonly Station[], tier: Tier, spacing: number, random: Random, high: boolean, skip: (x: number, z: number) => boolean): void {
  for (let row = 0; row < tier.rows; row++) {
    const y = tier.y + (row + 0.8) * tier.rise
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [0, 1].map((end) => place(line[i + end], tier.back + (row + 0.62) * tier.tread, y))
      const run = b.clone().sub(a)
      const count = Math.max(1, Math.round(run.length() / spacing))
      const turn = -Math.atan2(run.z, run.x)
      for (let k = 0; k < count; k++) {
        const at = a.clone().addScaledVector(run, (k + 0.5) / count)
        if (skip(at.x, at.z)) continue
        const matrix = new Matrix4().makeRotationY(turn).setPosition(at)
        const half = (run.length() / count) * 0.4
        const finish = CROWD[Math.floor(random() * CROWD.length)]
        seat(s, matrix, half, finish)
        if (high && finish !== seatPlum && random() > 0.6) box(s, [-half * 0.45, half * 0.45], [0.026, 0.04], [-0.007, 0.004], coatDark, { matrix })
      }
    }
  }
}

/** Back and squab only: the sides never show. */
function seat(s: Sculptor, matrix: Matrix4, half: number, finish: Finish): void {
  const at = (x: number, y: number, z: number, nx: number, ny: number, nz: number) =>
    s.vertex(new Vector3(x, y, z).applyMatrix4(matrix), new Vector3(nx, ny, nz).transformDirection(matrix), finish)
  s.quad(at(-half, 0, -0.008, 0, 0.3, 1), at(half, 0, -0.008, 0, 0.3, 1), at(half, 0.027, -0.013, 0, 0.3, 1), at(-half, 0.027, -0.013, 0, 0.3, 1))
  s.quad(at(-half, 0.012, 0.012, 0, 1, 0), at(half, 0.012, 0.012, 0, 1, 0), at(half, 0.014, -0.01, 0, 1, 0), at(-half, 0.014, -0.01, 0, 1, 0))
}

/** Pale stairs between the blocks of seats. */
export function aisles(s: Sculptor, line: readonly Station[], tier: Tier): void {
  const flight = (from: Vector3, to: Vector3) => {
    for (let row = 0; row < tier.rows; row++) {
      const at = from.clone().lerp(to, (row + 0.5) / tier.rows)
      const y = tier.y + (row + 0.8) * tier.rise
      const run = to.clone().sub(from)
      const matrix = new Matrix4().makeRotationY(Math.atan2(run.x, run.z)).setPosition(at.x, y, at.z)
      box(s, [-0.013, 0.013], [-0.004, 0.003], [-run.length() / tier.rows / 2, run.length() / tier.rows / 2], aisle, { matrix })
    }
  }
  const end = tier.back + tier.rows * tier.tread
  for (const station of aisleStations(line)) flight(place(station, tier.back, 0), place(station, end, 0))
}

const AISLE_XS = [-0.7, 0.7]
const AISLE_ZS = [0.12, 0.52]
function aisleStations(line: readonly Station[]): Station[] {
  const back = line.find(({ out }) => out[0] === 0) as Station
  const ends = [line[0], line[line.length - 1]].filter(({ out }) => out[0] !== 0)
  return [
    ...AISLE_XS.map((x): Station => ({ ...back, at: [x, back.at[1]] })),
    ...ends.flatMap((end) => AISLE_ZS.map((z): Station => ({ ...end, at: [end.at[0], z] }))),
  ]
}
export const inAisle = (x: number, z: number) =>
  AISLE_XS.some((at) => Math.abs(x - at) < 0.022 && z < -0.25) || (Math.abs(x) > 1 && AISLE_ZS.some((at) => Math.abs(z - at) < 0.022))
