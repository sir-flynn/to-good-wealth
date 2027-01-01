import { type BufferGeometry, Vector3 } from 'three'
import type { Making, Setting } from './setting'

/** The room something is in, for the light: which of its sides are glass, and whose lamps it lives by at each x. */
export interface Room {
  /** Least x, y and z, and then the most. Null under the open sky. */
  bounds: readonly number[] | null
  /** Sides that let the day in: 0 to 5 as in `bounds`. */
  glazed: readonly number[]
  /** Which lamps, as a place in ROOMS. Between two of them where rooms run into one another. */
  zone: (x: number) => number
  /** The colour that its walls send back, and how much of it. */
  bounce: readonly [number, number, number]
}

/** Four numbers to a point, each from 0 to 255. `light` is the lamplight that reaches it and the daylight; `place` its lamps, the firelight, its polish and whether it is indoors. */
export interface Baked { light: Uint8Array<ArrayBuffer>; place: Uint8Array<ArrayBuffer> }

export const MOST_LIGHT = 4
/** Steps between two rooms. */
export const ZONE_STEPS = 16
const RAYS: Record<Making, number> = { plain: 10, soft: 16, fine: 28 }
/** Within this, a surface darkens another. */
const NEAR = 0.32
const LIFT = 0.004
/** A little smaller than they are, so that what stands against a box is not in it. */
const SHRUNK = 0.003
const GOLDEN = 2.399963

const squeeze = (value: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, value) / MOST_LIGHT)))

/** Six numbers to a box: least x, y and z, and then the most. */
type Boxes = Float64Array

/**
 * How far a ray goes before it meets one of the boxes, or Infinity; with `until`, the first that is nearer than that will do. A box it begins in is
 * left out, as a shelf would otherwise be dark for touching the wall. It is asked millions of times, so it makes nothing.
 */
function meets(boxes: Boxes, ox: number, oy: number, oz: number, ix: number, iy: number, iz: number, until = 0): number {
  let first = Infinity
  for (let i = 0; i < boxes.length; i += 6) {
    let near = (boxes[ix > 0 ? i : i + 3] - ox) * ix
    let far = (boxes[ix > 0 ? i + 3 : i] - ox) * ix
    if (far <= 0 || near >= first) continue
    const y0 = (boxes[iy > 0 ? i + 1 : i + 4] - oy) * iy
    const y1 = (boxes[iy > 0 ? i + 4 : i + 1] - oy) * iy
    if (y0 > near) near = y0
    if (y1 < far) far = y1
    if (near >= far) continue
    const z0 = (boxes[iz > 0 ? i + 2 : i + 5] - oz) * iz
    const z1 = (boxes[iz > 0 ? i + 5 : i + 2] - oz) * iz
    if (z0 > near) near = z0
    if (z1 < far) far = z1
    if (near > 0 && near < far && near < first) {
      first = near
      if (first < until) return first
    }
  }
  return first
}

const inverse = (value: number) => 1 / (Math.abs(value) < 1e-7 ? 1e-7 : value)

/** Works out the light of the lamps, the fire and the day at every point of what stands in a room. */
export function bake(geometry: BufferGeometry, { shades, lamps }: Setting, { bounds, glazed, zone, bounce }: Room, making: Making, polish: (y: number, up: number, z: number) => number): Baked {
  const positions = geometry.getAttribute('position').array
  const normals = geometry.getAttribute('normal').array
  const count = positions.length / 3
  const rays = RAYS[making]
  const [light, place] = [new Uint8Array(count * 4), new Uint8Array(count * 4)]
  const warm = new Float32Array(count * 3)
  const open = new Float32Array(count)
  const [n, side, over, ray] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const mean = [0, 0, 0]
  const boxes = Float64Array.from(shades.flatMap((box) => box.map((edge, k) => edge + (k < 3 ? SHRUNK : -SHRUNK))))

  for (let i = 0; i < count; i++) {
    const at = i * 3
    n.set(normals[at], normals[at + 1], normals[at + 2])
    const [ox, oy, oz] = [positions[at] + n.x * LIFT, positions[at + 1] + n.y * LIFT, positions[at + 2] + n.z * LIFT]
    let fire = 0
    for (const lamp of lamps) {
      const [dx, dy, dz] = [lamp.at.x - ox, lamp.at.y - oy, lamp.at.z - oz]
      const square = dx * dx + dy * dy + dz * dz
      const far = Math.sqrt(square) + 1e-6
      const facing = (n.x * dx + n.y * dy + n.z * dz) / far
      const falls = (facing + 0.12) / 1.12 // lamps are not points, so it goes a little way round a corner
      if (falls <= 0) continue
      const shaped = lamp.down === 0 ? 1 : Math.max(0, 1 - Math.abs(lamp.down) + lamp.down * (dy / far)) ** 1.6
      const strength = (falls * shaped) / (square + lamp.size * lamp.size)
      if (strength * Math.max(...lamp.light) < 0.004) continue
      const [ix, iy, iz] = [inverse(dx), inverse(dy), inverse(dz)]
      if (meets(boxes, ox, oy, oz, ix, iy, iz, 0.97) < 0.97) continue
      if (lamp.fire) fire += strength * lamp.light[0]
      else for (let k = 0; k < 3; k++) warm[at + k] += strength * lamp.light[k]
    }
    for (let k = 0; k < 3; k++) mean[k] += Math.min(warm[at + k], 1.5) / count

    side.set(0, 1, 0)
    if (Math.abs(n.y) > 0.9) side.set(1, 0, 0)
    side.cross(n).normalize()
    over.crossVectors(n, side)
    let [clear, day] = [0, 0]
    for (let k = 0; k < rays; k++) {
      const r = Math.sqrt((k + 0.5) / rays)
      ray.copy(n).multiplyScalar(Math.sqrt(1 - r * r)).addScaledVector(side, r * Math.cos(k * GOLDEN)).addScaledVector(over, r * Math.sin(k * GOLDEN))
      const [ix, iy, iz] = [inverse(ray.x), inverse(ray.y), inverse(ray.z)]
      let hit = meets(boxes, ox, oy, oz, ix, iy, iz)
      let seen = hit === Infinity
      if (bounds) {
        const exits = [((ix > 0 ? bounds[3] : bounds[0]) - ox) * ix, ((iy > 0 ? bounds[4] : bounds[1]) - oy) * iy, ((iz > 0 ? bounds[5] : bounds[2]) - oz) * iz]
        const axis = exits.indexOf(Math.min(...exits))
        const wall = axis + ([ix, iy, iz][axis] > 0 ? 3 : 0)
        if (glazed.includes(wall)) seen &&= true
        else {
          hit = Math.min(hit, Math.max(0, exits[axis]))
          seen = false
        }
      }
      clear += hit >= NEAR ? 1 : hit / NEAR
      if (seen) day += ray.y > -0.05 ? 1 : 0.4
    }
    open[i] = clear / rays
    light[i * 4 + 3] = Math.round(255 * Math.min(1, day / rays + 0.1 * open[i]))
    const across = Math.max(0, zone(positions[at]))
    place[i * 4] = Math.round(across * ZONE_STEPS)
    place[i * 4 + 1] = squeeze(fire)
    if (bounds) place[i * 4 + 3] = 255
    place[i * 4 + 2] = Math.round(255 * polish(positions[at + 1], n.y, positions[at + 2]))
  }
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) {
    light[i * 4 + k] = squeeze((warm[i * 3 + k] * (0.55 + 0.45 * open[i])) + mean[k] * bounce[k] * open[i] ** 1.5)
  }
  return { light, place }
}
