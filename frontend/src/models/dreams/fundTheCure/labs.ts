import { Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { glazing } from '../../sculpt/wall'
import { mauveCloth, paper, sageCloth, slateBlue, steel } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { placed, stand } from '../../kit/placing/placed'
import { ball, drum, rod } from '../../kit/shapes/solids'

const labWall = finish('#cdb9b4', 0.8, { glow: 0.55 })
const labFloor = finish('#b9a6b6', 0.5, { glow: 0.35 })
const ceiling = finish('#e6d6d2', 0.8, { glow: 1.1 })
const flask = [finish('#b98a6a', 0.3, { glow: 0.9 }), finish('#8f7fb4', 0.3, { glow: 0.9 }), finish('#8ea08c', 0.3, { glow: 0.9 })]

export const GROUND = 0.12
const FLOOR = 0.2
const SERVICE = 0.055
export const STOREY = FLOOR + SERVICE
export const ROOF = GROUND + STOREY * 3

/** One laboratory block seen in plan, its corners running from the back outside corner round to the front outside corner. */
export interface Block {
  outer: readonly [back: PlanPoint, front: PlanPoint]
  inner: readonly [back: PlanPoint, front: PlanPoint]
  showsFront: boolean
  showsBack: boolean
}

/** Who is at the glass on each floor: across, back from the front, and which way they face. */
const SCIENTISTS = [[[-0.1, 0.11, -1.4], [0.09, 0.2, 1.5]], [[0.04, 0.08, 0.2]], [[0.09, 0.12, 1.5], [-0.09, 0.2, -1.6]]]

const mix = (a: PlanPoint, b: PlanPoint, t: number): PlanPoint => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** A bench with its shelf, glassware and a microscope, running along z. */
function bench(s: Sculptor, length: number, seed: number, stocked: boolean): void {
  const half = length / 2
  box(s, [-0.03, 0.03], [0.058, 0.066], [-half, half], paper)
  box(s, [-0.026, 0.026], [0, 0.058], [-half + 0.01, half - 0.01], steel)
  box(s, [-0.008, 0.008], [0.11, 0.116], [-half, half], paper)
  if (!stocked) return
  const items = Math.floor(length / 0.1)
  for (let i = 0; i < items; i++) {
    const z = -half + 0.03 + i * (length / items)
    const side = i % 2 ? 0.016 : -0.016
    drum(s, [side, 0.066, z], 0.009, 0.004, 0.022, 5, flask[(i + seed) % 3])
    if (i % 3 === 0) box(s, [-0.006, 0.006], [0.116, 0.134], [z - 0.012, z + 0.012], [slateBlue, sageCloth, mauveCloth][(i + seed) % 3])
  }
}

function microscope(s: Sculptor): void {
  box(s, [-0.012, 0.012], [0, 0.005], [-0.018, 0.018], P.bronze)
  box(s, [-0.005, 0.005], [0, 0.036], [-0.018, -0.009], P.linen)
  rod(s, [0, 0.014, 0.004], [0, 0.036, 0.004], 0.006, P.bronze)
  rod(s, [0, 0.034, 0.002], [0, 0.05, 0.02], 0.005, P.linen)
}

export function labBlock(solid: Sculptor, glass: Sculptor, detail: Detail, block: Block, seed: number): void {
  const high = detail === 'high'
  const { outer: [a, b], inner: [d, c], showsFront, showsBack } = block
  const outline = [a, b, c, d]
  const centre = mix(mix(a, c, 0.5), mix(b, d, 0.5), 0.5)
  const inset = (k: number) => outline.map((p) => mix(centre, p, k))
  prism(solid, inset(1.01), GROUND - 0.03, GROUND, P.paleStone)
  for (let floor = 0; floor < 3; floor++) {
    const y = GROUND + floor * STOREY
    prism(solid, inset(0.985), y, y + 0.006, labFloor)
    if (high) prism(solid, inset(0.97), y + FLOOR - 0.006, y + FLOOR, ceiling)
    // the service floor above every laboratory, behind a steel band
    prism(solid, inset(1.012), y + FLOOR, y + STOREY, steel)
    if (high) prism(solid, inset(1.018), y + FLOOR + 0.024, y + FLOOR + 0.03, P.bronze)
    const bays = high ? 5 : 1
    glazing(solid, glass, a, b, [y, y + FLOOR], bays, 0.007)
    glazing(solid, glass, d, c, [y, y + FLOOR], bays, 0.007)
    if (showsFront) glazing(solid, glass, b, c, [y, y + FLOOR], high ? 5 : 2, 0.007)
    if (showsBack) glazing(solid, glass, a, d, [y, y + FLOOR], high ? 5 : 2, 0.007)

    // offices down the middle, benches on both sides
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1])
    placed(solid, stand([centre[0], y + 0.006, centre[1]], { yaw }), (p) => {
      box(p, [-0.05, 0.05], [0, FLOOR - 0.012], [-length / 2 + 0.04, length / 2 - (showsFront ? 0.2 : 0.04)], labWall)
      if (high || showsFront) for (const x of [-0.17, 0.17]) placed(p, stand([x, 0, 0.02]), (q) => bench(q, length - 0.14, seed + floor, high && showsFront))
      if (showsFront) {
        if (high) for (const x of [-0.17, 0.17]) placed(p, stand([x, 0.066, length / 2 - 0.09], { yaw: 0.6 }), microscope)
        for (const [i, [x, back, turn]] of SCIENTISTS[floor].slice(0, high ? 2 : 1).entries()) {
          person(p, detail, { at: [x, 0, length / 2 - back], height: 0.135, yaw: turn, top: paper, legs: slateBlue, kind: seed + floor * 2 + i, reaching: true })
        }
      }
    })
  }
  // a thin roof reaching past the glass, with rooflights
  prism(solid, inset(1.09), ROOF, ROOF + 0.022, P.plaster)
  prism(solid, inset(1.02), ROOF + 0.02, ROOF + 0.027, P.terraceStone)
  placed(solid, stand([centre[0], ROOF + 0.025, centre[1]], { yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }), (p) => {
    box(p, [-0.07, 0.07], [0, 0.03], [-0.2, 0.2], P.plaster)
    for (const z of [-0.1, 0.1]) box(p, [-0.055, 0.055], [0.03, 0.034], [z - 0.085, z + 0.085], P.warmCeiling)
  })
}

