import { CapsuleGeometry, Matrix4, SphereGeometry, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { iron } from '../finishes'
import { placed, stand } from '../placing/placed'
import { ball, rod } from '../shapes/solids'
import type { Point } from '../shapes/solids'

const SKIN = ['#8d5f50', '#c08f7a', '#6b4740', '#d3a692', '#553734'].map((hex) => finish(hex, 0.8))
const HAIR = ['#2f2233', '#4a3238', '#7a5648', '#281c2c'].map((hex) => finish(hex, 0.9))

export interface Figure {
  at: Point
  height: number
  yaw?: number
  top: Finish
  legs?: Finish
  /** Picks skin and hair, so a crowd is not all the same. */
  kind?: number
  /** Sitting figures have their seat at the given y. */
  sitting?: boolean
  /** Hands forward, for holding, reading or working. */
  reaching?: boolean
}

/** A small stylised person, faceless on purpose. */
export function person(s: Sculptor, detail: Detail, { at, height, yaw = 0, top, legs = iron, kind = 0, sitting = false, reaching = false }: Figure): void {
  const high = detail === 'high'
  const skin = SKIN[kind % SKIN.length]
  const hair = HAIR[kind % HAIR.length]
  const hip = sitting ? 0.06 : 0.46
  placed(s, stand(at, { yaw, scale: height }), (p) => {
    for (const side of [-1, 1]) {
      const x = side * 0.06
      if (sitting) {
        rod(p, [x, hip, 0], [x, hip, 0.24], 0.055, legs, high ? 4 : 3)
        rod(p, [x, hip, 0.23], [x * 1.1, -0.2, 0.27], 0.045, legs, high ? 4 : 3)
      } else rod(p, [x, hip + 0.06, 0], [x * 1.3, 0, 0], 0.05, legs, high ? 4 : 3)
      const shoulder: Point = [side * 0.125, hip + 0.33, 0]
      const hand: Point = reaching ? [side * 0.09, hip + 0.2, 0.24] : [side * 0.17, hip + 0.04, 0.04]
      if (high) {
        rod(p, shoulder, hand, 0.034, top, 4)
        rod(p, hand, [hand[0], hand[1] - 0.03, hand[2] + 0.035], 0.028, skin, 4)
      }
    }
    const torso = new CapsuleGeometry(0.115, 0.2, high ? 2 : 1, high ? 7 : 4)
    p.add(torso, top, new Matrix4().makeScale(1, 1, 0.75).setPosition(0, hip + 0.19, 0))
    ball(p, [0, hip + 0.47, 0.01], [0.088, 0.1, 0.092], high ? 1 : 0, skin)
    // hair is a cap set back on the head, which gives a face without drawing one
    const cap = new SphereGeometry(1, high ? 8 : 5, high ? 3 : 2, 0, Math.PI * 2, 0, 1.7)
    p.add(cap, hair, new Matrix4().makeRotationX(-0.45).scale(new Vector3(0.102, 0.111, 0.107)).setPosition(0, hip + 0.474, 0))
  })
}
