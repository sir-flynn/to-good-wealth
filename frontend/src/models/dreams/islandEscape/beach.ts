import { Matrix4, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { palm, rosette } from '../../kit/plants/garden'
import type { Random } from '../../sculpt/random'
import { Sculptor } from '../../sculpt/Sculptor'
import { hull } from '../../kit/shapes/hull'
import type { HullShape } from '../../kit/shapes/hull'
import { blend, surface } from '../../kit/shapes/surface'
import { islandHeight, LEVEL, motuHeight } from './land'

const weave = finish('#dccabf', 0.9)
const weaveBand = finish('#a86a58', 0.9)
const lacquer = finish('#8f5a48', 0.3)
const cover = finish('#6a4562', 0.8)

const LEFT = new Vector3(0.74, 0, 1.24)
const RIGHT = new Vector3(1.17, 0, 0.94)

/** Knotted cotton slung between two palms, still hollowed where somebody lies in it every afternoon. */
function hammock(s: Sculptor, from: Vector3, to: Vector3, high: boolean): void {
  const across = to.clone().sub(from).setY(0).normalize().cross(new Vector3(0, 1, 0))
  const spine = (t: number) => from.clone().lerp(to, t).add(new Vector3(0, -0.125 * Math.sin(Math.PI * t) ** 0.8, 0))
  const [start, end] = [0.17, 0.83]
  const cloth = (u: number, v: number) => {
    const t = start + (end - start) * u
    const half = 0.014 + 0.07 * Math.sin(Math.PI * u) ** 0.45
    const side = v * 2 - 1
    const hollow = 0.02 * Math.sin(Math.PI * u) * (1 + 0.5 * Math.sin(u * 9))
    return spine(t).addScaledVector(across, side * half).add(new Vector3(0, hollow * (side * side - 1) + 0.012 * side * side, 0))
  }
  surface(s, high ? 24 : 10, high ? 8 : 4, cloth, (u, v) => blend(weave, weaveBand, Math.sin(u * 60) > 0.55 || Math.abs(v - 0.5) > 0.46 ? 0.8 : 0))
  for (const [knot, u] of [[from, 0], [to, 1]] as const) {
    for (const v of high ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]) limb(s, knot, cloth(u, v), 0.0016, 0.0016, 3, P.linen)
  }
  // a cushion at one end and a book left open
  const pillow = cloth(0.8, 0.5)
  box(s, [-0.02, 0.02], [0, 0.016], [-0.032, 0.032], cover, { bevel: 0.006, matrix: new Matrix4().makeRotationY(0.5).setPosition(pillow) })
  box(s, [-0.012, 0.012], [0.002, 0.006], [-0.009, 0.009], P.linen, { matrix: new Matrix4().makeRotationY(0.9).setPosition(cloth(0.45, 0.5)) })
}

const canoe: HullShape = {
  side: (t, h) => 0.32 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.55 * (0.6 + 0.4 * h),
  sheer: (t) => 0.42 + 0.5 * Math.abs(2 * t - 1) ** 3.5,
  x: (t, h) => 7.4 * (0.5 + (t - 0.5) * (0.9 + 0.1 * h)),
}

/** An outrigger canoe drawn up at the edge of the sand. */
function outrigger(target: Sculptor, place: Matrix4, high: boolean): void {
  const s = new Sculptor()
  hull(s, canoe, [{ from: () => -0.1, to: canoe.sheer, rows: 2, finish: lacquer }], high ? 18 : 10, 0.14, P.teak)
  limb(s, new Vector3(1.4, 0.12, 1.7), new Vector3(3.6, 0.1, 1.7), 0.07, 0.12, 5, lacquer)
  limb(s, new Vector3(3.6, 0.1, 1.7), new Vector3(5.8, 0.16, 1.7), 0.12, 0.05, 5, lacquer)
  for (const x of [2.4, 4.9]) {
    limb(s, new Vector3(x, 0.5, -0.35), new Vector3(x, 0.55, 1), 0.05, 0.05, 4, P.teak)
    limb(s, new Vector3(x, 0.55, 1), new Vector3(x, 0.14, 1.7), 0.05, 0.05, 4, P.teak)
  }
  target.append(s, place)
}

export function beach(s: Sculptor, detail: Detail, random: Random): void {
  const high = detail === 'high'
  const stand = (x: number, z: number, height: number, level: 'low' | 'high' = 'low') => palm(s, new Vector3(x, motuHeight(x, z) - 0.01, z), height, level, random)
  stand(LEFT.x, LEFT.z, 0.86, detail)
  stand(RIGHT.x, RIGHT.z, 0.98, detail)
  stand(1.27, 1.22, 0.66)
  if (high) stand(1.13, 1.27, 0.5)
  const tied = (at: Vector3) => new Vector3(at.x, motuHeight(at.x, at.z) + 0.2, at.z)
  hammock(s, tied(LEFT), tied(RIGHT), high)

  // a lantern in the sand, a mat, and shells of green under the palms
  const lamp = new Vector3(0.86, motuHeight(0.86, 1.0), 1.0)
  box(s, [lamp.x - 0.013, lamp.x + 0.013], [lamp.y, lamp.y + 0.04], [lamp.z - 0.013, lamp.z + 0.013], P.bulb)
  box(s, [lamp.x - 0.016, lamp.x + 0.016], [lamp.y + 0.04, lamp.y + 0.047], [lamp.z - 0.016, lamp.z + 0.016], P.bronze)
  for (const [x, z, size] of [[1.34, 1.02, 0.08], [1.32, 1.18, 0.07], [0.7, 1.34, 0.07], [1.1, 1.3, 0.06]]) rosette(s, new Vector3(x, motuHeight(x, z), z), size, high ? 14 : 7, P.palmLeaf)
  const drawnUp = new Matrix4().makeTranslation(0.62, LEVEL + 0.012, 1.18)
    .multiply(new Matrix4().makeRotationY(1.95)).multiply(new Matrix4().makeRotationZ(-0.05)).multiply(new Matrix4().makeScale(0.046, 0.046, 0.046)).multiply(new Matrix4().makeTranslation(-3.7, 0, 0))
  outrigger(s, drawnUp, high)

  // coconut palms along the far shore
  const shore: [number, number, number][] = [[-0.95, -0.68, 0.26], [-0.2, -0.6, 0.28], [0.12, -0.62, 0.24], [0.66, -0.78, 0.3], [-0.58, -0.62, 0.24]]
  for (const [x, z, height] of shore.slice(0, high ? undefined : 2)) palm(s, new Vector3(x, islandHeight(x, z) - 0.01, z), height, 'low', random)
}
