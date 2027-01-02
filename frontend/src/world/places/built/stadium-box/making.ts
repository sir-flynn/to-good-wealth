import { smooth } from '../../kit/noise'
import { flat, rect } from '../curves'
import type { Made } from '../kind'
import { bowl } from './bowl'
import { CU, CV, STREET } from './measures'
import { lounge } from './lounge'
import { neighbours, TAKEN } from './neighbours'
import { outside, paintQuarter } from './outside'
import { pitch } from './pitch'
import { roof } from './roof'
import { stageOf } from './stage'

/** Wembley from our box on the halfway line. */
export const made: Made = {
  clears: [{ at: [CU, CV], within: 205 }, { ring: flat(rect(-34, -830, 34, -150)) }, { ring: flat(rect(-600, 209, 600, 234)), of: ['houses', 'trees'] }, ...TAKEN.map((ring) => ({ ring: flat(ring) }))],
  /** The pitch lies under the streets, and the land round the walls is level. */
  ground(u, v, given, was) {
    const street = (was(-178, CV) + was(184, CV) + was(CU, -165) + was(CU, 185)) / 4
    const far = Math.hypot(u - CU, v - CV)
    return street - STREET * smooth(132, 96, far) + (given - street) * smooth(222, 300, far)
  },
  look: { land: { base: ['#6a7048', 0.5], road: '#55555a', pavement: '#a7a39b', kinds: { park: ['#64803c', 0.85], paved: ['#9d9a95', 0.9], parking: ['#6c6a6a', 0.9] } } },
  near: { x: -270, z: -500, span: 540 },
  build(work) {
    const stage = stageOf(work)
    pitch(stage)
    bowl(stage)
    roof(stage)
    lounge(stage)
    outside(stage)
    neighbours(stage)
  },
  paint: paintQuarter,
}
