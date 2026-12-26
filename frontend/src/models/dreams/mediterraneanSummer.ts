import { Matrix4 } from 'three'
import type { Detail } from '../materials/solid'
import { finish, PATTERN } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import { seeded } from '../sculpt/random'
import type { Random } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { sea } from '../kit/ground/sea'
import type { HeightMap } from '../kit/ground/sea'
import { church } from './mediterraneanSummer/church'
import { CHURCH, hillside } from './mediterraneanSummer/hillside'
import { house, shutter, tile } from './mediterraneanSummer/house'
import type { HouseSpec } from './mediterraneanSummer/house'
import { berth, motorYacht } from './mediterraneanSummer/motorYacht'
import { QUAY, quay } from './mediterraneanSummer/quay'
import { gozzo, GOZZO, runabout, RUNABOUT } from './mediterraneanSummer/smallBoats'

const METRE = 0.046
const LEVEL = 0.105

const harbourWater = finish('#4f5682', 0.08, { glow: 0.08, pattern: PATTERN.water })
const ochre = finish('#c99c70', 0.85)
const terracotta = finish('#b56f5c', 0.85)
const rose = finish('#c58f8b', 0.85)
const oxblood = finish('#95514f', 0.85)
const apricot = finish('#cf9272', 0.85)
const straw = finish('#d8bd98', 0.85)
const blind = finish('#cdb9b4', 0.8)

/** Houses along the square, from left to right. */
const SQUARE: (HouseSpec & { x: number; z: number })[] = [
  { x: -1.27, z: -0.55, width: 0.28, depth: 0.27, floors: 4, bays: 3, wall: apricot, awning: blind },
  { x: -0.995, z: -0.57, width: 0.27, depth: 0.26, floors: 5, bays: 3, wall: oxblood },
  { x: -0.735, z: -0.56, width: 0.25, depth: 0.25, floors: 4, bays: 2, wall: straw, roof: tile, balcony: true },
  { x: -0.465, z: -0.58, width: 0.29, depth: 0.26, floors: 4, bays: 3, wall: terracotta },
  { x: -0.195, z: -0.56, width: 0.25, depth: 0.26, floors: 5, bays: 2, wall: ochre, awning: shutter },
  { x: 0.075, z: -0.55, width: 0.29, depth: 0.27, floors: 6, bays: 3, wall: rose, balcony: true, awning: blind },
  { x: 0.345, z: -0.57, width: 0.25, depth: 0.26, floors: 5, bays: 2, wall: straw, awning: shutter },
  { x: 0.625, z: -0.55, width: 0.31, depth: 0.28, floors: 6, bays: 3, wall: terracotta, roof: tile, awning: blind, flank: true },
]

/** Houses along the quay at the right, from the square outwards. */
const QUAYSIDE: (HouseSpec & { x: number; z: number })[] = [
  { x: 1.02, z: -0.37, width: 0.36, depth: 0.36, floors: 6, bays: 3, wall: ochre, balcony: true, edge: true },
  { x: 1.0, z: -0.05, width: 0.28, depth: 0.36, floors: 5, bays: 3, wall: oxblood, awning: blind, edge: true },
  { x: 1.03, z: 0.22, width: 0.26, depth: 0.34, floors: 5, bays: 2, wall: apricot, roof: tile, awning: shutter, edge: true },
  { x: 1.02, z: 0.48, width: 0.26, depth: 0.34, floors: 4, bays: 2, wall: rose, balcony: true, flank: true, edge: true },
]

const ripple: HeightMap = (x, z) => LEVEL + 0.004 * Math.sin(x * 9 + z * 6) + 0.003 * Math.sin(x * 5 - z * 14)

function town(s: Sculptor, detail: Detail, random: Random): void {
  for (const spec of SQUARE) house(s, new Matrix4().setPosition(spec.x, QUAY, spec.z), spec, detail, random)
  for (const spec of QUAYSIDE) house(s, new Matrix4().makeRotationY(-Math.PI / 2).setPosition(spec.x, QUAY, spec.z), spec, detail, random)
}

function boats(s: Sculptor, detail: Detail): void {
  const yacht = new Sculptor()
  motorYacht(yacht, detail)
  s.append(yacht, berth(0.67, LEVEL, 0.38, Math.PI + 0.1, METRE))

  const launch = new Sculptor()
  runabout(launch, detail)
  const afloat = (x: number, z: number, heading: number, length: number, y = LEVEL, pitch = 0) => new Matrix4().makeTranslation(x, y, z)
    .multiply(new Matrix4().makeRotationY(heading))
    .multiply(new Matrix4().makeRotationZ(pitch))
    .multiply(new Matrix4().makeScale(METRE, METRE, METRE))
    .multiply(new Matrix4().makeTranslation(-length / 2, 0, 0))
  s.append(launch, afloat(-0.3, 0.98, 0.35, RUNABOUT))

  const small = [shutter, oxblood, ochre].map((strake) => {
    const boat = new Sculptor()
    gozzo(boat, detail, strake)
    return boat
  })
  const moorings: [boat: number, x: number, z: number, heading: number, y?: number, pitch?: number][] = [
    [0, -0.78, -0.25, 1.62, QUAY - 0.03, 0.33], [1, -0.6, -0.26, 1.5, QUAY - 0.032, 0.33], [2, -0.44, -0.12, 1.72, LEVEL + 0.012, 0.12],
    [0, 0.42, 1.08, -0.5], [1, 0.86, 1.14, -0.2], [2, -1.16, -0.02, 1.3], [0, -1.14, 0.7, 0.7],
  ]
  for (const [boat, x, z, heading, y, pitch] of moorings.slice(0, detail === 'high' ? undefined : 5)) s.append(small[boat], afloat(x, z, heading, GOZZO, y, pitch))
}

/** Portofino from the harbour mouth: painted houses round the water, San Martino on the hill, and a wooden yacht full of friends. */
export const buildMediterraneanSummer: ModelBuilder = (solid, _glass, detail) => {
  const random = seeded(83)
  sea(solid, ripple, detail === 'high' ? 24 : 12, harbourWater)
  quay(solid, detail)
  hillside(solid, detail, random)
  church(solid, new Matrix4().setPosition(CHURCH.x, CHURCH.y, CHURCH.z), detail)
  town(solid, detail, random)
  boats(solid, detail)
}
