import { type BufferGeometry, Vector3 } from 'three'
import type { Making, Setting } from './setting'

/** The room something is in, for the light: which of its sides are glass, and whose lamps it lives by at each x. */
export interface Room {
  /** Least x, y and z, and then the most. Null under the open sky. */
  bounds: readonly number[] | null
  /** Sides that let the day in: 0 to 5 as in `bounds`. */
  glazed: readonly number[]
  /** How far the roof reaches out beyond the glass, and how much of the daylight is let in past whatever stands before it. */
  eaves?: number
  lets?: number
  /** A skylight, as least x and z and then the most, with the height of the roof it is in. */
  skylight?: readonly [x0: number, z0: number, x1: number, z1: number, y: number]
  /** Which lamps, as a place in ROOMS. Between two of them where rooms run into one another. */
  zone: (x: number) => number
  /** The colour that its walls send back, and how much of it. */
  bounce: readonly [number, number, number]
}

/** Four numbers to a point, each from 0 to 255. `light` is the lamplight that reaches it and the daylight; `place` its lamps, the firelight, its polish and whether it is indoors; `day` what
 * the sky and the floors send it by day, and the sun through a skylight. */
export interface Baked { light: Uint8Array<ArrayBuffer>; place: Uint8Array<ArrayBuffer>; day: Uint8Array<ArrayBuffer> }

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

/** The same for the daylight, of which there is never more than 1. */
const squeezeDay = (value: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, value))))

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

type Tone = readonly [number, number, number]
/** What is seen through the glass by day: the sky, the underside of the roof, and the lit stone and water below. */
const SKY: Tone = [1, 0.97, 0.98]
const SOFFIT: Tone = [0.34, 0.27, 0.23]
const GROUND: Tone = [0.66, 0.58, 0.53]
/** Where the sun stands at noon, when it looks in at the skylights. */
const NOON = new Vector3(1, 15, -7).normalize()
/** How far apart the points are that a wall of glass shines from. */
const PANES: Record<Making, number> = { plain: 0.8, soft: 0.7, fine: 0.55 }
/** Eyes make up for much of the difference between the light at the glass and at the wall behind. */
const ADAPTS = 0.26

/** A small piece of glass or of lit floor, which shines the way it faces. */
interface Shine { x: number; y: number; z: number; face: Tone; area: number; tone: Tone | null; near: number }

const along = (from: number, to: number, apart: number) => {
  const count = Math.max(2, Math.ceil((to - from) / apart))
  return { step: (to - from) / count, at: Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 0.5)) / count) }
}

/** Where the day comes into a room: through its glass and skylight, and up again from the floor it has fallen on. */
function shines({ bounds, glazed, lets = 1, eaves = 0, skylight }: Room, making: Making): { glass: Shine[]; floor: Shine[] } {
  if (!bounds) return { glass: [], floor: [] }
  const [x0, y0, z0, x1, y1, z1] = bounds
  const [apart, heights] = [PANES[making], along(y0, y1, (y1 - y0) / 2)]
  const glass: Shine[] = []
  for (const side of glazed) {
    const front = side === 5
    const wide = front ? along(x0, x1, apart) : along(z0, z1, apart)
    const face: Tone = front ? [0, 0, -1] : [side === 0 ? 1 : -1, 0, 0]
    for (const a of wide.at) for (const y of heights.at) {
      glass.push({ x: front ? a : side === 0 ? x0 : x1, y, z: front ? z1 : a, face, area: wide.step * heights.step * lets, tone: null, near: 0.05 })
    }
  }
  if (skylight) {
    const wide = along(Math.max(x0, skylight[0]), Math.min(x1, skylight[2]), apart)
    if (wide.step > 0) for (const x of wide.at) glass.push({ x, y: y1 - 0.01, z: (skylight[1] + skylight[3]) / 2, face: [0, -1, 0], area: wide.step * (skylight[3] - skylight[1]), tone: SKY, near: 0.05 })
  }
  const [across, back] = [along(x0, x1, 0.5), along(z0, z1, 0.45)]
  const light = new Float32Array(3)
  const floor = across.at.flatMap((x) => back.at.map((z): Shine => {
    light.fill(0)
    for (const pane of glass) shineOn(light, 0, pane, x, y0, z, 0, 1, 0, y1, eaves)
    return { x, y: y0, z, face: [0, 1, 0], area: across.step * back.step, tone: [light[0] * 0.66, light[1] * 0.6, light[2] * 0.56], near: 0.12 }
  }))
  return { glass, floor }
}

/** Adds what one of them sends to a point that faces a way, and says whether that was anything at all. */
function shineOn(into: Float32Array, at: number, { x, y, z, face, area, tone, near }: Shine, ox: number, oy: number, oz: number, nx: number, ny: number, nz: number, top: number, eaves: number, blocked?: (dx: number, dy: number, dz: number) => boolean): void {
  const [dx, dy, dz] = [x - ox, y - oy, z - oz]
  const square = dx * dx + dy * dy + dz * dz
  const far = Math.sqrt(square) + 1e-6
  const falls = (nx * dx + ny * dy + nz * dz) / far
  const sent = -(face[0] * dx + face[1] * dy + face[2] * dz) / far
  if (falls <= 0 || sent <= 0) return
  const strength = (falls * sent * area) / (Math.PI * (square + near))
  if (strength < 0.0015 || blocked?.(dx, dy, dz)) return
  const from = tone ?? (dy < 0 ? GROUND : y + (dy / far / sent) * eaves > top ? SOFFIT : SKY)
  for (let k = 0; k < 3; k++) into[at + k] += strength * from[k]
}

