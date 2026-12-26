import { CylinderGeometry, Matrix4, TorusGeometry, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { crew, SKIN } from '../../kit/people/crew'
import { surface } from '../../kit/shapes/surface'
import { WORK_DECK as DECK } from './ship'

const derrick = finish('#bd8a5c', 0.55)
const wire = finish('#3d2f48', 0.6)
const overalls = finish('#a8704f', 0.85)
const navy = finish('#3b3358', 0.85)
const boatTube = finish('#8b7a90', 0.7)
const labBox = finish('#8a6a70', 0.75)

/** The goalpost at the stern, tipped out over the water, that lowers instruments behind the ship. */
function sternFrame(s: Sculptor): void {
  const [foot, head] = [1.7, -0.6]
  for (const side of [-1, 1]) {
    limb(s, new Vector3(foot, DECK, side * 3.3), new Vector3(head, 9.6, side * 2.7), 0.36, 0.28, 6, derrick)
    limb(s, new Vector3(foot + 3.4, DECK, side * 3.3), new Vector3(0.7, 6.4, side * 3), 0.13, 0.13, 5, P.hullWhite)
    box(s, [head - 0.2, head + 0.2], [9.75, 10], [side * 2.2 - 0.18, side * 2.2 + 0.18], P.bulb)
  }
  limb(s, new Vector3(head, 9.5, -3), new Vector3(head, 9.5, 3), 0.34, 0.34, 6, derrick)
  limb(s, new Vector3(head, 9.3, 0), new Vector3(head, 8.4, 0), 0.24, 0.24, 6, P.bronze)
  limb(s, new Vector3(head, 8.4, 0), new Vector3(7.4, DECK + 1.1, 0), 0.05, 0.05, 3, wire)
}

/** A knuckle boom crane swung out over the side, holding the bottles that sample the water. */
function crane(s: Sculptor, high: boolean): void {
  const foot = new Vector3(15.4, DECK, 3)
  const shoulder = new Vector3(15.4, 7.4, 3)
  const elbow = new Vector3(12.2, 13.2, 4.6)
  const tip = new Vector3(9.2, 11.4, 8.4)
  limb(s, foot, shoulder, 0.72, 0.55, high ? 10 : 6, P.hullWhite)
  box(s, [14.7, 16.2], [7.2, 8.4], [2.3, 3.7], derrick, { bevel: high ? 0.1 : 0 })
  limb(s, shoulder, elbow, 0.45, 0.32, 6, derrick)
  limb(s, elbow, tip, 0.3, 0.16, 6, derrick)
  limb(s, new Vector3(14.6, 7.6, 3.4), shoulder.clone().lerp(elbow, 0.6).add(new Vector3(-0.3, -0.5, 0)), 0.14, 0.14, 5, P.bronze)
  const load = new Vector3(tip.x, 4.2, tip.z)
  limb(s, tip, load, 0.045, 0.045, 3, wire)
  // the rosette: a ring of grey bottles in a round frame
  for (const y of [0, 2]) {
    s.add(new TorusGeometry(0.78, 0.08, 4, high ? 14 : 8), P.bronze, new Matrix4().makeRotationX(Math.PI / 2).setPosition(load.x, load.y - y, load.z))
  }
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2
    const at = new Vector3(load.x + 0.6 * Math.cos(turn), load.y - 0.15, load.z + 0.6 * Math.sin(turn))
    limb(s, at, at.clone().setY(at.y - 1.6), 0.18, 0.18, 5, P.plaster)
  }
}

