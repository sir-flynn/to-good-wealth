import { Euler, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import { boulder } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { ground } from '../kit/ground/ground'
import { place } from '../kit/placing/place'
import { placed } from '../kit/placing/placed'
import { tuft } from '../kit/plants/tuft'
import { tube } from '../kit/shapes/tube'
import { turned } from '../kit/turned/crisp'
import { signedNoise } from '../sculpt/noise'
import { umbrellaThorn } from './photoSafari/acacia'
import { elephant, giraffe, leopard } from './photoSafari/animals'
import { campfire, tent } from './photoSafari/camp'
import { savanna, savannaDry, savannaGreen, straw, thornBark, thornLeaf } from './photoSafari/finishes'
import { leafPad } from './photoSafari/leafPad'
import { safariVehicle } from './photoSafari/vehicle'

const GROUND = 0.09
const TREE = new Vector3(-0.2, GROUND, -0.6)
const BOUGH = { from: new Vector3(-0.19, 0.6, -0.59), middle: new Vector3(0.12, 0.73, -0.36), to: new Vector3(0.44, 0.79, -0.1) }
const POOL = { x: 0.98, z: 0.14, r: 0.3 }
const KOPJE: [x: number, y: number, z: number, sx: number, sy: number, sz: number][] = [
  [1.02, 0.18, -1.08, 0.3, 0.27, 0.26], [0.72, 0.13, -1.2, 0.2, 0.17, 0.17], [1.24, 0.14, -0.82, 0.16, 0.15, 0.17], [0.98, 0.42, -1.12, 0.17, 0.13, 0.15], [0.74, 0.1, -0.96, 0.11, 0.08, 0.1],
]
/** Places kept clear of long grass: tent, fire, vehicle and water. */
const CLEAR: [x: number, z: number, r: number][] = [[-0.9, 0.68, 0.52], [-0.2, 1.02, 0.26], [0.55, 0.86, 0.4], [POOL.x, POOL.z, 0.36], [0.95, -1.05, 0.36]]

/** The Serengeti after the rains: an umbrella thorn with a leopard in it, six friends and one long lens below, a good tent behind. */
export const buildPhotoSafari: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(233)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.06, GROUND - 0.014], [-1.42, 1.42], savanna)
  const cells = high ? 26 : 11
  ground(solid, [-1.42, 1.42], [-1.42, 1.42], [cells, cells], (x, z) => GROUND - 0.005 + 0.009 * signedNoise(x * 2.6, z * 2.6), (x, _y, z) => {
    const wet = Math.hypot(x - POOL.x, z - POOL.z) < 0.5
    return wet || signedNoise(x * 1.9, z * 1.9, 2) > 0.3 ? savannaGreen : signedNoise(x * 3, z * 3, 6) > 0 ? savannaDry : savanna
  })

  // the waterhole, with its trodden rim
  const pool = place(POOL.x, GROUND, POOL.z, 0.5, new Vector3(1.2, 1, 0.85))
  turned(solid, [[POOL.r * 1.14, -0.012], [POOL.r * 1.05, 0.012], [POOL.r * 0.97, 0.009]], high ? 28 : 14, P.sandstone, { matrix: pool, smooth: true })
  turned(solid, [[POOL.r, 0.0085], [0, 0.0085]], high ? 28 : 14, P.poolWater, { matrix: pool })

  umbrellaThorn(solid, TREE, 1.38, 0.72, high, random)
  const { from, middle, to } = BOUGH
  tube(solid, [[from.x, from.y, from.z, 0.034], [middle.x, middle.y, middle.z, 0.026], [to.x, to.y, to.z, 0.015], [to.x + 0.14, to.y + 0.1, to.z + 0.12, 0.005]], high ? 12 : 7, high ? 8 : 5, thornBark)
  leafPad(solid, new Vector3(to.x + 0.15, to.y + 0.13, to.z + 0.13), 0.13, 0.05, high ? 40 : 8, thornLeaf, random)
  const lie = middle.clone().lerp(to, 0.35)
  const run = to.clone().sub(middle)
  const pitch = -Math.atan2(run.y, Math.hypot(run.x, run.z))
  placed(solid, place(lie.x, lie.y + 0.008, lie.z, new Euler(pitch, Math.atan2(run.x, run.z), 0, 'YXZ'), 1.35), (s) => leopard(s, high, random))

  placed(solid, place(0.74, GROUND - 0.002, -0.42, 0.5), (s) => elephant(s, high))
  placed(solid, place(-1.2, GROUND - 0.002, -0.3, 1.32, 1.08), (s) => giraffe(s, high, random))
  umbrellaThorn(solid, new Vector3(-0.72, GROUND, -0.42), 0.78, 0.23, false, random)

  const drive = place(0.58, GROUND, 0.84, -1.98, 1.02)
  const screen = new Sculptor()
  placed(solid, drive, (s) => safariVehicle(s, screen, high))
  glass.append(screen, drive)
  placed(solid, place(-0.92, GROUND - 0.006, 0.7, 0.42), (s) => tent(s, high))
  placed(solid, place(-0.2, GROUND, 1.04), (s) => campfire(s, high, random))

  for (const [x, y, z, sx, sy, sz] of KOPJE) boulder(solid, new Vector3(x, y, z), new Vector3(sx, sy, sz), high ? 2 : 1, P.granite, random)
  const tufts = high ? 210 : 14
  for (let i = 0; i < tufts; i++) {
    const [x, z] = [(random() * 2 - 1) * 1.36, (random() * 2 - 1) * 1.36]
    if (CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue
    tuft(solid, new Vector3(x, GROUND - 0.006, z), 0.05 + 0.045 * random(), high ? 6 : 3, 0.4, 0.012, signedNoise(x * 1.9, z * 1.9, 2) > 0.2 ? thornLeaf : straw, random)
  }
}
