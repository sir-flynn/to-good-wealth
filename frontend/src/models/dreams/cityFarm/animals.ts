import type { Detail } from '../../materials/solid'
import type { Finish } from '../../sculpt/finish'
import { finish } from '../../sculpt/finish'
import { linen } from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, iron, ochreCloth, slateBlue } from '../../kit/finishes'
import { placed, stand } from '../../kit/placing/placed'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const horn = finish('#8f7d84', 0.7)
const black = finish('#33283a', 0.85)
const tan = finish('#a8755c', 0.85)
const cream = finish('#e3d6d6', 0.9)

export interface GoatLook {
  /** Bagot goats are black to the shoulder and white behind, golden Guernseys are one colour. */
  front: Finish
  back: Finish
  coat?: boolean
  kid?: boolean
}

export const BAGOT: GoatLook = { front: black, back: cream }
export const GUERNSEY: GoatLook = { front: tan, back: tan }

/** A goat standing on y = 0 and looking along +z. `graze` lowers its head. */
export function goat(s: Sculptor, detail: Detail, at: Point, yaw: number, look: GoatLook, graze = false): void {
  const high = detail === 'high'
  const small = high ? 1 : 0
  const sides = high ? 5 : 3
  placed(s, stand(at, { yaw, scale: look.kid ? 0.62 : 1 }), (p) => {
    ball(p, [0, 0.098, -0.022], [0.034, 0.036, 0.062], 1, look.back)
    ball(p, [0, 0.102, 0.026], [0.031, 0.036, 0.036], small, look.front)
    for (const x of [-0.019, 0.019]) {
      for (const [z, colour] of [[-0.06, look.back], [0.036, look.front]] as const) {
        if (!high) {
          rod(p, [x, 0.085, z], [x, 0, z], 0.008, colour, sides)
          continue
        }
        rod(p, [x, 0.085, z], [x, 0.04, z - 0.004], 0.0095, colour, sides)
        rod(p, [x, 0.042, z - 0.004], [x, 0.008, z], 0.006, colour, sides)
        drum(p, [x, 0, z + 0.001], 0.008, 0.007, 0.009, 5, black)
      }
    }
    const head: Point = graze ? [0, 0.052, 0.108] : [0, 0.17, 0.078]
    rod(p, [0, 0.112, 0.04], [0, head[1] - 0.004, head[2] - 0.012], 0.016, look.front, 6)
    const nose: Point = graze ? [0, head[1] - 0.02, head[2] + 0.013] : [0, head[1] - 0.01, head[2] + 0.021]
    ball(p, head, [0.0165, 0.019, 0.022], small, look.front)
    ball(p, nose, [0.0125, 0.0125, 0.018], small, look.front)
    rod(p, [0, nose[1] - 0.008, nose[2] - 0.004], [0, nose[1] - 0.032, nose[2] - 0.008], 0.0045, look.back, 4)
    for (const side of [-1, 1]) {
      ball(p, [side * 0.027, head[1] + 0.002, head[2] - 0.006], [0.014, 0.005, 0.007], 0, look.front)
      if (look.kid) continue
      // horns sweep up, back and out
      const sweep: Point[] = [[0.008, 0.014, -0.002], [0.013, 0.036, -0.014], [0.021, 0.047, -0.036], [0.031, 0.043, -0.058]]
      for (let i = 0; i < 3; i++) {
        const [from, to] = [sweep[i], sweep[i + 1]].map(([x, y, z]): Point => [side * x, head[1] + y, head[2] + z])
        rod(p, from, to, 0.0055 - i * 0.0013, horn, sides)
      }
    }
    rod(p, [0, 0.116, -0.078], [0, 0.14, -0.092], 0.006, look.back, 4)
    if (look.coat && high) {
      ball(p, [0, 0.104, -0.016], [0.039, 0.038, 0.058], 1, slateBlue)
      rod(p, [0, 0.14, -0.05], [0, 0.14, 0.02], 0.004, clayCloth, 4)
    }
  })
}

export function hen(s: Sculptor, detail: Detail, at: Point, yaw: number, pecking: boolean, feathers: Finish): void {
  const small = detail === 'high' ? 1 : 0
  placed(s, stand(at, { yaw }), (p) => {
    ball(p, [0, 0.026, 0], [0.014, 0.015, 0.02], small, feathers)
    ball(p, [0, 0.038, -0.02], [0.004, 0.014, 0.01], 0, feathers)
    const head: Point = pecking ? [0, 0.018, 0.028] : [0, 0.049, 0.017]
    rod(p, [0, 0.03, 0.01], head, 0.007, feathers, 5)
    ball(p, head, 0.0085, small, feathers)
    ball(p, [head[0], head[1] + 0.009, head[2]], [0.002, 0.005, 0.006], 0, clayCloth)
    ball(p, [head[0], head[1] - 0.001, head[2] + 0.01], [0.003, 0.002, 0.005], 0, ochreCloth)
    for (const x of [-0.006, 0.006]) rod(p, [x, 0.014, 0], [x, 0, 0.002], 0.0018, ochreCloth, 3)
  })
}

export const HEN_COLOURS = [tan, linen, iron, ochreCloth]
