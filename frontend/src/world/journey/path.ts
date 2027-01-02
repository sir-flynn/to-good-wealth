import { MathUtils, Matrix4, type PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { EARTH } from '../globe/enamel'
import type { Lens } from '../planet/planet'
import type { Ground } from '../places/kit/land/survey'
import { atOnce, type Pieces } from './pieces'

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
export const LEAN = { from: 5.2e5, elevation: 63, azimuth: 5 }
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

/** From what the camera aims at towards the camera, when it is exp(`scale`) metres from a place and comes to rest exp(`close`) from it, seen from `to`. */
export function leaning(scale: number, close: number, to: { azimuth: number; elevation: number }): Vector3 {
  const down = clamp((Math.log(LEAN.from) - scale) / (Math.log(LEAN.from) - close), 0, 1)
  const lean = down ** 1.25 * (1 - down) + down * down
  return away(lerp(LEAN.azimuth, nearest(LEAN.azimuth, to.azimuth), ease(down)), lerp(LEAN.elevation, to.elevation, lerp(down, lean, 0.25)))
}

/** So many metres it may climb for each that it goes from where it comes to rest, and no steeper, however close behind it a wall stands. */
const CLIMBS = 3
/** Metres: what stands nearer than this was seen to when that spot was chosen. */
const STANDS = 1
/** The most degrees that the camera is lifted over what stands on its way, in how many of the steps in which the way left grows by e, and in how many it comes down again. */
const [MOST_LIFT, RISES_IN, SINKS_IN] = [64, [0.08, 0.1, 0.15, 0.25, 0.35, 0.5, 0.7, 1, 1.4], 2]
/** How far off it is still looked for, in metres, and how closely. */
const [LOOKED_FOR, CLOSELY] = [Math.log(9000), 0.02]
/** So many degrees are tried in one piece of the work. */
const AT_A_TIME = 4

/** How much of the way a lift of one radian takes, beside a way in which what is left grows by e, and over how much of it the camera slows down for that. */
const [GENTLY, SLOWS_IN] = [2, 0.08]

/** How many degrees higher than usual the camera goes at each distance, the most of them, and in how much of the last of the way it comes down by them. */
interface Lift { at(scale: number): number; most: number; rise: number }

/**
 * How many degrees higher than usual the camera goes at each distance, so that it clears whatever `over` says stands on the way, as with a house right
 * behind somebody who looks across a street. It is one gentle rise and fall, and nothing at all where the camera comes to rest.
 */
function* liftOver(over: Ground, door: Sight & { at: Vector3 }, close: number, usual: (scale: number) => Vector3): Pieces<Lift | null> {
  const needs: [scale: number, degrees: number][] = []
  const { position } = door
  const clears = (spot: Vector3) => {
    const gone = spot.distanceTo(position)
    return gone < STANDS || spot.y > Math.min(over(spot.x, spot.z), position.y + CLIMBS * gone)
  }
  for (let scale = close + CLOSELY; scale < LOOKED_FOR; scale += CLOSELY) {
    const leant = anglesOf(usual(scale))
    let up = 0
    while (up < MOST_LIFT && leant.elevation + up < 85 && !clears(spotOn(leant, scale, up, door.at))) if (++up % AT_A_TIME === 0) yield
    if (up) needs.push([scale, up])
    yield
  }
  if (!needs.length) return null
  const [last] = needs[needs.length - 1]
  const ways = RISES_IN.map((rise) => [Math.max(...needs.map(([scale, up]) => up / ease(clamp((scale - close) / rise, 0, 1)))), rise] as const)
  const along = ([up, rise]: readonly [number, number]): Lift => {
    const most = Math.min(up, MOST_LIFT)
    return { most, rise, at: (scale) => most * ease(clamp((scale - close) / rise, 0, 1)) * (1 - ease(clamp((scale - last) / SINKS_IN, 0, 1))) }
  }
  const [gentlest] = ways.filter(([up]) => up <= MOST_LIFT).sort((a, b) => a[0] / a[1] - b[0] / b[1])
  if (gentlest) return along(gentlest)
  // nothing clears all of it, so it is the one that goes through least, and of two such the gentler
  const tried: { lift: Lift; through: number }[] = []
  for (const lift of ways.map(along)) tried.push({ lift, through: yield* under(clears, door, close, usual, lift.at) })
  return tried.sort((a, b) => a.through - b.through || b.lift.rise - a.lift.rise)[0].lift
}

/**
 * How far along the way the camera is at each distance. Usually that is how often what is left has grown by e since it came to rest. Where it has to come
 * down steeply at the very end, as with a house right behind it, it takes its time over that, or whoever arrives would be thrown.
 */
function paced(lift: Lift | null, close: number): { passed(scale: number): number; scaleAt(passed: number, far: number): number } {
  const slower = lift ? Math.max(0, GENTLY * lift.most * RAD / lift.rise - 1) : 0
  if (!lift || !slower) return { passed: (scale) => scale - close, scaleAt: (passed) => passed + close }
  const passed = (scale: number) => {
    const [gone, t] = [scale - close, clamp((scale - close - lift.rise) / SLOWS_IN, 0, 1)]
    return gone + slower * (Math.min(gone, lift.rise) + SLOWS_IN * (t - t ** 3 + t ** 4 / 2))
  }
  return {
    passed,
    scaleAt(wanted, far) {
      let [low, high] = [close, far]
      for (let i = 0; i < 40; i++) {
        const middle = (low + high) / 2
        if (passed(middle) < wanted) low = middle
        else high = middle
      }
      return (low + high) / 2
    },
  }
}

/** Where the camera is on its way, `up` degrees higher than it usually leans there. */
function spotOn({ azimuth, elevation }: ReturnType<typeof anglesOf>, scale: number, up: number, at: Vector3): Vector3 {
  return away(azimuth, up ? Math.max(elevation, Math.min(85, elevation + up)) : elevation).multiplyScalar(Math.exp(scale)).add(at)
}

/** How many metres of the last of the way are not clear. */
function* under(clears: (spot: Vector3) => boolean, { at, position }: Sight & { at: Vector3 }, close: number, usual: (scale: number) => Vector3, lift: (scale: number) => number): Pieces<number> {
  let [metres, last] = [0, position]
  for (let scale = close + CLOSELY; scale < LOOKED_FOR; scale += CLOSELY) {
    const spot = spotOn(anglesOf(usual(scale)), scale, lift(scale), at)
    if (!clears(spot)) metres += spot.distanceTo(last)
    last = spot
    yield
  }
  return metres
}

export interface Path {
  /** How often the way left shrinks by the same factor, whatever its length, and more where the camera slows down to come over something. */
  readonly span: number
  at(share: number): Looking
  /** The share at which what is left has grown by e this often since it came to rest, however slowly the camera goes there. */
  before(often: number): number
  /** How many metres of it lie lower than this, such as in a hill or a house that it could not be lifted over. The first step from where it comes to rest does not count. */
  through(what: Ground): number
  /** The same, a piece at a time. */
  throughInPieces(what: Ground): Pieces<number>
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
 * place stays on one spot of the picture, which drifts slowly from where it was on the globe to where it will be at the end. `over` is how high it has
 * to be at a spot of the map, in metres: it stays above that both ways.
 */
export const plotPath = (...way: Parameters<typeof plotInPieces>): Path => atOnce(plotInPieces(...way))

/** The same way, worked out a piece at a time. */
export function* plotInPieces(ball: Ball, seat: Sight, door: Sight & { at: Vector3 }, aspect: number, over?: Ground): Pieces<Path> {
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
  const usually = (scale: number) => leaning(scale, close, to)
  const lift = over ? yield* liftOver(over, door, close, usually) : null
  const pace = paced(lift, close)
  const span = pace.passed(far)
  const throughInPieces = (what: Ground) => under((spot) => spot.distanceTo(door.position) < STANDS || spot.y > what(spot.x, spot.z), door, close, usually, lift?.at ?? (() => 0))

  return {
    span,
    before: (often) => 1 - pace.passed(close + often) / span,
    throughInPieces,
    through: (what) => atOnce(throughInPieces(what)),
    at(share) {
      const scale = span === far - close ? lerp(far, close, share) : share <= 0 ? far : share >= 1 ? close : pace.scaleAt((1 - share) * span, far)
      const left = Math.exp(scale)
      const drift = ease(share)
      const spot = mix(spots[0], spots[1], drift)
      const lens: Lens = { fov: lerp(seat.fov, door.fov, drift), aspect, shift: mix(seat.shift, door.shift, drift) }

      const usual = leaning(scale, close, to)
      const { azimuth, elevation: low } = anglesOf(usual)
      const lifted = lift?.at(scale) ?? 0
      const elevation = lifted ? Math.max(low, Math.min(85, low + lifted)) : low
      const eye = lifted ? away(azimuth, elevation) : usual
      const turn = levelled(eye, spot, lens)

      const turned = ease(clamp((far - scale) / (far - settled), 0, 1))
      const above = away(from.azimuth, lerp(from.elevation, OVER_BOARD, ease(clamp(turned * 1.5, 0, 1))))
      const aboveTurn = levelled(above, spot, lens)
      const site = aboveTurn.clone().multiply(turn.clone().invert())
      if (turned < 1) site.copy(start.clone().slerp(site, turned))
      return {
        left, lens, elevation, turn, at: door.at, site, eye: eye.multiplyScalar(left),
        stand: nearest(0, from.azimuth) * RAD * turned,
        world: { eye: above.multiplyScalar(left / metres).add(placeOn(site)), turn: aboveTurn, left: left / metres },
      }
    },
  }
}
