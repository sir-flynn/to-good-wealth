import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { Sculptor } from '../../sculpt/Sculptor'
import { surface } from '../../kit/shapes/surface'
import { slate } from './house'

const ochre = finish('#cfa988', 0.8)
const greyBand = finish('#8d7b8f', 0.8)
const cream = finish('#dccabf', 0.75)
const rose = finish('#b98a86', 0.8)
const clockFace = finish('#f0e2dc', 0.5, { glow: 1.5 })
const belfryDark = finish('#4a3340', 0.8, { glow: 0.7 })

const NAVE = { half: 0.105, eaves: 0.21, ridge: 0.3, depth: 0.34 }
const AISLE = { half: 0.185, low: 0.1, high: 0.16 }

/** Half the width of the front at a height: aisles below, then the nave narrowing to its gable. */
function outline(y: number): number {
  if (y <= AISLE.low) return AISLE.half
  if (y <= AISLE.high) return AISLE.half - ((AISLE.half - NAVE.half) * (y - AISLE.low)) / (AISLE.high - AISLE.low)
  if (y <= NAVE.eaves) return NAVE.half
  return NAVE.half * (1 - (y - NAVE.eaves) / (NAVE.ridge - NAVE.eaves))
}

/** The front and back walls, laid in alternate courses of ochre and grey. */
function stripedWalls(s: Sculptor, courses: number): void {
  const normal = new Vector3(0, 0, 1)
  for (const [z, facing] of [[0, 1], [-NAVE.depth, -1]] as const) {
    for (let i = 0; i < courses; i++) {
      const [y0, y1] = [(i * NAVE.ridge) / courses, ((i + 1) * NAVE.ridge) / courses]
      const [w0, w1] = [outline(y0), outline(y1)]
      const paint = i % 2 ? greyBand : ochre
      const ids = [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]].map(([x, y]) => s.vertex(new Vector3(x, y, z), normal.clone().multiplyScalar(facing), paint))
      if (facing > 0) s.quad(ids[0], ids[1], ids[2], ids[3])
      else s.quad(ids[3], ids[2], ids[1], ids[0])
    }
  }
}

function roofSlope(s: Sculptor, side: number, from: readonly [number, number], to: readonly [number, number]): void {
  const over = 0.012
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const matrix = new Matrix4().makeRotationZ(Math.atan2(dy, dx * side)).setPosition(from[0] * side, from[1], 0)
  box(s, [-0.012, Math.hypot(dx, dy)], [0, 0.01], [-NAVE.depth - over, over], slate, { matrix })
}

function nave(s: Sculptor, high: boolean): void {
  stripedWalls(s, high ? 20 : 12)
  for (const side of [-1, 1]) {
    const wall = (half: number, top: number, paint: Finish) => box(s, [Math.min(side * half, side * (half - 0.01)), Math.max(side * half, side * (half - 0.01))], [0, top], [-NAVE.depth + 0.002, -0.002], paint)
    wall(AISLE.half, AISLE.low, ochre)
    wall(NAVE.half, NAVE.eaves, ochre)
    roofSlope(s, side, [AISLE.half, AISLE.low], [NAVE.half - 0.004, AISLE.high])
    roofSlope(s, side, [NAVE.half, NAVE.eaves], [0, NAVE.ridge])
    for (let i = 0; i < 3; i++) {
      const z = -0.07 - i * 0.1
      box(s, [side * NAVE.half - 0.003, side * NAVE.half + 0.003], [0.175, 0.198], [z - 0.012, z + 0.012], P.warmWall)
    }
  }
  // the rose window, the great door and its steps
  const disc = (radius: number, depth: number, material: Finish) =>
    s.add(new CylinderGeometry(radius, radius, depth, high ? 18 : 10), material, new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.182, 0))
  disc(0.035, 0.006, cream)
  disc(0.028, 0.01, belfryDark)
  for (let i = 0; i < 4; i++) box(s, [-0.027, 0.027], [-0.002, 0.002], [0.004, 0.007], cream, { matrix: new Matrix4().makeRotationZ((i * Math.PI) / 4).setPosition(0, 0.182, 0) })
  box(s, [-0.03, 0.03], [0, 0.086], [0, 0.006], cream)
  box(s, [-0.022, 0.022], [0, 0.076], [0, 0.009], P.warmWall)
  for (const x of [-0.145, 0.145]) box(s, [x - 0.013, x + 0.013], [0, 0.052], [0, 0.006], belfryDark)
  for (let i = 0; i < 3; i++) box(s, [-0.07 - i * 0.012, 0.07 + i * 0.012], [-0.012 * (i + 1), -0.012 * i], [-0.01, 0.025 + i * 0.014], P.paleStone)
}

