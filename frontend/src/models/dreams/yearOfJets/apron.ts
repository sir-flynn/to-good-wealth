import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { rosette } from '../../kit/plants/garden'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { aluminium, darkMetal, pinstripe, tyre } from './finishes'

type Put = (x: Span, y: Span, z: Span, finish: Finish, options?: Omit<BoxOptions, 'matrix'>) => void

const placed = (s: Sculptor, matrix: Matrix4): Put => (x, y, z, finish, options) => box(s, x, y, z, finish, { ...options, matrix })

/** A small fuel bowser with its hose run out, facing +z before it is placed. */
export function bowser(s: Sculptor, place: Matrix4, high: boolean): void {
  const put = placed(s, place)
  const bevel = high ? 0.008 : 0
  put([-0.055, 0.055], [0.03, 0.045], [-0.2, 0.2], darkMetal)
  put([-0.055, 0.055], [0.045, 0.14], [0.1, 0.2], P.plaster, { bevel })
  put([-0.048, 0.048], [0.09, 0.13], [0.195, 0.203], darkMetal)
  for (const x of [-0.045, 0.03]) put([x, x + 0.015], [0.055, 0.067], [0.198, 0.205], P.bulb)
  const tank = place.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.105, -0.2))
  revolve(s, [[0.001, 0], [0.045, 0.004], [0.056, 0.02], [0.056, 0.26], [0.045, 0.276], [0.001, 0.28]], high ? 14 : 8, aluminium, tank)
  put([-0.058, 0.058], [0.1, 0.108], [-0.18, 0.06], pinstripe)
  for (const z of [-0.13, 0.14]) {
    for (const x of [-0.062, 0.042]) {
      const hub = place.clone().multiply(new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, 0.028, z))
      revolve(s, [[0.001, 0], [0.028, 0], [0.028, 0.02], [0.001, 0.02]], high ? 10 : 7, tyre, hub)
    }
  }
}

/** Fuel hose lying in an easy curve from the bowser and up to the wing. */
export function hose(s: Sculptor, through: readonly Vector3[], high: boolean): void {
  const pieces = high ? 14 : 7
  const [a, b, c, d] = through
  const at = (t: number) => {
    const m = 1 - t
    return a.clone().multiplyScalar(m ** 3).addScaledVector(b, 3 * m * m * t).addScaledVector(c, 3 * m * t * t).addScaledVector(d, t ** 3)
  }
  for (let i = 0; i < pieces; i++) limb(s, at(i / pieces), at((i + 1) / pieces), 0.006, 0.006, 4, darkMetal)
}

function armchair(s: Sculptor, place: Matrix4, bevel: number): void {
  const put = placed(s, place)
  put([-0.055, 0.055], [0.012, 0.05], [-0.05, 0.055], P.linen, { bevel })
  put([-0.055, 0.055], [0.04, 0.115], [-0.065, -0.035], P.linen, { bevel })
  for (const x of [-0.066, 0.046]) put([x, x + 0.02], [0.012, 0.075], [-0.06, 0.055], P.linen, { bevel })
}

/** Lunch is wherever you say it is: two armchairs, a laid table and a globe on a timber deck. */
export function lounge(s: Sculptor, x: number, z: number, ground: number, high: boolean): void {
  const put = placed(s, new Matrix4().setPosition(x, ground, z))
  const bevel = high ? 0.01 : 0
  put([-0.4, 0.4], [0, 0.02], [-0.19, 0.19], P.timberDeck)
  // a low planter and a reading lamp make a room of it without hiding the jet
  put([-0.38, 0.38], [0.02, 0.075], [-0.18, -0.14], P.timberDark)
  for (let i = 0; i < 9; i++) rosette(s, new Vector3(x - 0.34 + i * 0.085, ground + 0.07, z - 0.16), 0.05, high ? 9 : 5, P.agaveLeaf, 0.3)
  revolve(s, [[0.022, 0], [0.004, 0.008], [0.004, 0.19]], 6, P.bronze, new Matrix4().setPosition(x - 0.34, ground + 0.02, z - 0.06))
  revolve(s, [[0.034, 0.17], [0.022, 0.215]], high ? 10 : 6, P.bulb, new Matrix4().setPosition(x - 0.34, ground + 0.02, z - 0.06))
  armchair(s, new Matrix4().makeRotationY(0.9).setPosition(x - 0.2, ground + 0.02, z + 0.02), bevel)
  armchair(s, new Matrix4().makeRotationY(-0.9).setPosition(x + 0.12, ground + 0.02, z + 0.02), bevel)
  revolve(s, [[0.03, 0], [0.006, 0.01], [0.006, 0.065], [0.07, 0.07], [0.07, 0.078], [0.001, 0.0785]], high ? 16 : 9, P.timberDark, new Matrix4().setPosition(x - 0.04, ground + 0.02, z + 0.06))
  for (const [px, pz] of [[-0.075, 0.07], [-0.005, 0.05]]) {
    revolve(s, [[0.015, 0], [0.021, 0.004], [0.001, 0.0045]], high ? 10 : 6, P.linen, new Matrix4().setPosition(x + px, ground + 0.0985, z + pz))
  }
  // the globe, on a stand
  revolve(s, [[0.03, 0], [0.007, 0.012], [0.007, 0.07]], 7, P.bronze, new Matrix4().setPosition(x + 0.3, ground + 0.02, z))
  s.add(new SphereGeometry(0.045, high ? 14 : 8, high ? 10 : 6), P.poolLining, new Matrix4().setPosition(x + 0.3, ground + 0.13, z))
  s.add(new SphereGeometry(0.047, high ? 14 : 8, 3, 0, Math.PI * 2, 1.38, 0.38), P.bronze, new Matrix4().setPosition(x + 0.3, ground + 0.13, z))
}

/** Three matching cases waiting at the foot of the steps. */
export function luggage(s: Sculptor, x: number, z: number, ground: number): void {
  const cases: [number, number, number, number, Finish][] = [[0, 0, 0.05, 0.075, P.upholstery], [0.06, 0.012, 0.045, 0.055, P.timberDark], [0.035, -0.045, 0.055, 0.04, P.upholstery]]
  for (const [dx, dz, width, height, finish] of cases) {
    box(s, [x + dx - width / 2, x + dx + width / 2], [ground, ground + height], [z + dz - 0.013, z + dz + 0.013], finish, { bevel: 0.004 })
    box(s, [x + dx - 0.01, x + dx + 0.01], [ground + height, ground + height + 0.009], [z + dz - 0.002, z + dz + 0.002], P.bronze)
  }
}