/** Air handling kept out of the laboratories: a steel tower on their flank, vented through a louvred cowl. */
export function plantTower(s: Sculptor, detail: Detail, at: PlanPoint, side: number, yaw: number): void {
  const high = detail === 'high'
  placed(s, stand([at[0], 0.09, at[1]], { yaw }), (p) => {
    const top = 1.02
    box(p, [-0.11, 0.11], [0, top], [-0.14, 0.14], steel, { bevel: high ? 0.03 : 0 })
    const seams = high ? 6 : 3
    for (let i = 1; i < seams; i++) box(p, [-0.111, 0.111], [(i * top) / seams - 0.002, (i * top) / seams + 0.002], [-0.112, 0.112], mauveCloth)
    // open landings of the escape stair, cut out of the outer face
    for (let i = 0; i < 3; i++) {
      const y = 0.12 + i * STOREY
      box(p, [side * 0.111 - 0.004, side * 0.111 + 0.004], [y, y + 0.13], [0.01, 0.1], P.bronze)
      box(p, [side * 0.12 - 0.012, side * 0.12 + 0.012], [y, y + 0.03], [0.005, 0.105], steel)
      if (high) ball(p, [side * 0.118, y + 0.115, 0.055], 0.008, 0, P.bulb)
    }
    const slats = high ? 7 : 3
    box(p, [-0.075, 0.075], [top - 0.02, top + 0.15], [-0.1, 0.1], P.bronze)
    for (let i = 0; i < slats; i++) {
      const z = -0.095 + (i * 0.19) / (slats - 1)
      for (const x of [-1, 1]) box(p, [-0.003, 0.003], [0, 0.17], [z - 0.004, z + 0.004], steel, { matrix: new Matrix4().makeRotationZ(-x * 0.16).setPosition(x * 0.082, top - 0.01, 0) })
    }
    box(p, [-0.12, 0.12], [top + 0.15, top + 0.163], [-0.115, 0.115], P.plaster)
  })
}
