import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { stations, sweep } from './bowl'
import { brickwork, hoarding, roofSkin, seatPlum, steel } from './finishes'
import { HALF_LENGTH, PITCH_Z } from './pitch'

const GROUND = 0.1

/** A lattice floodlight tower, its head turned to the centre circle. */
export function floodlight(s: Sculptor, x: number, z: number, height: number, high: boolean): void {
  const leg = (corner: number, y: number) => {
    const half = 0.055 - 0.032 * (y / height)
    return new Vector3(x + (corner === 1 || corner === 2 ? half : -half), GROUND + y, z + (corner > 1 ? half : -half))
  }
  box(s, [x - 0.075, x + 0.075], [GROUND - 0.02, GROUND + 0.03], [z - 0.075, z + 0.075], P.paleStone)
  const bays = high ? 9 : 5
  for (let corner = 0; corner < 4; corner++) {
    limb(s, leg(corner, 0), leg(corner, height), 0.007, 0.005, high ? 5 : 3, steel)
    for (let i = 0; i < bays; i++) {
      const [y0, y1] = [(i / bays) * height, ((i + 1) / bays) * height]
      limb(s, leg(corner, y0), leg((corner + 1) % 4, y1), 0.0032, 0.0032, 3, steel)
      if (high) limb(s, leg(corner, y1), leg((corner + 1) % 4, y1), 0.003, 0.003, 3, steel)
    }
  }
  const yaw = Math.atan2(-x, PITCH_Z - z)
  const head = new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(0.42)).setPosition(x, GROUND + height + 0.075, z)
  box(s, [-0.125, 0.125], [-0.085, 0.085], [-0.012, 0.006], steel, { matrix: head })
  const [columns, rows] = high ? [5, 4] : [4, 3]
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const [cx, cy] = [-0.125 + ((i + 0.5) * 0.25) / columns, -0.085 + ((j + 0.5) * 0.17) / rows]
      box(s, [cx - 0.018, cx + 0.018], [cy - 0.015, cy + 0.015], [0.004, 0.016], P.bulb, { matrix: head })
    }
  }
}

/** Plain lit boards round the pitch, on the three sides with stands and along the near touchline. */
export function boards(s: Sculptor, high: boolean): void {
  sweep(s, stations(high, 0.98), [[-0.028, GROUND], [-0.028, GROUND + 0.045], [-0.012, GROUND + 0.045], [-0.012, GROUND]], hoarding)
  for (const [from, to] of [[-HALF_LENGTH, -0.62], [-0.14, 0.14], [0.62, HALF_LENGTH]]) {
    box(s, [from, to], [GROUND, GROUND + 0.04], [1.062, 1.074], hoarding)
  }
}

/** A curved perspex shelter with a bench, open towards the pitch. */
function dugout(s: Sculptor, glass: Sculptor, x: number, high: boolean): void {
  const [half, z] = [0.17, 1.16]
  const hood = (at: number) => (_u: number, v: number) => {
    const angle = v * Math.PI * 0.62
    return new Vector3(at, GROUND + 0.02 + Math.sin(angle) * 0.1, z + Math.cos(angle) * 0.075)
  }
  const [left, right] = [hood(x - half), hood(x + half)]
  sheet(glass, 1, high ? 8 : 4, (u, v) => left(u, v).lerp(right(u, v), u), P.plaster)
  const pieces = high ? 8 : 4
  for (const rib of [left, right, hood(x)]) for (let i = 0; i < pieces; i++) limb(s, rib(0, i / pieces), rib(0, (i + 1) / pieces), 0.005, 0.005, 4, roofSkin)
  box(s, [x - half, x + half], [GROUND, GROUND + 0.022], [z - 0.05, z + 0.075], P.paleStone)
  for (let i = 0; i < 6; i++) {
    const at = x - half + 0.03 + i * 0.056
    box(s, [at - 0.02, at + 0.02], [GROUND + 0.022, GROUND + 0.042], [z - 0.005, z + 0.03], seatPlum)
    box(s, [at - 0.02, at + 0.02], [GROUND + 0.042, GROUND + 0.075], [z + 0.022, z + 0.032], seatPlum)
  }
}

/** The near side, cut down to the street: dugouts, a low brick wall and the turnstiles. */
export function street(s: Sculptor, glass: Sculptor, high: boolean): void {
  for (const x of [-0.38, 0.38]) dugout(s, glass, x, high)
  const bevel = high ? 0.006 : 0
  const put = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, finish: Finish) =>
    box(s, [x0, x1], [GROUND + y0, GROUND + y1], [z0, z1], finish, { bevel })
  for (const [from, to] of [[-1.16, -0.48], [0.48, 1.16]]) {
    put(from, to, -0.02, 0.1, 1.31, 1.36, brickwork)
    put(from, to, 0.095, 0.112, 1.3, 1.37, P.paleStone)
  }
  put(-0.48, 0.48, -0.02, 0.2, 1.28, 1.36, brickwork)
  put(-0.5, 0.5, 0.195, 0.215, 1.265, 1.375, P.paleStone)
  for (let i = 0; i < 4; i++) {
    const x = -0.33 + i * 0.22
    put(x - 0.052, x + 0.052, -0.01, 0.16, 1.352, 1.366, P.sandstone)
    box(s, [x - 0.04, x + 0.04], [GROUND, GROUND + 0.145], [1.36, 1.3675], P.warmWall, { glow: P.WALL_WASH })
    for (const y of [0.035, 0.065, 0.095]) limb(s, new Vector3(x - 0.04, GROUND + y, 1.372), new Vector3(x + 0.03, GROUND + y, 1.372), 0.003, 0.003, 4, steel)
    limb(s, new Vector3(x + 0.03, GROUND, 1.372), new Vector3(x + 0.03, GROUND + 0.13, 1.372), 0.0045, 0.0045, 4, steel)
    if (i < 3) box(s, [x + 0.1, x + 0.12], [GROUND + 0.13, GROUND + 0.16], [1.36, 1.375], P.bulb)
  }
}