/** The rubber boat on its cradle, bow towards the stern of the ship. */
function workBoat(s: Sculptor, high: boolean): void {
  const centre = new Vector3(10.4, DECK + 1.1, -2.9)
  const steps = high ? 20 : 10
  surface(s, steps, high ? 8 : 5, (u, v) => {
    const t = u * 2 - 1
    const spine = new Vector3(centre.x - 2.6 * Math.cos(t * 1.9) + 0.6, centre.y + 0.25 * (1 - t * t), centre.z + 0.95 * Math.sin(t * 1.9) * 1.05)
    const round = v * Math.PI * 2
    const out = new Vector3(-Math.cos(t * 1.9), 0, Math.sin(t * 1.9))
    return spine.addScaledVector(out, 0.33 * Math.cos(round)).add(new Vector3(0, 0.33 * Math.sin(round), 0))
  }, boatTube)
  box(s, [8.4, 11.8], [centre.y - 0.35, centre.y - 0.1], [centre.z - 0.85, centre.z + 0.85], P.timberDark)
  box(s, [9.9, 10.5], [centre.y - 0.1, centre.y + 0.65], [centre.z - 0.3, centre.z + 0.3], P.hullWhite)
  box(s, [11.8, 12.2], [centre.y - 0.5, centre.y + 0.7], [centre.z - 0.25, centre.z + 0.25], P.bronze)
  for (const x of [9, 11.4]) box(s, [x, x + 0.25], [DECK, centre.y - 0.3], [centre.z - 0.9, centre.z + 0.9], P.bronze)
}

function winch(s: Sculptor, sides: number): void {
  const drum = (z: number, radius: number, width: number, material: Finish) =>
    s.add(new CylinderGeometry(radius, radius, width, sides), material, new Matrix4().makeRotationX(Math.PI / 2).setPosition(7.4, DECK + 0.95, z))
  drum(0, 0.62, 1.8, wire)
  for (const z of [-0.95, 0.95]) {
    drum(z, 0.92, 0.12, derrick)
    box(s, [6.9, 7.9], [DECK, DECK + 0.9], [z - 0.05, z + 0.05], derrick)
  }
}

export function workDeck(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  sternFrame(s)
  crane(s, high)
  workBoat(s, high)
  winch(s, high ? 12 : 7)
  box(s, [14.6, 18], [DECK, DECK + 2.4], [-4, -1.9], labBox, { bevel: high ? 0.06 : 0 })
  box(s, [15.4, 16.4], [DECK + 1.2, DECK + 1.9], [-1.93, -1.85], P.warmWall, { glow: P.WALL_WASH })

  // you, scrubbing, with a long brush, a bucket and a wet patch behind it
  crew(s, { at: new Vector3(4.6, DECK, 1.7), facing: -1.2, lean: 0.6, arms: 1.1, shirt: P.linen, trousers: navy }, detail)
  limb(s, new Vector3(4.2, DECK + 1.1, 1.85), new Vector3(2.9, DECK + 0.08, 2.35), 0.05, 0.05, 4, P.teak)
  box(s, [2.6, 3.1], [DECK, DECK + 0.14], [2.1, 2.6], P.bronze)
  box(s, [2.5, 4.4], [DECK + 0.03, DECK + 0.055], [1.4, 3.4], P.poolSpill)
  limb(s, new Vector3(5.6, DECK, 2.6), new Vector3(5.6, DECK + 0.5, 2.6), 0.24, 0.32, 8, P.hullWhite)

  // the watch at the rail: one points, one takes notes, one leans out to look
  crew(s, { at: new Vector3(11.2, DECK, 3.9), facing: -0.3, arms: 1.7, shirt: overalls, trousers: overalls, skin: SKIN[1] }, detail)
  crew(s, { at: new Vector3(12.4, DECK, 3.9), facing: 0.1, arms: 1, lean: 0.35, shirt: navy, trousers: P.linen, skin: SKIN[2] }, detail)
  crew(s, { at: new Vector3(8.6, DECK, 3.8), facing: -0.2, arms: 1.2, lean: 0.1, shirt: P.linen, trousers: navy }, detail)
  crew(s, { at: new Vector3(24.4, 8, 3.4), facing: -0.4, arms: 1.5, shirt: overalls, trousers: navy }, detail)
  crew(s, { at: new Vector3(41.8, 6, 1.3), facing: -0.7, arms: 0.3, shirt: P.linen, trousers: overalls, skin: SKIN[2] }, detail)
}
