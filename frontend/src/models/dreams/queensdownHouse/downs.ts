import { MathUtils, Vector3 } from 'three'
import { blend, surface } from '../../kit/shapes/surface'
import { terrain } from '../../kit/ground/terrain'
import { sprayFoliage } from '../../kit/plants/sprays'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { signedNoise } from '../../sculpt/noise'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import { offset, smooth } from '../../sculpt/ribbon'
import type { Sculptor } from '../../sculpt/Sculptor'
import { beech } from './beeches'
import * as F from './finishes'
import { GROUND, lie } from './plan'

/** Half the width of the ground inside the plinth's rim. */
const HALF = 1.43

/** A strip laid over the lie of the land along a line, seen from above. */
export function drape(s: Sculptor, line: readonly PlanPoint[], from: number, to: number, raise: number, finish: Finish, across = 3): void {
  const [a, b] = [offset(line, from), offset(line, to)]
  surface(s, line.length - 1, across, (u, v) => {
    const at = u * (line.length - 1)
    const i = Math.min(line.length - 2, Math.floor(at))
    const mix = (p: readonly PlanPoint[], k: 0 | 1) => p[i][k] + (p[i + 1][k] - p[i][k]) * (at - i)
    const x = mix(a, 0) + (mix(b, 0) - mix(a, 0)) * v
    const z = mix(a, 1) + (mix(b, 1) - mix(a, 1)) * v
    const [px, pz] = [MathUtils.clamp(x, -HALF, HALF), MathUtils.clamp(z, -HALF, HALF)]
    return new Vector3(px, lie(px, pz) + raise, pz)
  }, finish, { flip: true })
}

/** The bare chalk track: in from the road, round to a sweep of gravel at the front door, with a branch over the hill. */
function track(s: Sculptor, high: boolean): void {
  const corners = high ? 5 : 2
  const round = (cx: number, cz: number, from: number) => Array.from({ length: corners + 1 }, (_, i): PlanPoint => {
    const a = from + (i / corners) * (Math.PI / 2)
    return [cx + Math.cos(a) * 0.13, cz + Math.sin(a) * 0.13]
  })
  const quarter = Math.PI / 2
  prism(s, [...round(0.1, -1.09, 0), ...round(-0.72, -1.09, quarter), ...round(-0.72, -1.2, quarter * 2), ...round(0.1, -1.2, quarter * 3)], GROUND - 0.04, GROUND + 0.0125, F.gravel)

  const steps = high ? 30 : 14
  const drive = smooth([[1.43, -0.18], [1.32, -0.19], [1.08, -0.31], [0.86, -0.62], [0.72, -0.96], [0.46, -1.15], [0.1, -1.2]], steps)
  const hill = smooth([[0.9, -0.56], [0.88, -0.82], [0.84, -1.04], [0.75, -1.24], [0.72, -1.43]], high ? 20 : 8)
  // the coarser the ground, the further a strip must stand clear of it
  drape(s, drive, -0.062, 0.062, high ? 0.009 : 0.015, F.chalkTrack, 2)
  drape(s, hill, -0.048, 0.048, high ? 0.0075 : 0.0125, F.chalkTrack, 2)
  if (high) drape(s, drive.slice(0, 23), -0.01, 0.01, 0.0115, F.downland, 1)
}

/** Rolling chalk grassland on its dark plinth, the white showing at the cut edge, and a clump of beeches on the brow. */
export function downs(s: Sculptor, high: boolean, random: Random): void {
  box(s, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  const turf = (x: number, z: number) => {
    const patch = signedNoise(x * 3.1 + 7, z * 3.1) + 0.5 * signedNoise(x * 9, z * 9 + 3)
    return patch > 0 ? blend(F.downland, F.downlandDry, patch * 1.1) : blend(F.downland, F.downlandDeep, -patch * 1.3)
  }
  terrain(s, lie, { half: HALF, cells: high ? 28 : 16, foot: 0.06, side: F.chalk, finish: turf })
  track(s, high)

  const clump: [number, number, number][] = [
    [1.1, -1.08, 0.66], [1.27, -0.9, 0.52], [0.97, -0.88, 0.5], [1.26, -1.24, 0.56], [0.96, -1.26, 0.52],
  ]
  for (const [i, [x, z, height]] of clump.entries()) {
    beech(s, new Vector3(x, lie(x, z), z), height, height * 0.32, high ? 56 : 0, i % 2 ? F.beechGold : F.beech, high, random)
  }
  beech(s, new Vector3(-1.17, lie(-1.17, -1.17), -1.17), 1.16, 0.25, high ? 90 : 0, F.copperBeech, high, random)
  // hawthorns the sheep have left alone
  for (const [x, z, size] of [[-1.24, 1.32, 0.07], [-1.1, 1.36, 0.045], [1.2, 1.12, 0.075], [1.32, 1.22, 0.05], [0.98, 0.16, 0.06]]) {
    sprayFoliage(s, new Vector3(x, lie(x, z) + size * 0.5, z), new Vector3(size, size * 0.8, size), high ? 44 : 12, high ? 1 : 0, F.hawthorn, random)
  }
}
