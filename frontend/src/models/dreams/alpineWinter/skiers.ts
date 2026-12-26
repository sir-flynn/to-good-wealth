import type { Matrix4 } from 'three'
import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { jointed } from '../../kit/people/jointed'
import type { Clothes, Pose } from '../../kit/people/jointed'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import * as F from './finishes'
import { ground, PAD, REACHED, RUNS } from './slopes'

const skin = finish('#b98e7c', 0.7)
const suit = (coat: string, legs: string, hat: string): Clothes => ({ coat: finish(coat, 0.7), legs: finish(legs, 0.8), boots: P.bronze, hat: finish(hat, 0.5), skin })
const SUITS = [suit('#a9584f', '#3f3553', '#e6dbe4'), suit('#5b6390', '#e2d4dc', '#53336d'), suit('#c4935c', '#53336d', '#3f3553'), suit('#6f8073', '#3f3553', '#a9584f')]

const carving: Pose = { hips: [0, 0.72, -0.22], chest: [0, 1.08, 0.14], head: [0, 1.36, 0.3], knee: [0.13, 0.46, 0.2], foot: [0.12, 0.08, 0], elbow: [0.32, 0.92, 0.3], hand: [0.36, 0.8, 0.58] }
const waiting: Pose = { hips: [0, 0.92, 0], chest: [0, 1.36, 0.02], head: [0, 1.66, 0.04], knee: [0.12, 0.5, 0.03], foot: [0.13, 0.08, 0], elbow: [0.27, 1.08, 0.04], hand: [0.3, 0.88, 0.24] }

function skier(s: Sculptor, matrix: Matrix4, pose: Pose, clothes: Clothes, high: boolean): void {
  placed(s, matrix, (k) => {
    jointed(k, pose, clothes, high)
    for (const side of [-1, 1]) {
      box(k, [side * 0.13 - 0.05, side * 0.13 + 0.05], [0, 0.04], [-0.75, 0.85], P.bronze)
      box(k, [side * 0.13 - 0.05, side * 0.13 + 0.05], [0, 0.04], [0, 0.22], P.bronze, { matrix: at(0, 0.01, 0.84, 1, { pitch: -0.5 }) })
      const [x, y, z] = pose.hand
      const back = pose === carving ? -0.75 : 0.1
      limb(k, new Vector3(side * x, y + 0.05, z), new Vector3(side * (x + 0.12), pose === carving ? 0.42 : 0.02, z + back), 0.014, 0.012, 4, F.airframe)
    }
  })
}

export function skiers(s: Sculptor, high: boolean): void {
  RUNS.forEach((run, i) => {
    const [t, ahead] = [REACHED[i], 0.03]
    const [[x, z], [nx, nz]] = [run(t), run(t + ahead)]
    const y = ground(x, z)
    const pitch = Math.atan2(y - ground(nx, nz), Math.hypot(nx - x, nz - z))
    // leaning into the turn
    skier(s, at(x, y + 0.002, z, 0.078, { yaw: Math.atan2(nx - x, nz - z), pitch, roll: i % 2 ? -0.22 : 0.22 }), carving, SUITS[i], high)
  })
  // two more by the pad, waiting for the next lift
  const queue = [[-0.42, 0.06, 1.3, 3], [-0.46, 0.2, 1.7, 0]]
  for (const [dx, dz, yaw, suitIndex] of high ? queue : queue.slice(1)) {
    const [x, z] = [PAD.x + dx, PAD.z + dz]
    skier(s, at(x, ground(x, z), z, 0.074, { yaw }), waiting, SUITS[suitIndex], high)
  }
}
