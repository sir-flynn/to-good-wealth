import type { Matrix4 } from 'three'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { jointed } from '../people/jointed'
import type { Pose } from '../people/jointed'
import { placed } from '../placing/placed'

const jacket = finish('#53336d', 0.75)
const skin = finish('#b98e7c', 0.7)

/** Folded forward over the neck, seat clear of the saddle. */
export const overFence: Pose = {
  hips: [0, 1.96, 0.02], chest: [0, 2.24, 0.42], head: [0, 2.46, 0.68], knee: [0.31, 1.5, 0.38], foot: [0.33, 1.08, 0.1],
  elbow: [0.27, 1.94, 0.58], hand: [0.09, 1.76, 0.86],
}

interface Colours {
  coat?: Finish
  hat?: Finish
}

/** A rider with saddle and numnah, in the same metres as the horse beneath. */
export function rider(s: Sculptor, matrix: Matrix4, pose: Pose, high: boolean, { coat = jacket, hat = P.bronze }: Colours = {}): void {
  placed(s, matrix, (r) => {
    box(r, [-0.29, 0.29], [1.32, 1.6], [-0.22, 0.32], P.upholstery, { bevel: 0.05 })
    box(r, [-0.18, 0.18], [1.56, 1.68], [-0.24, 0.28], P.timberDark, { bevel: 0.05 })
    jointed(r, pose, { coat, legs: P.linen, boots: P.bronze, hat, skin }, high)
  })
}
