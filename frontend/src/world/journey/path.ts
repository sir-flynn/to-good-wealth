import { MathUtils, Matrix4, type PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { EARTH } from '../globe/enamel'
import type { Lens } from '../planet/planet'

const { clamp, lerp } = MathUtils
const RAD = Math.PI / 180
const UP = new Vector3(0, 1, 0)
const X = new Vector3(1, 0, 0)
const ease = (t: number) => t * t * (3 - 2 * t)
const nearest = (from: number, to: number) => from + (((to - from) % 360) + 540) % 360 - 180
const away = (azimuth: number, elevation: number) => new Vector3(
  Math.sin(azimuth * RAD) * Math.cos(elevation * RAD), Math.sin(elevation * RAD), Math.cos(azimuth * RAD) * Math.cos(elevation * RAD),
)
const anglesOf = ({ x, y, z }: Vector3) => ({ azimuth: Math.atan2(x, z) / RAD, elevation: Math.asin(clamp(y, -1, 1)) / RAD })
/** A spot of the picture: from -1 to 1 across it and up it. */
type Mark = readonly [x: number, y: number]
const mix = (a: Mark, b: Mark, t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]

/** The camera leans from above until the country fills the picture, and then steadily down to the place's own level. */
const LEAN = { from: 5.2e5, elevation: 63, azimuth: 5 }
/** How high it hangs over the globe on the board. */
const OVER_BOARD = 34
/** The globe has finished turning when this many of its radii are left. */
const TURNED_BY = 2.3
/** From which side, and how steeply, a globe that has been turned to a place shows it: looked down upon, with the world falling away behind. */
const SHOWN = { azimuth: 16, elevation: 57 }

/** A camera, how it is turned, and its lens. For the board all of it is in the board's units, and for the place in metres on the map. */
export interface Sight { position: Vector3; quaternion: Quaternion; fov: number; shift: Mark }
/** What the globe is: in the board's units, and in the board's axes. */
export interface Ball {
  centre: Vector3
  radius: number
  /** The turn that lays the place's own axes on the ball as it stands when the journey begins. */
  site: Quaternion
}

/** Everything about the camera at one point of the way. */
export interface Looking {
  /** Metres to go. */
  left: number
  lens: Lens
  elevation: number
  /** The camera from what it aims at, in metres, and how it is turned, both in the place's axes. */
  eye: Vector3
  turn: Quaternion
  /** What it aims at, in metres on the map. */
  at: Vector3
  /** How the place's axes lie on the board, and how far round the stand has turned, in radians. */
  site: Quaternion
  stand: number
  /** The same camera over the board, in its units: from its middle, how it is turned, and how far it has to go. */
  world: { eye: Vector3; turn: Quaternion; left: number }
}

export interface Path {
  /** How often the way left shrinks by the same factor, whatever its length. */
  readonly span: number
  at(share: number): Looking
}

/** The turn of a level camera that sees what lies in the direction -`out` at a spot of the picture, without rolling. */
function levelled(out: Vector3, spot: Mark, { fov, aspect, shift: [sx, sy] }: Lens): Quaternion {
  const t = Math.tan((fov * RAD) / 2)
  const ray = new Vector3((spot[0] - sx * 2) * t * aspect, (spot[1] + sy * 2) * t, -1).normalize()
  const pitch = Math.atan2(-ray.z, ray.y) - Math.acos(clamp(-out.y / Math.hypot(ray.y, ray.z), -1, 1))
  const turn = new Quaternion().setFromAxisAngle(X, pitch)
  ray.applyQuaternion(turn)
  return turn.premultiply(new Quaternion().setFromAxisAngle(UP, Math.atan2(-out.x, -out.z) - Math.atan2(ray.x, ray.z)))
}

/** Where in the picture a point is seen. */
export function spotOf(point: Vector3, { position, quaternion, fov, shift }: Sight, aspect: number): [number, number] {
  const t = Math.tan((fov * RAD) / 2)
  const seen = point.clone().sub(position).applyQuaternion(quaternion.clone().invert())
  return [seen.x / -seen.z / t / aspect + shift[0] * 2, seen.y / -seen.z / t - shift[1] * 2]
}

export const sightOf = ({ position, quaternion, fov, view }: PerspectiveCamera): Sight => ({
  position: position.clone(), quaternion: quaternion.clone(), fov, shift: view ? [-view.offsetX / view.fullWidth, -view.offsetY / view.fullHeight] : [0, 0],
})

/** How the place's axes lie once the globe has turned to show it to a camera, with north upwards. */
export function shown(camera: Vector3, centre: Vector3): Quaternion {
  const { azimuth } = anglesOf(camera.clone().sub(centre).normalize())
  const up = away(azimuth + SHOWN.azimuth, SHOWN.elevation)
  const east = new Vector3().crossVectors(UP, up).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(east, up, new Vector3().crossVectors(east, up)))
}

/**
 * The one camera move from the board to a place, and back. Nothing is cut: the distance left shrinks by the same factor each second while the
 * place stays on one spot of the picture, which drifts slowly from where it was on the globe to where it will be at the end.
 */
export function plotPath(ball: Ball, seat: Sight, door: Sight & { at: Vector3 }, aspect: number): Path {
  const metres = EARTH / ball.radius
  const placeOn = (site: Quaternion) => UP.clone().applyQuaternion(site).multiplyScalar(ball.radius).add(ball.centre)
  const start = ball.site.clone()
  const first = placeOn(start)
  const out = seat.position.clone().sub(first)
  const back = door.position.clone().sub(door.at)
  const from = anglesOf(out.clone().normalize())
  const to = anglesOf(back.clone().normalize())
  const spots = [spotOf(first, seat, aspect), spotOf(door.at, door, aspect)] as const
  const [far, close] = [Math.log(out.length() * metres), Math.log(back.length())]
  const settled = Math.min(far - 0.4, Math.log(TURNED_BY * EARTH))

  return {
    span: far - close,
    at(share) {
      const scale = lerp(far, close, share)
      const left = Math.exp(scale)
      const drift = ease(share)
      const spot = mix(spots[0], spots[1], drift)
      const lens: Lens = { fov: lerp(seat.fov, door.fov, drift), aspect, shift: mix(seat.shift, door.shift, drift) }

      const down = clamp((Math.log(LEAN.from) - scale) / (Math.log(LEAN.from) - close), 0, 1)
      const lean = down ** 1.25 * (1 - down) + down * down
      const elevation = lerp(LEAN.elevation, to.elevation, lerp(down, lean, 0.25))
      const eye = away(lerp(LEAN.azimuth, nearest(LEAN.azimuth, to.azimuth), ease(down)), elevation)
      const turn = levelled(eye, spot, lens)

      const turned = ease(clamp((far - scale) / (far - settled), 0, 1))
      const over = away(from.azimuth, lerp(from.elevation, OVER_BOARD, ease(clamp(turned * 1.5, 0, 1))))
      const overTurn = levelled(over, spot, lens)
      const site = overTurn.clone().multiply(turn.clone().invert())
      if (turned < 1) site.copy(start.clone().slerp(site, turned))
      return {
        left, lens, elevation, turn, at: door.at, site, eye: eye.multiplyScalar(left),
        stand: nearest(0, from.azimuth) * RAD * turned,
        world: { eye: over.multiplyScalar(left / metres).add(placeOn(site)), turn: overTurn, left: left / metres },
      }
    },
  }
}
