import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { finish, PATTERN } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { blend, surface } from '../shapes/surface'

export type HeightMap = (x: number, z: number) => number

export const openSea = finish('#4d4c80', 0.1, { glow: 0.06, pattern: PATTERN.water })
const cutSea = finish('#3f3b68', 0.25)
export const foam = finish('#d8cfe2', 0.8, { glow: 0.05 })

const HALF = 1.42
const BASE = 0.07

/** A block of water cut from the sea and set on a stone plinth. */
export function sea(s: Sculptor, height: HeightMap, panels: number, water: Finish | ((x: number, z: number) => Finish) = openSea): void {
  box(s, [-1.48, 1.48], [0, BASE], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  const across = (t: number) => (t * 2 - 1) * HALF
  const tint = typeof water === 'function' ? (_u: number, _v: number, at: Vector3) => water(at.x, at.z) : water
  surface(s, panels, panels, (u, v) => new Vector3(across(v), height(across(v), across(u)), across(u)), tint)
  for (const side of [-1, 1]) {
    const cut = (x: number, z: number, v: number) => new Vector3(x, BASE + (height(x, z) - BASE) * v, z)
    surface(s, panels, 1, (u, v) => cut(across(u), side * HALF, v), cutSea, { flip: side < 0 })
    surface(s, panels, 1, (u, v) => cut(side * HALF, across(u), v), cutSea, { flip: side > 0 })
  }
}

/** Broken water lying on the sea along a line of plan points, its width changing on the way and its edges melting back into the sea. */
export function foamTrail(
  s: Sculptor, height: HeightMap, line: (t: number) => readonly [x: number, z: number], width: (t: number) => number, steps: number,
): void {
  const sheet = (t: number, v: number) => {
    const [x, z] = line(t)
    const [ax, az] = line(Math.max(0, t - 0.02))
    const [bx, bz] = line(Math.min(1, t + 0.02))
    const length = Math.hypot(bx - ax, bz - az) || 1
    const off = (0.5 - v) * width(t) * (1 + 0.12 * Math.sin(t * 17 + v * 3))
    const px = x - ((bz - az) / length) * off
    const pz = z + ((bx - ax) / length) * off
    return new Vector3(px, height(px, pz) + 0.004 + 0.01 * Math.sin(Math.PI * v) * Math.sin(Math.PI * t) ** 0.5, pz)
  }
  surface(s, steps, 6, sheet, (t, v) => {
    const churn = 0.6 + 0.4 * Math.sin(t * 43 + v * 9) * Math.sin(t * 19 - v * 14)
    return blend(openSea, foam, 1.6 * Math.sin(Math.PI * v) ** 1.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.8 * churn)
  })
}
