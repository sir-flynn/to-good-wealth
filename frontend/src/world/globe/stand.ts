import { type BufferGeometry, ExtrudeGeometry, LatheGeometry, Shape, TorusGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PLINTH_TOP } from '../../scene/globe/standGeometry'
import { GLOBE } from '../../scene/layout'

const RAD = Math.PI / 180
type Point = [radius: number, y: number]

/** Everything here is measured in radii of the ball, from its middle. */
const FLOOR = GLOBE.centre / GLOBE.radius - PLINTH_TOP

/** The two edges of the lit band. */
export const BAND: { low: Point; top: Point } = { low: [1.135, -0.53], top: [1.075, -0.21] }
const RIM = 0.026
export const HOOP = { radius: 1.055, tube: 0.013 }
const FINS = 16

/** The stand is made twice: for when it fills the picture, and with a third as many triangles for when it is a small thing on a table. */
interface Cut { round: number; tube: number; hoop: [tube: number, round: number]; foot: number; finial: number; fin: number; bevel: boolean }
const CLOSE: Cut = { round: 160, tube: 12, hoop: [10, 200], foot: 96, finial: 28, fin: 14, bevel: true }
const FAR: Cut = { round: 96, tube: 6, hoop: [6, 80], foot: 48, finial: 12, fin: 6, bevel: false }

const turned = (line: Point[], sides: number) => new LatheGeometry(line.map(([r, y]) => new Vector2(r, y)), sides, 0)

/** One of the fins that hold the ball as a fluted cup, on edge and thicker towards its foot. */
function fin(i: number, { fin: steps, bevel: bevelled }: Cut): BufferGeometry {
  const [from, to, inner] = [-72 * RAD, -26 * RAD, 1.035]
  const strong = i % 4 === 0
  const at = (radius: number, step: number): [number, number] => {
    const angle = from + ((to - from) * step) / steps
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  }
  const outline = new Shape()
  for (let step = 0; step <= steps; step++) outline[step ? 'lineTo' : 'moveTo'](...at(inner, step))
  for (let step = steps; step >= 0; step--) outline.lineTo(...at(inner + (strong ? 0.085 : 0.06) * (1 - (step / steps) * 0.55), step))
  const depth = strong ? 0.05 : 0.026
  const bevel = bevelled ? { bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 } : { bevelEnabled: false }
  return new ExtrudeGeometry(outline, { depth, curveSegments: 1, ...bevel }).translate(0, 0, -depth / 2).rotateY(((i + 0.5) / FINS) * 2 * Math.PI)
}

/** The enamel the name is on, round once from the front, for a picture that repeats. */
export const buildBand = (close: boolean) => turned([BAND.low, BAND.top], close ? 192 : FAR.round)

/** All that is of gilded bronze: rims, cup, foot, the hoop that frames the world, and its finial. */
export function buildMetal(close: boolean): BufferGeometry {
  const cut = close ? CLOSE : FAR
  const { low, top } = BAND
  const rim = (radius: number, y: number, tube: number) => new TorusGeometry(radius, tube, cut.tube, cut.round).rotateX(Math.PI / 2).translate(0, y, 0)
  const foot: Point[] = [
    [0.78, 0], [0.78, 0.03], [0.755, 0.04], [0.66, 0.042], [0.655, 0.072], [0.635, 0.08], [0.55, 0.082], [0.545, 0.112], [0.52, 0.12],
    [0.4, 0.125], [0.33, 0.16], [0.31, 0.2], [0.34, 0.24], [0.2, 0.26],
  ]
  const finial: Point[] = [[0.001, 1.19], [0.03, 1.145], [0.034, 1.118], [0.02, 1.1], [0.026, 1.075], [0.05, 1.065], [0.05, 1.05], [0.001, 1.045]]
  const parts: BufferGeometry[] = [
    rim(low[0], low[1], RIM), rim(low[0] - 0.004, low[1] + 0.04, 0.009), rim(top[0], top[1], RIM), rim(top[0] + 0.024, top[1] - 0.034, 0.009),
    turned([top, [1.045, top[1] - 0.02], [1.045, low[1]], [low[0], low[1] - 0.01]], cut.round),
    ...Array.from({ length: FINS }, (_, i) => fin(i, cut)),
    turned(foot.map(([r, y]) => [r, y - FLOOR]), cut.foot),
    new TorusGeometry(HOOP.radius, HOOP.tube, ...cut.hoop),
    turned(finial, cut.finial),
  ]
  const plain = parts.map(part => {
    const loose = part.index ? part.toNonIndexed() : part
    for (const name of Object.keys(loose.attributes)) if (name !== 'position' && name !== 'normal') loose.deleteAttribute(name)
    if (loose !== part) part.dispose()
    return loose
  })
  const metal = mergeGeometries(plain)
  plain.forEach(part => part.dispose())
  return metal
}
