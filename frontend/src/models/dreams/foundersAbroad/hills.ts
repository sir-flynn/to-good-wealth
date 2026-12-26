import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { leaf } from '../../sculpt/organic'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as P from '../../sculpt/palette'
import { brickPale, clayCloth, grass, grassDeep, leafDark, leafLight, litWindow, sageCloth, slateBlue, steel } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { looseFoliage } from '../../kit/plants/loose'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

/** A banana plant: a soft stem and a few great torn leaves that arch over. */
export function banana(s: Sculptor, root: Point, height: number, detail: Detail, random: Random): void {
  const crown = new Vector3(root[0], root[1] + height * 0.5, root[2])
  rod(s, root, crown.toArray(), height * 0.05, P.oliveLeaf, 6)
  const leaves = detail === 'high' ? 9 : 5
  for (let i = 0; i < leaves; i++) {
    const yaw = i * 2.4 + random() * 0.5
    const lift = 0.95 - (i / leaves) * 0.7
    const reach = height * (0.5 + random() * 0.12)
    const bend = crown.clone().add(new Vector3(Math.sin(yaw) * reach * 0.6, lift * reach, Math.cos(yaw) * reach * 0.6))
    const tip = bend.clone().add(new Vector3(Math.sin(yaw) * reach * 0.55, -reach * 0.25, Math.cos(yaw) * reach * 0.55))
    const colour = i % 2 ? leafLight : P.palmLeaf
    leaf(s, crown, bend.clone().lerp(tip, 0.25), height * 0.2, colour)
    leaf(s, crown.clone().lerp(bend, 0.72), tip, height * 0.2, colour)
  }
}

function hillHouse(s: Sculptor, at: Point, yaw: number, roof: number): void {
  placed(s, stand(at, { yaw }), (p) => {
    box(p, [-0.055, 0.055], [-0.03, 0.055], [-0.036, 0.036], roof % 2 ? P.plaster : brickPale)
    extrude(p, pitched(0, 0.046, 0.052, 0.082, 0.005), 'x', [-0.064, 0.064], [clayCloth, steel, slateBlue][roof % 3])
    for (const x of [-0.032, 0.014]) panel(p, [x, x + 0.018], [0.02, 0.04], 0.038, litWindow)
  })
}

const STEP = 0.042

interface Hill {
  centre: PlanPoint
  reach: PlanPoint
  steps: number
}

const HILLS: Hill[] = [
  { centre: [0.12, -1.3], reach: [0.44, 0.42], steps: 7 },
  { centre: [0.9, -1.28], reach: [0.66, 0.43], steps: 12 },
]

const wobble = (angle: number, seed: number) => 1 + 0.07 * Math.sin(angle * 3 + seed) + 0.04 * Math.sin(angle * 5 + seed * 2)
const shrink = (step: number, steps: number) => Math.sqrt(1 - step / steps) * 0.94 + 0.06

/** Height of the ground above the top terrace. */
function ground(x: number, z: number): number {
  return Math.max(0, ...HILLS.map(({ centre, reach, steps }, seed) => {
    const [dx, dz] = [(x - centre[0]) / reach[0], (z - centre[1]) / reach[1]]
    const out = Math.hypot(dx, dz) / wobble(Math.atan2(dz, dx), seed)
    let top = 0
    while (top < steps && shrink(top, steps) > out) top++
    return top * STEP
  }))
}

/** Rwandan hills are farmed in narrow level benches, so these are built up bench by bench, cut off square where the plinth ends. */
function benches(s: Sculptor, base: number, sides: number): void {
  HILLS.forEach(({ centre, reach, steps }, seed) => {
    for (let step = 0; step < steps; step++) {
      const outline = Array.from({ length: sides }, (_, i): PlanPoint => {
        const angle = (i / sides) * Math.PI * 2
        const k = shrink(step, steps) * wobble(angle, seed)
        return [Math.min(1.43, centre[0] + Math.cos(angle) * reach[0] * k), Math.min(-0.85, Math.max(-1.43, centre[1] + Math.sin(angle) * reach[1] * k))]
      })
      prism(s, outline, base + (step ? step * STEP - 0.004 : -0.01), base + (step + 1) * STEP, [grass, leafLight, sageCloth, leafLight][(step + seed) % 4], step % 4 ? grassDeep : brickPale)
    }
  })
}

/** The hills behind the school, with neighbours' houses among the plots. */
export function hills(s: Sculptor, detail: Detail, random: Random, base: number): void {
  const high = detail === 'high'
  benches(s, base, high ? 36 : 16)
  const houses: [x: number, z: number, yaw: number, roof: number][] = [
    [0.58, -0.98, -0.15, 0], [0.84, -0.95, 0.05, 1], [1.16, -1.0, 0.2, 2], [0.14, -1.03, -0.1, 2], [0.72, -1.12, 0, 1], [1.02, -1.13, 0.1, 0], [0.88, -1.3, 0, 2], [0.2, -1.24, 0, 0], [1.28, -1.26, 1.2, 1],
  ]
  for (const [x, z, yaw, roof] of houses.slice(0, high ? 9 : 6)) hillHouse(s, [x, base + ground(x, z), z], yaw, roof)
  const trees = high ? 30 : 10
  for (let i = 0; i < trees; i++) {
    const [x, z] = [-0.12 + random() * 1.48, -1.38 + random() * 0.46]
    if (houses.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 0.085)) continue
    const tall = 0.035 + random() * 0.03
    looseFoliage(s, [x, base + ground(x, z) + tall * 0.75, z], [tall * 0.6, tall, tall * 0.6], high ? 10 : 4, random, leafDark, leafLight)
  }
}
