import { Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import { ribbon, smooth } from '../sculpt/ribbon'
import { Sculptor } from '../sculpt/Sculptor'
import { bowser, hose, luggage, lounge } from './yearOfJets/apron'
import { apron, carpet, guideLine, joint } from './yearOfJets/finishes'
import { fuselage } from './yearOfJets/fuselage'
import { airstair, landingGear } from './yearOfJets/ground'
import { hangar } from './yearOfJets/hangar'
import { wingsAndTail } from './yearOfJets/surfaces'

const GROUND = 0.1
const SCALE = 0.068
const HEADING = -0.61

/** A long-range jet outside its hangar, door down, fuelled, with a table laid beside it. */
export const buildYearOfJets: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.44, 1.44], [0.06, GROUND], [-1.44, 1.44], apron)
  for (let i = 1; i < 6; i++) {
    const at = -1.44 + i * 0.48
    box(solid, [at - 0.003, at + 0.003], [GROUND - 0.01, GROUND + 0.001], [-0.66, 1.44], joint)
    if (at > -0.6) box(solid, [-1.44, 1.44], [GROUND - 0.01, GROUND + 0.001], [at - 0.003, at + 0.003], joint)
  }
  const taxi = smooth([[-0.5, -0.66], [-0.1, 0], [-0.44, 0.96], [-0.66, 1.2], [-0.98, 1.43]], high ? 24 : 12)
  prism(solid, ribbon(taxi, -0.007, 0.007), GROUND - 0.01, GROUND + 0.003, guideLine)
  for (const x of [-1.38, -0.92, -0.46, 0, 0.46, 0.92, 1.38]) box(solid, [x - 0.012, x + 0.012], [GROUND, GROUND + 0.018], [1.39, 1.414], P.bulb)

  hangar(solid, glass, GROUND, high)

  const jet = new Sculptor()
  fuselage(jet, high)
  wingsAndTail(jet, high)
  landingGear(jet, high)
  airstair(jet, high)
  const place = new Matrix4().makeRotationY(HEADING).setPosition(-0.04, GROUND, 0.42).multiply(new Matrix4().makeScale(SCALE, SCALE, SCALE))
  solid.append(jet, place)

  const step = new Vector3(3.5, 0, 10.4).applyMatrix4(place)
  const walk = smooth([[step.x, step.z], [step.x + 0.16, step.z + 0.06], [0.52, 1.2]], high ? 10 : 5)
  prism(solid, ribbon(walk, -0.045, 0.045), GROUND - 0.01, GROUND + 0.005, carpet)
  lounge(solid, 0.93, 1.16, GROUND, high)
  luggage(solid, step.x + 0.12, step.z + 0.17, GROUND)
  bowser(solid, new Matrix4().makeRotationY(0.35).setPosition(-1.12, GROUND, 0.12), high)
  hose(solid, [new Vector3(-1.08, 0.15, 0.02), new Vector3(-0.95, 0.075, -0.26), new Vector3(-0.47, 0.075, -0.24), new Vector3(-0.452, 0.248, -0.06)], high)
}
