import { Matrix4, Vector3 } from 'three'
import { rod } from '../../../models/kit/shapes/solids'
import { turned } from '../../../models/kit/turned/crisp'
import { box, type Span } from '../../../models/sculpt/box'
import { finish } from '../../../models/sculpt/finish'
import type { Sculptor } from '../../../models/sculpt/Sculptor'
import { brass, paleBrass } from '../light/solid'
import { BALCONY } from '../seats'
import type { Panes } from './panes'

/** The face of the tower that the balcony hangs from, and where the corner of the tower is. */
export const TOWER = { x: 4.16, z: 0.5, wide: 44, deep: 44, foot: -300, top: 78, storey: 4, sill: 0.54 } as const
/** The door, as a stretch of that face. */
export const DOOR = [1.5, 3.5] as const

const { half, wall } = BALCONY
const steel = finish('#8a7458', 0.42, { metalness: 0.6 })
const PANELS = 3
const step = (half * 2) / PANELS

/** Floor, walls, rails and posts, and the two arms beneath that carry it all. */
export function frame(s: Sculptor, glass: Panes, sides: number) {
  const beam = (x: Span, y: Span, z: Span, of = brass, bevel = 0.008) => box(s, x, y, z, of, { bevel })
  // a channel all round, and slim joints between the nine panes of the floor
  for (const side of [-1, 1]) {
    beam([-half - 0.05, half + 0.05], [-0.15, 0.03], [side * half - 0.05, side * half + 0.05])
    beam([side * half - 0.05, side * half + 0.05], [-0.15, 0.03], [-half, half])
  }
  for (const at of [-step / 2, step / 2]) {
    beam([at - 0.022, at + 0.022], [-0.13, 0.006], [-half, half])
    beam([-half, half], [-0.13, 0.005], [at - 0.022, at + 0.022])
  }
  for (let i = 0; i < PANELS; i++) for (let j = 0; j < PANELS; j++) {
    const [x, z] = [-half + i * step + 0.03, -half + j * step + 0.03]
    glass.pane(new Vector3(x, 0, z + step - 0.06), new Vector3(step - 0.06, 0, 0), new Vector3(0, 0, -step + 0.06), 0.05)
  }
  // the walls, seen from the middle: ahead, behind, to the left, and to the right as far as the tower
  const run = (from: Vector3, to: Vector3, panels: number) => {
    const along = to.clone().sub(from).divideScalar(panels)
    const unit = along.clone().normalize()
    for (let i = 0; i < panels; i++) {
      const start = from.clone().addScaledVector(along, i).addScaledVector(unit, 0.07).setY(0.075)
      glass.pane(start, along.clone().addScaledVector(unit, -0.14), new Vector3(0, wall - 0.14, 0), 0.035)
      if (i > 0) post(s, from.clone().addScaledVector(along, i), 0.019, sides)
      for (const end of [0.1, along.length() - 0.1]) for (const y of [0.22, wall - 0.24]) { // clasps
        const at = from.clone().addScaledVector(along, i).addScaledVector(unit, end)
        box(s, [-0.025, 0.025], [-0.018, 0.018], [-0.018, 0.018], paleBrass, { bevel: 0.006, matrix: new Matrix4().makeRotationY(-Math.atan2(unit.z, unit.x)).setPosition(at.x, y, at.z) })
      }
    }
    rod(s, [from.x, wall, from.z], [to.x, wall, to.z], 0.029, brass, sides)
    rod(s, [from.x, 0.06, from.z], [to.x, 0.06, to.z], 0.014, brass, 6)
  }
  const [a, b, c, d] = [[-half, half], [-half, -half], [half, -half], [half, half]].map(([x, z]) => new Vector3(x, 0, z))
  run(a, b, PANELS)
  run(b, c, PANELS)
  run(c, new Vector3(half, 0, TOWER.z), 1)
  run(d, a, PANELS)
  for (const at of [a, b, c, d, new Vector3(half, 0, TOWER.z)]) corner(s, at, sides)
  // two arms, deep at the tower and slender at their tips
  for (const z of [-2.6, 2.6]) {
    for (const [x0, x1, h0, h1] of [[-half, 0, 0.07, 0.17], [0, half + 0.2, 0.17, 0.32]]) taper(s, [x0, x1], [h0, h1], z)
  }
  // the one that is out past the corner is carried by a third, which comes out of the tower's other face
  box(s, [half + 0.06, half + 0.32], [-0.5, -0.15], [-2.66, TOWER.z + 0.1], steel)
  steps(s, glass, sides)
}

