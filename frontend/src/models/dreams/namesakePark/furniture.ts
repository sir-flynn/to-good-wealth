import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ironwork } from './finishes'

const SWING_TOP = 0.42
const SWING_HALF = 0.36

/** A timber frame of swings, one of them still moving. */
export function swings(s: Sculptor, place: Matrix4, high: boolean): void {
  const at = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(place)
  const sides = high ? 7 : 4
  limb(s, at(-SWING_HALF - 0.03, SWING_TOP, 0), at(SWING_HALF + 0.03, SWING_TOP, 0), 0.014, 0.014, sides, P.timberDeck)
  for (const x of [-SWING_HALF, SWING_HALF]) {
    for (const z of [-0.17, 0.17]) limb(s, at(x, -0.01, z), at(x, SWING_TOP + 0.02, z * -0.06), 0.014, 0.012, sides, P.timberDeck)
    limb(s, at(x, 0.17, -0.1), at(x, 0.17, 0.1), 0.008, 0.008, 5, P.timberDeck)
  }
  for (const [x, angle] of [[-0.22, 0.05], [0, -0.42], [0.22, 0.12]]) {
    const hang = place.clone().multiply(new Matrix4().makeRotationX(angle).setPosition(x, SWING_TOP, 0))
    for (const side of [-0.05, 0.05]) {
      limb(s, new Vector3(side, 0, 0).applyMatrix4(hang), new Vector3(side, -0.32, 0).applyMatrix4(hang), 0.0035, 0.0035, 3, ironwork)
    }
    box(s, [-0.06, 0.06], [-0.332, -0.32], [-0.024, 0.024], P.upholstery, { matrix: hang })
  }
}

/** A slatted bench facing +z before it is placed. */
export function bench(s: Sculptor, place: Matrix4): void {
  const put = (x: Span, y: Span, z: Span, finish: Finish) => box(s, x, y, z, finish, { matrix: place })
  for (const z of [-0.035, -0.008, 0.019]) put([-0.13, 0.13], [0.056, 0.064], [z, z + 0.021], P.timberDeck)
  for (const y of [0.082, 0.108]) put([-0.13, 0.13], [y, y + 0.019], [-0.05, -0.042], P.timberDeck)
  for (const x of [-0.11, 0.1]) {
    put([x, x + 0.01], [0, 0.056], [-0.04, 0.036], ironwork)
    put([x, x + 0.01], [0.05, 0.13], [-0.056, -0.048], ironwork)
  }
}

/** A fluted lamp post with a globe. */
export function lampPost(s: Sculptor, x: number, ground: number, z: number, high: boolean): void {
  const place = new Matrix4().setPosition(x, ground, z)
  const sides = high ? 8 : 4
  revolve(s, [[0.02, -0.01], [0.02, 0.03], [0.008, 0.045], [0.006, 0.34], [0.014, 0.35], [0.014, 0.36]], sides, ironwork, place)
  revolve(s, [[0.012, 0.36], [0.027, 0.38], [0.03, 0.4], [0.022, 0.422], [0.001, 0.432]], sides, P.bulb, place)
}