/** How much of the noon sun falls on a point through a skylight. The slats of the ceiling below it are lit from behind. */
function sunThrough([x0, z0, x1, z1, y]: NonNullable<Room['skylight']>, ceiling: number, boxes: Boxes, ox: number, oy: number, oz: number, n: Vector3): number {
  if (oy > ceiling - 0.02) return ox > x0 && ox < x1 && oz > z0 - 0.02 && oz < z1 + 0.02 && n.y < -0.5 ? 0.35 : 0
  const falls = n.dot(NOON)
  if (falls <= 0) return 0
  const up = (y - oy) / NOON.y
  const [x, z] = [ox + NOON.x * up, oz + NOON.z * up]
  const within = Math.min(x - x0, x1 - x, z - z0, z1 - z)
  if (within <= 0) return 0
  const clear = meets(boxes, ox, oy, oz, inverse(NOON.x), inverse(NOON.y), inverse(NOON.z)) > (ceiling - 0.03 - oy) / NOON.y
  return clear ? falls * Math.min(1, within / 0.04) : 0
}

/** Goes through something that is made in pieces without a break. */
export function atOnce<T>(pieces: Generator<void, T>): T {
  for (;;) {
    const { done, value } = pieces.next()
    if (done) return value
  }
}

/** Points whose light is worked out at a time, which takes a few hundredths of a second at most. */
const AT_A_TIME = 400

/** Works out the light of the lamps, the fire and the day at every point of what stands in a room, a few points at a time. */
export function* bake(geometry: BufferGeometry, { shades, lamps }: Setting, room: Room, making: Making, polish: (y: number, up: number) => number): Generator<void, Baked> {
  const { bounds, glazed, zone, bounce, eaves = 0, skylight } = room
  const positions = geometry.getAttribute('position').array
  const normals = geometry.getAttribute('normal').array
  const count = positions.length / 3
  const rays = RAYS[making]
  const [light, place, daylight] = [new Uint8Array(count * 4), new Uint8Array(count * 4), new Uint8Array(count * 4)]
  const sky = new Float32Array(count * 3)
  const { glass, floor } = shines(room, making)
  const meanDay = [0, 0, 0]
  const warm = new Float32Array(count * 3)
  const open = new Float32Array(count)
  const [n, side, over, ray] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const mean = [0, 0, 0]
  const boxes = Float64Array.from(shades.flatMap((box) => box.map((edge, k) => edge + (k < 3 ? SHRUNK : -SHRUNK))))

  for (let i = 0; i < count; i++) {
    if (i % AT_A_TIME === AT_A_TIME - 1) yield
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

    if (bounds) {
      for (const pane of glass) shineOn(sky, at, pane, ox, oy, oz, n.x, n.y, n.z, bounds[4], eaves, (dx, dy, dz) => meets(boxes, ox, oy, oz, inverse(dx), inverse(dy), inverse(dz), 0.97) < 0.97)
      for (let k = 0; k < 3; k++) meanDay[k] += Math.min(sky[at + k], 1) / count
      for (const patch of floor) shineOn(sky, at, patch, ox, oy, oz, n.x, n.y, n.z, bounds[4], eaves)
      if (skylight) daylight[i * 4 + 3] = squeezeDay(sunThrough(skylight, bounds[4], boxes, ox, oy, oz, n))
    }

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
      // on the terrace a roof or a wall in the way sends some of it back
      if (!bounds) for (let c = 0; c < 3; c++) sky[at + c] += (seen ? (ray.y > 0 ? SKY : GROUND)[c] * (ray.z > 0 ? 0.8 : 0.45) : SOFFIT[c] * 1.3) / rays
    }
    open[i] = clear / rays
    light[i * 4 + 3] = Math.round(255 * Math.min(1, day / rays + 0.1 * open[i]))
    const across = Math.max(0, zone(positions[at]))
    place[i * 4] = Math.round(across * ZONE_STEPS)
    place[i * 4 + 1] = squeeze(fire)
    if (bounds) place[i * 4 + 3] = 255
    place[i * 4 + 2] = Math.round(255 * polish(positions[at + 1], n.y))
  }
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) {
    light[i * 4 + k] = squeeze((warm[i * 3 + k] * (0.55 + 0.45 * open[i])) + mean[k] * bounce[k] * open[i] ** 1.5)
  }
  for (let i = 0; i < count; i++) {
    const at = i * 3
    const full = [0, 1, 2].map((k) => sky[at + k] + meanDay[k] * (bounce[k] + 0.12) * open[i])
    const eased = bounds ? Math.max(1e-4, full[1]) ** -ADAPTS * 0.8 : 1
    for (let k = 0; k < 3; k++) daylight[i * 4 + k] = squeezeDay(full[k] * eased)
  }
  return { light, place, day: daylight }
}