/** A beam whose underside slopes. */
function taper(s: Sculptor, [x0, x1]: Span, [h0, h1]: readonly [number, number], z: number) {
  const [top, w] = [-0.15, 0.04]
  const at = (x: number, y: number, side: number) => new Vector3(x, y, z + side * w)
  const face = (p: Vector3[], n: Vector3) => s.quad(...(p.map(each => s.vertex(each, n, steel)) as [number, number, number, number]))
  face([at(x0, top - h0, 1), at(x1, top - h1, 1), at(x1, top, 1), at(x0, top, 1)], new Vector3(0, 0, 1))
  face([at(x1, top - h1, -1), at(x0, top - h0, -1), at(x0, top, -1), at(x1, top, -1)], new Vector3(0, 0, -1))
  face([at(x0, top - h0, -1), at(x1, top - h1, -1), at(x1, top - h1, 1), at(x0, top - h0, 1)], new Vector3(0, -1, 0))
  face([at(x0, top - h0, -1), at(x0, top - h0, 1), at(x0, top, 1), at(x0, top, -1)], new Vector3(-1, 0, 0))
}

function post(s: Sculptor, { x, z }: Vector3, r: number, sides: number) {
  turned(s, [[r * 2.1, 0.03], [r * 2.1, 0.045], [r, 0.06], [r, wall - 0.05], [r * 1.7, wall - 0.03]], Math.max(8, sides - 6), brass, { matrix: new Matrix4().setPosition(x, 0, z) })
}

function corner(s: Sculptor, { x, z }: Vector3, sides: number) {
  turned(s, [
    [0.072, -0.17], [0.072, 0.05], [0.055, 0.062], [0.044, 0.075], [0.044, wall - 0.06], [0.06, wall - 0.045], [0.06, wall + 0.035], [0.05, wall + 0.05],
    [0.022, wall + 0.06], [0.03, wall + 0.085], [0.022, wall + 0.112], [0, wall + 0.122],
  ], sides, brass, { matrix: new Matrix4().setPosition(x, 0, z), smooth: false })
}

/** Three treads of glass between brass strings, up to the door. */
function steps(s: Sculptor, glass: Panes, sides: number) {
  const [z0, z1] = DOOR
  for (let i = 0; i < 3; i++) {
    const [x0, x1, y] = [3.06 + i * 0.34, 3.4 + i * 0.34, (TOWER.sill / 3) * (i + 1)]
    glass.pane(new Vector3(x0, y, z1 - 0.06), new Vector3(x1 - x0 + 0.03, 0, 0), new Vector3(0, 0, z0 - z1 + 0.12), 0.04)
    for (const x of [x0, x1 + 0.02]) box(s, [x - 0.012, x + 0.012], [y - 0.035, y + 0.006], [z0 + 0.03, z1 - 0.03], brass, { bevel: 0.004 })
  }
  for (const z of [z0 + 0.03, z1 - 0.03]) {
    rod(s, [3, 0.02, z], [4.12, 0.56, z], 0.03, brass, 8)
    for (const [x, y] of [[3.06, 0.05], [3.6, 0.31], [4.08, 0.54]]) rod(s, [x, y, z], [x, y + 0.92, z], 0.014, brass, 8)
    rod(s, [3, 0.94, z], [4.14, 1.49, z], 0.022, brass, sides)
  }
  // the frame of the door, and its two leaves standing open
  const [foot, head] = [TOWER.sill, TOWER.sill + 2.75]
  const x = TOWER.x
  for (const z of [z0, z1]) box(s, [x - 0.07, x + 0.05], [foot - 0.06, head + 0.08], [z - 0.045, z + 0.045], brass, { bevel: 0.01 })
  box(s, [x - 0.07, x + 0.05], [head, head + 0.1], [z0, z1], brass, { bevel: 0.01 })
  box(s, [x - 0.1, x + 0.05], [foot - 0.06, foot], [z0, z1], brass, { bevel: 0.006 })
}
