import { Matrix4, Vector3 } from 'three'
import { finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import { limb } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { Sculptor } from '../sculpt/Sculptor'
import { foamTrail, sea } from '../kit/ground/sea'
import type { HeightMap } from '../kit/ground/sea'
import { SHIP, ship } from './oceanWatch/ship'
import { blow, soundingTail, WHALE, whale } from './oceanWatch/whale'
import { workDeck } from './oceanWatch/workDeck'

const buoySkin = finish('#c4895f', 0.6)
const SCALE = 0.056
const LEVEL = 0.2
const HEADING = -0.16

/** The long, slow swell of the open Atlantic. */
const swell: HeightMap = (x, z) =>
  LEVEL + 0.026 * Math.sin(x * 2.2 + z * 3.1 + 0.6) + 0.009 * Math.sin(x * 6.7 - z * 4.1) + 0.005 * Math.sin(x * 11 + z * 14)

const placed = (x: number, y: number, z: number, heading: number, pitch: number, size: number, length: number) =>
  new Matrix4().makeTranslation(x, y, z)
    .multiply(new Matrix4().makeRotationY(heading))
    .multiply(new Matrix4().makeRotationZ(pitch))
    .multiply(new Matrix4().makeScale(size, size, size))
    .multiply(new Matrix4().makeTranslation(-length / 2, 0, 0))

/** A small float with a hydrophone below it and a lamp on its staff. */
function listeningBuoy(s: Sculptor, x: number, z: number): void {
  const at = (rise: number) => new Vector3(x + rise * 0.12, swell(x, z) + rise, z)
  limb(s, at(-0.01), at(0.045), 0.04, 0.034, 10, buoySkin)
  limb(s, at(0.045), at(0.06), 0.034, 0.008, 10, buoySkin)
  limb(s, at(0.05), at(0.15), 0.005, 0.005, 4, P.bronze)
  limb(s, at(0.15), at(0.168), 0.012, 0.009, 6, P.bulb)
}

/** A research ship lying quietly off the Azores while sperm whales come alongside. */
export const buildOceanWatch: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(61)
  sea(solid, swell, high ? 40 : 20)

  const vessel = new Sculptor()
  ship(vessel, detail)
  workDeck(vessel, detail)
  solid.append(vessel, placed(0.02, LEVEL + 0.005, -0.32, HEADING, 0, SCALE, SHIP))

  const animal = new Sculptor()
  whale(animal, detail)
  const spout = new Sculptor()
  blow(spout, new Vector3(WHALE - 0.6, 1.5, -0.4), high ? 60 : 30, random)
  const pod = [
    { x: 0.22, z: 0.46, heading: -0.12, pitch: 0.06, size: SCALE, y: LEVEL + 0.012 },
    { x: 0.3, z: 0.88, heading: 0.12, pitch: 0.05, size: SCALE * 0.5, y: LEVEL + 0.012 },
  ]
  for (const { x, y, z, heading, pitch, size } of pod) {
    const place = placed(x, y, z, heading, pitch, size, WHALE)
    solid.append(animal, place)
    solid.append(spout, place)
    const half = (WHALE / 2) * size
    for (const side of [-1, 1]) {
      foamTrail(solid, swell, (t) => [x + half * (1 - 1.9 * t), z + side * size * (0.5 + 1.1 * Math.sin(Math.PI * Math.min(1, t * 1.3) ** 0.6))], (t) => size * (0.5 + 0.9 * t), high ? 18 : 9)
    }
  }

  const tail = new Sculptor()
  soundingTail(tail, detail)
  solid.append(tail, placed(-0.68, LEVEL, 0.92, 1.45, 0, SCALE, 0))
  foamTrail(solid, swell, (t) => [-0.68 + 0.08 * Math.cos(t * 6.4), 0.92 + 0.08 * Math.sin(t * 6.4)], () => 0.09, high ? 20 : 12)
  listeningBuoy(solid, 1.1, 1.0)
}
