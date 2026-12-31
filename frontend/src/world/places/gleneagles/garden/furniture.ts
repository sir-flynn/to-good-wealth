import type { Spot } from '../../kit/building/Faces'
import type { Kit, Profile } from '../../kit/building/Kit'
import type { Plan } from '../plan'

/** Its light, and whether it is a globe or a lantern. */
export interface Lamp { u: number; y: number; v: number; round: boolean }

const PAINT = '#12302c'
const WOOD = '#5a4632'
const HOOP = '#f2f0e8'
const LANTERNS = [-112, -98, -84, -70, -56, -42, -31].flatMap((u): Spot[] => [[u, 62.6], [u, 74.6]])
const GLOBES: Spot[] = [[-3, 82.5], [-29, 40], [-29, 57], [6, 92.8], [32, 124], [52, 124], [68, 98.4], [96, 74], [-12.2, 146.8], [-18.6, 166]]
const SEATS: (readonly [u: number, v: number, along: boolean])[] = [[24, 134.8, true], [62, 134.4, true], [4, 135, true], [-20.5, 98, false], [-20.5, 106, false], [82, 133.5, true]]
const HOOPS: Spot[] = [[-32, 96], [-28, 104], [-36, 112], [-6, 100], [2, 108], [8, 118], [-4, 122], [16, 112]]

const post = (y: number, h: number): Profile =>
  [[0.2, y - 0.1], [0.2, y + 0.35], [0.12, y + 0.45], [0.12, y + 0.95], [0.065, y + 1.05], [0.055, y + h - 0.6], [0.12, y + h - 0.5], [0.07, y + h - 0.4]]

/** Lamps along the avenue, on the lawns, at the foot of the steps and beside the door. */
export function lampPosts(k: Kit, at: Plan, steps: { foot: number; low: number }): Lamp[] {
  const lamps: Lamp[] = []
  for (const [u, v] of LANTERNS) {
    const [y, h] = [at(u, v), 4.3]
    k.lathe('iron', u, v, post(y, h), PAINT, 8)
    k.lathe('iron', u, v, [[0.26, y + h + 0.1], [0.25, y + h + 0.15], [0.1, y + h + 0.32], [0.05, y + h + 0.36], [0.06, y + h + 0.42], [0, y + h + 0.52]], PAINT, 6)
    lamps.push({ u, y: y + h - 0.12, v, round: false })
  }
  for (const [u, v] of GLOBES) {
    const [y, h] = [at(u, v), 4.2]
    k.lathe('iron', u, v, post(y, h), PAINT, 8)
    lamps.push({ u, y: y + h - 0.15, v, round: true })
  }
  const { low } = steps
  const v = steps.foot + 0.45
  for (const u of [-17.6, -13.2]) {
    k.lathe('iron', u, v, [[0.14, low + 0.8], [0.06, low + 0.9], [0.06, low + 1.05], [0.11, low + 1.12]], PAINT, 6)
    lamps.push({ u, y: low + 1.3, v, round: true })
  }
  for (const beside of [65, 71]) {
    k.lathe('iron', 2.2, beside, [[0.16, 0.95], [0.06, 1.1], [0.05, 2.9], [0.1, 3]], PAINT, 6)
    lamps.push({ u: 2.2, y: 3.22, v: beside, round: true })
  }
  return lamps
}

/** Benches, and croquet hoops on the lawn. */
export function furniture(k: Kit, at: Plan) {
  for (const [u, v, along] of SEATS) {
    const y = at(u, v)
    /** A box given along the bench and across it. */
    const piece = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, colour: string, skip?: string) => (along
      ? k.box('lead', [u + a0, y0, v + b0], [u + a1, y1, v + b1], colour, skip)
      : k.box('lead', [u + b0, y0, v + a0], [u + b1, y1, v + a1], colour, skip))
    piece(-0.9, 0.9, -0.28, 0.28, y + 0.4, y + 0.46, WOOD, '')
    piece(-0.9, 0.9, -0.3, -0.25, y + 0.5, y + 0.92, WOOD)
    for (const g of [-0.8, 0.8]) piece(g - 0.04, g + 0.04, -0.25, 0.25, y, y + 0.42, '#3b3026')
  }
  for (const [u, v] of HOOPS) {
    const y = at(u, v)
    for (const g of [-0.13, 0.13]) k.box('white', [u + g - 0.012, y, v - 0.012], [u + g + 0.012, y + 0.36, v + 0.012], HOOP)
    k.box('white', [u - 0.14, y + 0.35, v - 0.012], [u + 0.14, y + 0.38, v + 0.012], HOOP)
  }
}