function octagon(radius: number, height: number): BufferGeometry {
  const block = new CylinderGeometry(radius, radius, height, 8).rotateY(Math.PI / 8).toNonIndexed()
  block.computeVertexNormals()
  return block
}

/** The bell tower: a plain shaft, paired arches for the bells, an eight sided clock stage and a dome of slate scales. */
function tower(s: Sculptor, x: number, z: number, high: boolean): void {
  const half = 0.062
  const stage = (y0: number, y1: number, grow: number, paint: Finish) => box(s, [x - half - grow, x + half + grow], [y0, y1], [z - half - grow, z + half + grow], paint)
  stage(-0.1, 0.62, 0, cream)
  for (const y of [0.2, 0.41]) stage(y, y + 0.01, 0.005, ochre)
  stage(0.6, 0.612, 0.008, ochre)
  stage(0.612, 0.624, 0.016, cream)
  for (let i = 0; i < 4; i++) {
    const side = new Matrix4().makeRotationY((i * Math.PI) / 2).setPosition(x, 0, z)
    const panel = (cx: number, w: number, y0: number, y1: number, out: number, paint: Finish) => box(s, [cx - w, cx + w], [y0, y1], [half - 0.004, half + out], paint, { matrix: side })
    for (const cx of [-0.025, 0.025]) {
      panel(cx, 0.017, 0.44, 0.556, 0.002, belfryDark)
      s.add(new CylinderGeometry(0.017, 0.017, 0.006, high ? 12 : 8), belfryDark, side.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2).setPosition(cx, 0.556, half - 0.001)))
      if (high) panel(cx, 0.008, 0.5, 0.53, 0.006, P.bronze)
    }
    for (const y of [0.09, 0.28]) panel(0, 0.012, y, y + 0.05, 0.002, belfryDark)
    if (high) for (const cx of [-0.045, 0.045]) panel(cx, 0.008, 0.23, 0.39, 0.002, rose)
    // a balustrade round the clock stage
    box(s, [-half - 0.014, half + 0.014], [0.652, 0.658], [half + 0.008, half + 0.014], cream, { matrix: side })
    for (let k = 0; high && k < 8; k++) {
      const cx = -half - 0.01 + (k * 2 * (half + 0.01)) / 7
      box(s, [cx - 0.003, cx + 0.003], [0.622, 0.654], [half + 0.008, half + 0.013], cream, { matrix: side })
    }
    const face = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.7, 0.053)
    s.add(new CylinderGeometry(0.021, 0.021, 0.006, high ? 16 : 10), clockFace, side.clone().multiply(face))
    box(s, [-0.0015, 0.0015], [0.7, 0.716], [0.056, 0.058], P.bronze, { matrix: side })
    box(s, [0, 0.011], [0.6985, 0.7015], [0.056, 0.058], P.bronze, { matrix: side })
  }
  const centred = (y: number) => new Matrix4().setPosition(x, y, z)
  s.add(octagon(0.058, 0.13), cream, centred(0.685))
  s.add(octagon(0.066, 0.012), ochre, centred(0.755))
  const turns = high ? 24 : 12
  surface(s, turns, high ? 12 : 6, (u, v) => {
    const round = -u * Math.PI * 2
    const scales = high ? 0.004 * Math.abs(Math.sin(v * Math.PI * 7)) : 0
    const r = 0.064 * Math.cos(v * 1.38) ** 0.75 + scales
    return new Vector3(x + r * Math.cos(round), 0.76 + 0.098 * Math.sin(v * 1.45), z + r * Math.sin(round))
  }, slate)
  limb(s, new Vector3(x, 0.85, z), new Vector3(x, 0.89, z), 0.017, 0.014, 8, cream)
  limb(s, new Vector3(x, 0.89, z), new Vector3(x, 0.915, z), 0.021, 0.002, 8, slate)
  limb(s, new Vector3(x, 0.91, z), new Vector3(x, 0.965, z), 0.002, 0.002, 4, P.bronze)
  box(s, [x - 0.013, x + 0.013], [0.943, 0.947], [z - 0.002, z + 0.002], P.bronze)
}

/** The church of San Martino, striped like a jersey, with its clock tower beside it. Its front faces +z. */
export function church(target: Sculptor, place: Matrix4, detail: Detail): void {
  const s = new Sculptor()
  nave(s, detail === 'high')
  tower(s, 0.27, -0.24, detail === 'high')
  target.append(s, place)
}
