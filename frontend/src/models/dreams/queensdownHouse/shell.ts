import { Vector3 } from 'three'
import { facing, placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import type { Span } from '../../sculpt/box'
import type { Sculptor } from '../../sculpt/Sculptor'
import { casement } from './casement'
import * as F from './finishes'
import { EAVES, GROUND, LEFT, LOWER, MIDDLE, RANGE, RIGHT, UPPER, WING } from './plan'
import { roofs } from './roof'

const PLINTH = GROUND + 0.045
const FOOT = GROUND - 0.05

interface Stack {
  x: Span
  z: Span
  foot: number
  top: number
  pots: number
}

/** A tall brick chimney, stepped out under its pots. */
function chimney(s: Sculptor, { x, z, foot, top, pots }: Stack, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  const ring = (by: number, y: Span, finish = F.softBrick) => put([x[0] - by, x[1] + by], y, [z[0] - by, z[1] + by], finish, { bevel: 0 })
  ring(0, [foot, top - 0.05])
  ring(0.006, [top - 0.05, top - 0.034], F.paleBrick)
  ring(0.013, [top - 0.034, top - 0.012])
  ring(0.006, [top - 0.012, top], F.paleBrick)
  const [cx, cz] = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2]
  const deep = z[1] - z[0] > x[1] - x[0]
  for (let i = 0; i < pots; i++) {
    const along = (i - (pots - 1) / 2) * 0.04
    turned(s, high ? [[0.015, top - 0.002], [0.012, top + 0.03], [0.0155, top + 0.036], [0.0155, top + 0.042], [0.009, top + 0.042]] : [[0.015, top - 0.002], [0.013, top + 0.042], [0.001, top + 0.042]], new Vector3(cx + (deep ? 0 : along), 0, cz + (deep ? along : 0)), high ? 8 : 5, F.pot)
  }
}

/** The breast outside a gable wall, drawn in over two shoulders of tile. */
function breast(s: Sculptor, wall: number, out: 1 | -1, z: number, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  const reach = (by: number): Span => [Math.min(wall - out * 0.03, wall + out * by), Math.max(wall - out * 0.03, wall + out * by)]
  put(reach(0.07), [FOOT, 0.34], [z - 0.12, z + 0.12], F.softBrick)
  for (let i = 0; i < 4; i++) put(reach(0.07 - i * 0.001), [0.34 + i * 0.016, 0.356 + i * 0.016], [z - 0.112 + i * 0.012, z + 0.112 - i * 0.012], i % 2 ? F.softBrick : F.paleBrick)
  chimney(s, { x: reach(0.066), z: [z - 0.066, z + 0.066], foot: 0.4, top: 1.25, pots: 3 }, high)
}

/** Walls, roofs and chimneys, with the windows of the two ends. */
export function shell(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  const block = (x: Span, z: Span) => {
    put([x[0] - 0.006, x[1] + 0.006], [FOOT, PLINTH], [z[0] - 0.006, z[1] + 0.006], F.softBrick)
    put(x, [PLINTH - 0.01, EAVES], z, F.render)
  }
  for (const side of [-1, 1]) block([MIDDLE + side * WING.offset - WING.half, MIDDLE + side * WING.offset + WING.half], [WING.back, WING.front])
  block([MIDDLE - WING.offset, MIDDLE + WING.offset], [RANGE.back, RANGE.front])
  roofs(s, high)

  breast(s, LEFT, -1, -0.62, high)
  chimney(s, { x: [MIDDLE - 0.21, MIDDLE - 0.09], z: [-0.745, -0.675], foot: EAVES + 0.2, top: 1.22, pots: 3 }, high)
  chimney(s, { x: [MIDDLE + 0.36, MIDDLE + 0.43], z: [-0.8, -0.66], foot: EAVES + 0.2, top: 1.25, pots: 3 }, high)

  const left = facing(LEFT, 0, -Math.PI / 2)
  for (const z of [-0.87, -0.36]) for (const floor of [LOWER, UPPER]) casement(s, left, { x: z, ...floor, width: 0.11, lights: 2 }, high)
  const right = facing(RIGHT, 0, Math.PI / 2)
  casement(s, right, { x: 0.84, ...LOWER, width: 0.14, lights: 3 }, high)
  for (const z of [-0.84, -0.42]) casement(s, right, { x: -z, ...UPPER, width: 0.14, lights: 3 }, high)
}
