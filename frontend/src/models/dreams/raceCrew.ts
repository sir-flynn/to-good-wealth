import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import type { Detail } from '../materials/solid'
import { finish } from '../sculpt/finish'
import type { Finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import { limb } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { Sculptor } from '../sculpt/Sculptor'
import { foamTrail, sea } from '../kit/ground/sea'
import type { HeightMap } from '../kit/ground/sea'
import { deckGear } from './raceCrew/deck'
import { LENGTH, twelveHull } from './raceCrew/hull'
import { sails, spars } from './raceCrew/rig'

const SCALE = 0.0835
const HEEL = -0.36
const COURSE = -0.14
const LEVEL = 0.2

const varnish = finish('#8f5a48', 0.22)
const buoySkin = finish('#c4895f', 0.6, { glow: 0.3 })

/** A short sea running across the course. */
const swell: HeightMap = (x, z) =>
  LEVEL + 0.024 * Math.sin(x * 3.1 + z * 4.6) + 0.013 * Math.sin(x * 7.3 - z * 5.2 + 1) + 0.008 * Math.sin(x * 13 + z * 11)

function twelveMetre(target: Sculptor, x: number, z: number, topsides: Finish, detail: Detail): void {
  const high = detail === 'high'
  const s = new Sculptor()
  twelveHull(s, high ? 30 : 16, topsides)
  deckGear(s, detail)
  spars(s, detail)
  sails(s, detail)
  const place = new Matrix4().makeTranslation(x, LEVEL + 0.005, z)
    .multiply(new Matrix4().makeRotationY(COURSE))
    .multiply(new Matrix4().makeRotationX(HEEL))
    .multiply(new Matrix4().makeRotationZ(0.02))
    .multiply(new Matrix4().makeScale(SCALE, SCALE, SCALE))
    .multiply(new Matrix4().makeTranslation(-LENGTH / 2, 0, 0))
  target.append(s, place)
  wake(target, x, z, high ? 26 : 12)
}

/** Water thrown aside at the bow, slipping along the hull and spreading astern. */
function wake(s: Sculptor, x: number, z: number, steps: number): void {
  const plan = (along: number, across: number): readonly [number, number] => [
    x + Math.cos(COURSE) * along + Math.sin(COURSE) * across, z - Math.sin(COURSE) * along + Math.cos(COURSE) * across,
  ]
  const [bow, stern] = [0.62, -0.62]
  for (const side of [-1, 1]) {
    foamTrail(s, swell, (t) => plan(bow - t * 0.75, side * (0.02 + 0.27 * t ** 0.75)), (t) => 0.03 + 0.09 * Math.sin(Math.PI * t ** 0.7), steps)
  }
  foamTrail(s, swell, (t) => plan(stern - t * 0.36, 0.02), (t) => 0.16 + 0.12 * t, Math.ceil(steps / 2))
}

/** The turning mark: a fat inflatable cylinder with a lamp on top. */
function mark(s: Sculptor, x: number, z: number, sides: number): void {
  const y = swell(x, z)
  s.add(new CylinderGeometry(0.075, 0.08, 0.2, sides), buoySkin, new Matrix4().makeRotationZ(-0.12).setPosition(x, y + 0.08, z))
  limb(s, new Vector3(x + 0.02, y + 0.17, z), new Vector3(x + 0.028, y + 0.24, z), 0.006, 0.006, 4, P.bronze)
  limb(s, new Vector3(x + 0.028, y + 0.24, z), new Vector3(x + 0.03, y + 0.262, z), 0.013, 0.01, 6, P.bulb)
}

/** Two twelve metre yachts beating to windward side by side, crews on the rail, off Fremantle. */
export const buildRaceCrew: ModelBuilder = (solid, _glass, detail) => {
  sea(solid, swell, detail === 'high' ? 44 : 22)
  twelveMetre(solid, -0.12, 0.62, varnish, detail)
  twelveMetre(solid, 0.08, -0.52, P.hullWhite, detail)
  mark(solid, 1.2, 0.05, detail === 'high' ? 14 : 8)
}
