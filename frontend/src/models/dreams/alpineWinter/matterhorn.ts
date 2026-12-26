import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facet } from '../../kit/shapes/facet'
import { noise } from '../../sculpt/noise'
import * as F from './finishes'

/**
 * The mountain seen from Zermatt, north-east of it: Hörnli ridge towards the viewer, the snowy east face on its left,
 * the darker north face on its right. Distances from the summit are shares of the height, taken at these levels.
 * A blocky head stands on shoulders, where every ridge steps out before running down to the snow.
 */
const LEVELS = [0, 0.04, 0.12, 0.2, 0.27, 0.34, 0.46, 0.62, 0.8, 1]
const FURGGEN = [0.06, 0.105, 0.14, 0.165, 0.24, 0.285, 0.36, 0.465, 0.585, 0.71]
const ZMUTT = [0.065, 0.12, 0.16, 0.185, 0.285, 0.325, 0.39, 0.49, 0.61, 0.72]
const HOERNLI = [0.03, 0.07, 0.1, 0.12, 0.2, 0.23, 0.28, 0.335, 0.385, 0.42]
const LION = [0.03, 0.06, 0.09, 0.11, 0.15, 0.17, 0.2, 0.245, 0.29, 0.33]
/** The head of the mountain leans, which gives it the famous crook. */
const LEAN = [-0.06, -0.055, -0.04, -0.02, -0.008, 0, 0, 0, 0, 0]
/** Gaps bitten out of each ridge, in the order Hörnli, Zmutt, Lion, Furggen: how far down, and how deep. */
const NOTCHES: readonly (readonly (readonly [t: number, depth: number])[])[] = [
  [[0.23, 0.16], [0.42, 0.1], [0.66, 0.08]],
  [[0.225, 0.14], [0.39, 0.1], [0.57, 0.07]],
  [[0.25, 0.14], [0.48, 0.1]],
  [[0.22, 0.12], [0.37, 0.1], [0.7, 0.06]],
]

const HEIGHT = 1.86
const BASE = 0.3
const SUMMIT = { x: 0.05, z: -0.78 }

const along = (values: readonly number[], t: number) => {
  const i = Math.min(LEVELS.length - 2, Math.max(0, LEVELS.findIndex((level) => level > t) - 1))
  const share = (t - LEVELS[i]) / (LEVELS[i + 1] - LEVELS[i])
  return values[i] + (values[i + 1] - values[i]) * Math.min(1, share)
}

/** Near 1 on the crest of a buttress and 0 down in a gully. */
const rib = (round: number, t: number) => 1 - Math.abs(2 * noise(round * 4.6 + 3, t * 2.4 + round * 0.5, 5) - 1) ** 0.8

/** Climbs across each band of rock and drops back at the ledge above it. */
const terrace = (round: number, y: number) => {
  const height = y * 9 + noise(round * 2.2, y * 2, 8) * 1.6
  return 1 - (height - Math.floor(height))
}

const notch = (ridge: number, t: number) =>
  NOTCHES[ridge % 4].reduce((sum, [at, depth]) => sum + depth * Math.exp(-(((t - at) / 0.022) ** 2)), 0)

/** A point on the rock: t from summit to base, round from 0 to 4 with a ridge at every whole number. */
function surface(t: number, round: number): Vector3 {
  const corners: [number, number][] = [
    [0.05 * t, along(HOERNLI, t)], [along(ZMUTT, t), -0.06 * t], [0, -along(LION, t)], [-along(FURGGEN, t), -0.02 * t],
  ]
  const face = Math.floor(round) % 4
  const u = round - Math.floor(round)
  const [a, b] = [corners[face], corners[(face + 1) % 4]]
  const hollow = 1 - (0.17 + 0.15 * t) * Math.sin(Math.PI * u) ** 0.8
  let x = (a[0] + (b[0] - a[0]) * u) * hollow
  let z = (a[1] + (b[1] - a[1]) * u) * hollow
  const y = (1 - t) * HEIGHT
  // buttresses and gullies run down the faces, ledges run across them
  const reach = Math.min(1, t * 6) * (0.3 + 0.7 * Math.sin(Math.PI * u))
  const crag = (rib(round, t) - 0.45) * 0.2 + (terrace(round, y) - 0.5) * 0.07 + (noise(x * 26 + 40, y * 20, z * 26 + 40) - 0.5) * 0.09
  const bite = notch(face, t) * (1 - u) ** 6 + notch(face + 1, t) * u ** 6
  const swell = 1 + crag * reach - bite
  x = x * swell + along(LEAN, t)
  z *= swell
  return new Vector3(SUMMIT.x + x * HEIGHT, BASE + y, SUMMIT.z + z * HEIGHT)
}

/** Snow lies on ledges, in gullies and on everything gentle; the steep bands between stay bare. */
function cover(normal: Vector3, centre: Vector3, round: number, t: number): Finish {
  const lift = Math.abs(normal.y)
  const drift = noise(centre.x * 8 + 11, centre.y * 6, centre.z * 8 + 11) - 0.5
  const depth = lift * 0.95 + (0.5 - rib(round, t)) * 0.55 + drift * 0.45 + Math.max(0, t - 0.66) * 0.7
  if (depth > 0.37) return F.snow
  if (depth > 0.32) return F.snowShade
  return drift > -0.02 ? F.rock : F.rockDark
}

export function matterhorn(s: Sculptor, high: boolean): void {
  const rows = high ? 44 : 20
  const columns = high ? 76 : 32
  const random = seeded(17)
  // the grid is shaken so the rock never shows its rows, except along the four ridges
  const spots = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: columns }, (_, k) => {
    const onRidge = k % (columns / 4) === 0
    const loose = i > 0 && i < rows
    return {
      t: ((i + (loose ? (random() - 0.5) * 0.7 : 0)) / rows) ** 1.1,
      round: ((k + (loose && !onRidge ? (random() - 0.5) * 0.7 : 0)) / columns) * 4,
    }
  }))
  const grid = spots.map((row) => row.map(({ t, round }) => surface(t, round)))
  const face = (corners: [number, number][]) => {
    const points = corners.map(([i, k]) => grid[i][k % columns])
    const normal = new Vector3().crossVectors(points[1].clone().sub(points[0]), points[2].clone().sub(points[0])).normalize()
    const centre = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(3)
    const [i, k] = corners[0]
    facet(s, points, cover(normal, centre, spots[i][k % columns].round, spots[i][k % columns].t))
  }
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < columns; k++) {
      if (random() > 0.5) {
        face([[i, k], [i, k + 1], [i + 1, k]])
        face([[i, k + 1], [i + 1, k + 1], [i + 1, k]])
      } else {
        face([[i, k], [i, k + 1], [i + 1, k + 1]])
        face([[i, k], [i + 1, k + 1], [i + 1, k]])
      }
    }
  }
  const top = grid[0].reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(columns).add(new Vector3(0, 0.012, 0))
  for (let k = 0; k < columns; k++) facet(s, [grid[0][k], grid[0][(k + 1) % columns], top], F.snow)
}
