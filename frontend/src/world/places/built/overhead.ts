import { Matrix4, Vector3 } from 'three'
import type { Ground } from '../kit/land/survey'
import type { Model } from '../kit/parts'
import { across, CELL, REACH } from '../plain/skyline'

/** Metres between the spots that are looked at, and how far round each a camera is kept over it. */
const [STEP, CLEAR] = [1.25, 5]
/** What is lower than this over the ground lifts nobody. */
const LOW = 2.6
/** Nobody bumps into these, or they give way by themselves. */
const LIGHT = new Set(['leaves', 'hedge', 'jet', 'lampGlow', 'lampLight', 'lampGlass', 'cloth', 'skin', 'paint', 'fittings'])

/** Lifts the grid that carries a camera over the town wherever the place has built something of its own, so that no hand can turn it through a wall. */
export function raiseOver(roofs: Float32Array, { shapes, parts }: Model, turn: number, ground: Ground) {
  const [building, frame, each] = [new Matrix4().makeRotationY(turn), new Matrix4(), new Matrix4()]
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  const reached = Math.ceil(CLEAR / CELL)
  const lift = (x: number, y: number, z: number) => {
    const [i, j] = [Math.round((x + REACH) / CELL), Math.round((z + REACH) / CELL)]
    for (let b = j - reached; b <= j + reached; b++) for (let a = i - reached; a <= i + reached; a++) {
      if (a < 0 || b < 0 || a >= across || b >= across || Math.hypot(a * CELL - REACH - x, b * CELL - REACH - z) > CLEAR) continue
      roofs[b * across + a] = Math.max(roofs[b * across + a], y)
    }
  }
  for (const { name, finish, shape, crowd } of parts) {
    if (!name.startsWith('own ') || LIGHT.has(finish)) continue
    const { attributes: { position: { array } }, index } = shapes[shape]
    const count = index?.length ?? array.length / 3
    for (let n = 0; n < (crowd?.count ?? 1); n++) {
      frame.copy(building)
      if (crowd) frame.multiply(each.fromArray(crowd.matrices, n * 16))
      for (let k = 0; k < count; k += 3) {
        corners.forEach((corner, c) => corner.fromArray(array, (index ? index[k + c] : k + c) * 3).applyMatrix4(frame))
        const [a, b, c] = corners
        const twice = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
        if (Math.abs(twice) < 1e-3) continue // upright
        const [x0, x1] = [Math.max(-REACH, Math.min(a.x, b.x, c.x)), Math.min(REACH, Math.max(a.x, b.x, c.x))]
        const [z0, z1] = [Math.max(-REACH, Math.min(a.z, b.z, c.z)), Math.min(REACH, Math.max(a.z, b.z, c.z))]
        for (let z = Math.ceil(z0 / STEP) * STEP; z <= z1; z += STEP) for (let x = Math.ceil(x0 / STEP) * STEP; x <= x1; x += STEP) {
          const v = ((x - a.x) * (c.z - a.z) - (z - a.z) * (c.x - a.x)) / twice
          const w = ((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)) / twice
          if (v < 0 || w < 0 || v + w > 1) continue
          const y = a.y + (b.y - a.y) * v + (c.y - a.y) * w
          if (y > ground(x, z) + LOW) lift(x, y, z)
        }
      }
    }
  }
}
