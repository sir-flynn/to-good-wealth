import { Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import { boulder } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { boardwalk, openGate, walkers } from './ancientForest/boardwalk'
import { conifer } from './ancientForest/conifer'
import { elk } from './ancientForest/elk'
import { creek, fern, forestFloor, moss, mossDeep, mossPale, needlePale } from './ancientForest/finishes'
import { maple } from './ancientForest/maple'
import { nurseLog } from './ancientForest/nurseLog'
import { ground } from '../kit/ground/ground'
import { place } from '../kit/placing/place'
import { placed } from '../kit/placing/placed'
import { lumpyFoliage } from '../kit/plants/lumpy'
import { tuft } from '../kit/plants/tuft'
import { signedNoise } from '../sculpt/noise'

const GROUND = 0.115
const WATER = 0.084
const WALK: [number, number][] = [[-0.62, 1.36], [-0.5, 0.95], [0.0, 0.55], [0.42, 0.12], [0.34, -0.42], [0.62, -0.9], [1.02, -1.34]]
const GIANTS = [
  { x: -0.36, z: -0.42, height: 1.96, girth: 0.165, crown: 0.46, spread: 0.5, boughs: 50 },
  { x: -1.03, z: -0.98, height: 1.76, girth: 0.115, crown: 0.44, spread: 0.4, boughs: 38 },
  { x: 0.1, z: -1.08, height: 1.88, girth: 0.125, crown: 0.46, spread: 0.36, boughs: 38 },
  { x: 1.08, z: -0.42, height: 1.68, girth: 0.11, crown: 0.46, spread: 0.36, boughs: 36 },
]

/** Low bushes: place and size. */
const THICKETS: [x: number, z: number, size: number][] = [[-0.72, -1.2, 0.12], [-1.28, -0.62, 0.1], [0.62, -0.3, 0.09], [0.46, -1.26, 0.11], [1.3, -0.02, 0.1], [-0.7, -0.8, 0.09], [-1.3, 0.86, 0.08], [0.22, 0.98, 0.07]]

const creekAt = (x: number) => 0.62 - 0.42 * x + 0.09 * Math.sin(x * 4)
const wet = (x: number, z: number) => Math.max(0, 1 - Math.abs(z - creekAt(x)) / 0.17)
const clearOf = (x: number, z: number, reach: number) => WALK.slice(1).every(([bx, bz], i) => {
  const [ax, az] = WALK[i]
  const [dx, dz] = [bx - ax, bz - az]
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - ax - dx * t, z - az - dz * t) > reach
})

/** The Hoh rainforest: buttressed giants, maples hung with moss, a nurse log, and a boardwalk whose gate stands open. */
export const buildAncientForest: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(1000)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  const cells = high ? 27 : 12
  const height = (x: number, z: number) => {
    const rim = Math.min(1, (1.42 - Math.max(Math.abs(x), Math.abs(z))) * 9)
    return GROUND + rim * (0.014 * signedNoise(x * 2.4, z * 2.4) + 0.006 * signedNoise(x * 6, z * 6, 4)) - 0.055 * wet(x, z) ** 0.6 * rim - 0.006
  }
  box(solid, [-1.42, 1.42], [0.06, WATER - 0.008], [-1.42, 1.42], forestFloor)
  box(solid, [-1.31, 1.31], [0.06, WATER], [-1.31, 1.31], creek)
  ground(solid, [-1.42, 1.42], [-1.42, 1.42], [cells, cells], height, (x, _y, z) => {
    if (wet(x, z) > 0.5) return forestFloor
    const patch = signedNoise(x * 2.8, z * 2.8, 9)
    return patch > 0.25 ? mossPale : patch > -0.15 ? moss : patch > -0.45 ? mossDeep : forestFloor
  })

  for (const { x, z, boughs, ...shape } of GIANTS) conifer(solid, { ...shape, root: new Vector3(x, height(x, z), z), boughs: high ? boughs : Math.round(boughs * 0.42) }, high, random)
  maple(solid, new Vector3(0.88, height(0.88, 0.56), 0.56), 0.94, -1.85, high, random)
  maple(solid, new Vector3(-0.98, height(-0.98, 0.4), 0.4), 0.8, 1.5, high, random)
  nurseLog(solid, new Vector3(0.28, 0.165, 1.12), new Vector3(1.22, 0.15, 0.96), 0.075, high, random)

  const along = boardwalk(solid, WALK, GROUND, high)
  walkers(solid, along)
  placed(solid, place(-0.585, GROUND, 1.24, 0.28), openGate)
  placed(solid, place(-1.0, height(-1.0, -0.22), -0.22, 1.9, 1.05), (s) => elk(s, high))

  for (let i = 0; i < (high ? 11 : 6); i++) {
    const x = -1.25 + i * (high ? 0.25 : 0.46)
    const z = creekAt(x) + (random() - 0.5) * 0.22
    if (clearOf(x, z, 0.14)) boulder(solid, new Vector3(x, GROUND - 0.015, z), new Vector3(0.05, 0.035, 0.04).multiplyScalar(0.7 + random() * 0.8), 1, i % 3 ? P.granite : mossDeep, random)
  }
  // salal and huckleberry in the hollows between the trees
  for (const [x, z, size] of high ? THICKETS : THICKETS.slice(0, 3)) lumpyFoliage(solid, new Vector3(x, height(x, z) + size * 0.25, z), new Vector3(size, size * 0.7, size), false, high ? 30 : 0, needlePale, random, 0.055)
  const ferns = high ? 86 : 24
  for (let i = 0; i < ferns; i++) {
    const [x, z] = [(random() * 2 - 1) * 1.34, (random() * 2 - 1) * 1.34]
    if (wet(x, z) > 0.25 || !clearOf(x, z, 0.15)) continue
    tuft(solid, new Vector3(x, height(x, z) - 0.004, z), 0.075 + 0.05 * random(), high ? 9 : 6, 0.85, 0.021, i % 4 ? fern : mossDeep, random)
  }
}
