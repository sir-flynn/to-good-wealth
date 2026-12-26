import { ExtrudeGeometry, Matrix4, Path, Shape, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { leaf } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { brick, ironwork, lime } from './finishes'

const BAY = 0.37
const BAYS = 7
const HALF = (BAY * BAYS) / 2
const THICK = 0.075
const WINDOW = 0.105
const LEVELS = [[0.16, 0.36], [0.55, 0.73]] as const
/** The surviving top edge, left to right: one gable still standing, then weather and time. */
const SKYLINE: [number, number][] = [
  [-HALF, 0.86], [-1.11, 1.12], [-0.92, 0.86], [-0.55, 0.86], [-0.5, 0.82], [-0.18, 0.82], [-0.14, 0.76], [0, 0.74], [0.05, 0.62], [0.13, 0.6],
  [0.17, 0.5], [0.5, 0.5], [0.56, 0.44], [0.9, 0.45], [0.95, 0.34], [0.99, 0.27], [1.13, 0.24], [1.18, 0.16], [HALF, 0.14],
]

const skylineAt = (x: number) => {
  const i = Math.max(1, SKYLINE.findIndex(([at]) => at >= x))
  const [[x0, y0], [x1, y1]] = [SKYLINE[i - 1], SKYLINE[i]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}

/** What is left of the warehouse: its rear wall, windows open to the sky, ivy taking hold. */
export function warehouseWall(s: Sculptor, z: number, ground: number, high: boolean, random: Random): void {
  const face = new Shape()
  face.moveTo(-HALF, 0)
  for (const [x, y] of SKYLINE) face.lineTo(x, y)
  face.lineTo(HALF, 0)
  const place = new Matrix4().setPosition(0, ground, z)
  const inFront = z + THICK
  for (let i = 0; i < BAYS; i++) {
    const x = -HALF + (i + 0.5) * BAY
    for (const [sill, spring] of LEVELS) {
      if (Math.min(skylineAt(x - WINDOW), skylineAt(x + WINDOW)) < spring + WINDOW + 0.03) continue
      const hole = new Path()
      hole.moveTo(x - WINDOW, sill)
      hole.lineTo(x + WINDOW, sill)
      hole.lineTo(x + WINDOW, spring)
      hole.absarc(x, spring, WINDOW, 0, Math.PI, false)
      face.holes.push(hole)
      box(s, [x - WINDOW - 0.02, x + WINDOW + 0.02], [ground + sill - 0.025, ground + sill], [z - 0.01, inFront + 0.014], P.sandstone)
      // slender iron glazing bars, the glass long gone
      const middle = z + THICK / 2
      box(s, [x - 0.005, x + 0.005], [ground + sill, ground + spring + WINDOW], [middle - 0.005, middle + 0.005], ironwork)
      box(s, [x - WINDOW, x + WINDOW], [ground + spring - 0.005, ground + spring + 0.005], [middle - 0.005, middle + 0.005], ironwork)
    }
  }
  s.add(new ExtrudeGeometry(face, { depth: THICK, bevelEnabled: false, curveSegments: high ? 8 : 4 }), brick, place)
  box(s, [-HALF, -0.16], [ground + 0.48, ground + 0.5], [z - 0.008, inFront + 0.01], P.sandstone)
  // a lamp at the foot of each pier washes up the brick
  for (let i = 0; i < 5; i++) {
    const x = -HALF + i * BAY + (i ? 0 : 0.05)
    box(s, [x - 0.025, x + 0.025], [ground, ground + 0.014], [inFront + 0.03, inFront + 0.045], P.bulb)
  }

  const leaves = high ? 420 : 90
  for (let i = 0; i < leaves; i++) {
    const x = -0.72 + (random() + random() - 1) * 0.42
    const y = random() * (skylineAt(x) + 0.02)
    const from = new Vector3(x, ground + y, inFront + 0.004)
    const tip = from.clone().add(new Vector3((random() - 0.5) * 0.05, -0.02 - random() * 0.025, 0.02 + random() * 0.02))
    leaf(s, from, tip, 0.034, lime)
  }
}

/** The old cast-iron columns, left standing in their grid with a beam across them for climbers. */
export function columnRow(s: Sculptor, xs: readonly number[], z: number, ground: number, height: number): void {
  for (const x of xs) {
    box(s, [x - 0.04, x + 0.04], [ground - 0.02, ground + 0.03], [z - 0.04, z + 0.04], P.sandstone)
    box(s, [x - 0.014, x + 0.014], [ground + 0.03, ground + height], [z - 0.014, z + 0.014], ironwork, { bevel: 0.005 })
    box(s, [x - 0.03, x + 0.03], [ground + height - 0.02, ground + height], [z - 0.03, z + 0.03], ironwork)
  }
  box(s, [xs[0] - 0.06, xs[xs.length - 1] + 0.06], [ground + height, ground + height + 0.03], [z - 0.018, z + 0.018], ironwork)
}
