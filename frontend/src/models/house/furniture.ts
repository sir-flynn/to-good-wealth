import type { Finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import { cushion, lampShade, throwCloth } from './finishes'
import type { Put } from './kit'

/** Which way a seat faces: 1 looks towards the water, -1 towards the hills. */
type Facing = 1 | -1

export function sofa(put: Put, x: number, floor: number, z: number, width: number, facing: Facing = 1, cloth: Finish = P.upholstery): void {
  const depth = 0.36
  const back = facing > 0 ? z - depth / 2 : z + depth / 2
  put([x, x + width], [floor + 0.03, floor + 0.13], [z - depth / 2, z + depth / 2], cloth)
  put([x, x + width], [floor + 0.03, floor + 0.27], [back - 0.045, back + 0.045], cloth)
  for (const side of [x, x + width - 0.08]) put([side, side + 0.08], [floor + 0.03, floor + 0.2], [z - depth / 2, z + depth / 2], cloth)
  for (const at of [x + 0.12, x + width - 0.3]) {
    const from = back + (facing > 0 ? 0.05 : -0.11)
    put([at, at + 0.18], [floor + 0.13, floor + 0.27], [from, from + 0.06], cushion)
  }
}

export function chair(put: Put, x: number, floor: number, z: number, facing: Facing): void {
  const back = z - facing * 0.075
  put([x - 0.075, x + 0.075], [floor + 0.13, floor + 0.165], [z - 0.075, z + 0.075], P.linen, { bevel: 0 })
  put([x - 0.075, x + 0.075], [floor + 0.165, floor + 0.31], [back - 0.012, back + 0.012], P.linen, { bevel: 0 })
  put([x - 0.055, x + 0.055], [floor, floor + 0.13], [z - 0.055, z + 0.055], P.bronze, { bevel: 0 })
}

/** A long table with chairs down both sides. */
export function diningTable(put: Put, x: number, floor: number, z: number, width: number, seats: number): void {
  put([x, x + width], [floor + 0.235, floor + 0.265], [z - 0.19, z + 0.19], P.timberDark)
  for (const end of [x + width * 0.18, x + width * 0.82]) put([end - 0.03, end + 0.03], [floor, floor + 0.235], [z - 0.12, z + 0.12], P.bronze, { bevel: 0 })
  for (let i = 0; i < seats; i++) {
    const at = x + ((i + 0.5) * width) / seats
    chair(put, at, floor, z - 0.27, 1)
    chair(put, at, floor, z + 0.27, -1)
  }
}

export function floorLamp(put: Put, x: number, floor: number, z: number): void {
  put([x - 0.008, x + 0.008], [floor, floor + 0.5], [z - 0.008, z + 0.008], P.bronze, { bevel: 0 })
  put([x - 0.075, x + 0.075], [floor + 0.48, floor + 0.6], [z - 0.075, z + 0.075], lampShade)
}

/** A made bed with its headboard to the hills, a lamp on either side and, close to, a table under each. */
export function bed(put: Put, x: number, floor: number, z: number, width: number, tables: boolean): void {
  const length = 0.72
  const foot = z + length
  put([x - 0.03, x + width + 0.03], [floor, floor + 0.07], [z, foot + 0.02], P.timberDark, { bevel: 0 })
  put([x, x + width], [floor + 0.07, floor + 0.18], [z, foot], P.linen)
  put([x - 0.01, x + width + 0.01], [floor + 0.09, floor + 0.192], [z + length * 0.55, z + length * 0.86], throwCloth)
  for (const side of [0.07, 0.55]) put([x + width * side, x + width * (side + 0.38)], [floor + 0.17, floor + 0.23], [z + 0.03, z + 0.17], cushion)
  put([x - 0.3, x + width + 0.3], [floor, floor + 0.42], [z - 0.05, z], P.timberDark, { bevel: 0 })
  for (const at of [x - 0.17, x + width + 0.17]) {
    if (tables) put([at - 0.08, at + 0.08], [floor + 0.04, floor + 0.13], [z, z + 0.14], P.timberDeck, { bevel: 0 })
    put([at - 0.035, at + 0.035], [floor + 0.16, floor + 0.26], [z + 0.03, z + 0.1], lampShade, { bevel: 0 })
  }
}
