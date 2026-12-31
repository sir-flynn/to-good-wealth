import { MathUtils, Spherical, Vector3 } from 'three'
import { frame, type Insets, type View, viewDirection } from '../camera/framing'
import type { Vec3 } from '../layout'
import type { Block, Grounds, Island } from './beacon/grounds'

type Over = ReturnType<NonNullable<Grounds['over']>>

/** Where the camera stands, what it looks at, and how far the lens is shifted to keep that clear of the panels. */
export interface Pose { position: Vector3; target: Vector3; shiftX: number; shiftY: number }
export interface Room { width: number; height: number; insets: Insets }

export interface Angle {
  name: string
  /** Radians round from the front, and up. */
  turn: number
  up: number
  /** How much further off than would just fit it in. */
  far: number
  /** Radians a second that it goes on round. */
  drift: number
}

/** Taken one after another, so that nobody is shown two things alike. The first is the one that explains itself best. */
export const ANGLES: readonly Angle[] = [
  { name: 'over the square', turn: -0.45, up: 0.5, far: 1.25, drift: 0.02 },
  { name: 'low from the water', turn: 0.3, up: 0.2, far: 1.7, drift: 0.015 },
  { name: 'along the street', turn: 1.0, up: 0.34, far: 1.2, drift: -0.02 },
  { name: 'from the doorstep of the home', turn: -0.95, up: 0.28, far: 1.3, drift: 0.02 },
  { name: 'round the crown', turn: 0.65, up: 0.6, far: 1.5, drift: -0.07 },
  { name: 'from the roof opposite', turn: 0.12, up: 0.42, far: 1.35, drift: 0.02 },
  { name: 'back to the board', turn: 2.6, up: 0.4, far: 1.8, drift: -0.02 },
]
/** The whole town, from the water in front of it. */
const FROM_THE_WATER: Angle = { name: 'the whole town', turn: 0.35, up: 0.24, far: 1, drift: 0.03 }

/** Radians the camera is raised at a time until nothing stands in its way, how far before another angle is tried, and the most of all. */
const RAISE = 0.06
const RAISED_ENOUGH = 0.3
const RAISED_MOST = 0.66
/** The lens keeps this far from every roof, in the board's units. */
const CLEAR = 0.35
/** The near end of the way is the building itself. */
const LOOKED_AT = 0.8
/** Towards somebody else's town: how far round the board, how much nearer, how high, and how far from the board to their town it looks. */
const LEANS = { round: 0.72, near: 0.85, up: 0.3, to: 0.3 }

const boxOf = ({ wide, deep, high }: Block, turn: number, base: number): Vec3[] =>
  [-1, 1].flatMap((side) => [0, 1].flatMap((back) => [0, high - base].map((y): Vec3 => {
    const [x, z] = [(side * wide) / 2, -back * deep]
    return [x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn)]
  })))

function viewOfBlock(block: Block, angle: Angle, round: number): View {
  return { azimuth: block.turn + angle.turn + round, elevation: angle.up, centre: block.at.toArray(), nearest: 2.6, points: boxOf(block, block.turn, block.at.y), sink: 0.15 }
}
function viewOfTown({ at, turn, reach, high }: Island, angle: Angle, round: number): View {
  const points = [0, 1, 2, 3].flatMap((i): Vec3[] => { const a = (i * Math.PI) / 2; return [[Math.cos(a) * reach, 0, Math.sin(a) * reach], [Math.cos(a) * reach * 0.5, high, Math.sin(a) * reach * 0.5]] })
  return { azimuth: turn + angle.turn + round, elevation: angle.up, centre: at.toArray(), nearest: 5, points, sink: 0.15 }
}

/** Whether anything in the town stands between the camera and what it looks at, or round the camera itself. */
export function isBlocked(position: Vector3, target: Vector3, over: Over): boolean {
  const point = new Vector3()
  for (let i = 0; i <= 24; i++) {
    const share = (i / 24) * LOOKED_AT
    point.lerpVectors(position, target, share)
    if (over(point.x, point.z) > point.y - (i < 3 ? CLEAR : 0.02)) return true
  }
  return false
}

export interface Sight {
  view: (round: number) => View
  far: number
  drift: number
  /** Which of the angles it is, or null for the whole town. */
  angle: number | null
}

/** From where to look at a block: the next angle that shows it without being raised much, and never the one before. */
export function sightOf(island: Island, block: Block | null, last: number | null, room: Room, over?: Over): Sight {
  if (!block) return { view: (round) => viewOfTown(island, FROM_THE_WATER, round), far: FROM_THE_WATER.far, drift: FROM_THE_WATER.drift, angle: null }
  const front = block.at.clone().setY(block.at.y + (block.high - block.at.y) * 0.25)
  const from = (angle: number, raised: number): Sight => {
    const { far, drift, ...chosen } = ANGLES[angle]
    return { view: (round) => viewOfBlock(block, { ...chosen, far, drift, up: chosen.up + raised }, round), far, drift, angle }
  }
  let best = { sight: from(((last ?? -1) + 1) % ANGLES.length, 0), raised: Infinity }
  for (let i = 1; i < ANGLES.length && best.raised > RAISED_ENOUGH; i++) {
    const angle = ((last ?? -1) + i) % ANGLES.length
    for (let raised = 0; raised < Math.min(RAISED_MOST, best.raised); raised += RAISE) {
      const sight = from(angle, raised)
      const { position, target } = poseOf(sight, room)
      if (over && [target, front].some((point) => isBlocked(position, point, over))) continue
      best = { sight, raised }
      break
    }
  }
  return best.sight
}

/** `round` and `closer` are what a hand has done to it since, and `above` too. */
export function poseOf({ view, far }: Sight, { width, height, insets }: Room, { round = 0, above = 0, closer = 1 } = {}): Pose {
  const { azimuth, elevation, centre: [x, y, z], points, ...rest } = view(round)
  // what is looked at is the middle of it, and not its feet
  const lift = Math.max(...points.map(([, high]) => high)) * 0.4
  const seen: View = { ...rest, azimuth, elevation: MathUtils.clamp(elevation + above, 0.1, 1.4), centre: [x, y + lift, z], points: points.map(([px, py, pz]) => [px, py - lift, pz]) }
  const { distance, shiftX, shiftY } = frame(seen, width, height, insets)
  const target = new Vector3(...seen.centre)
  return { position: viewDirection(seen).multiplyScalar(distance * far * closer).add(target), target, shiftX, shiftY }
}

/** Towards somebody else's town: part of the way round the board, until it and their town are in one picture. A narrow window needs them in line. */
export function leanTowards(home: Pose, { at }: Island, { width, height }: Room): Pose {
  const away = new Spherical().setFromVector3(home.position.clone().sub(home.target))
  const inLine = Math.atan2(home.target.x - at.x, home.target.z - at.z)
  const round = Math.atan2(Math.sin(inLine - away.theta), Math.cos(inLine - away.theta))
  away.theta += round * (width > height ? LEANS.round : 1)
  away.phi = Math.PI / 2 - LEANS.up
  away.radius *= LEANS.near
  return { position: new Vector3().setFromSpherical(away).add(home.target), target: new Vector3().lerpVectors(home.target, at, LEANS.to), shiftX: home.shiftX, shiftY: home.shiftY }
}

const eased = (share: number) => share * share * share * (share * (share * 6 - 15) + 10)

/** Somewhere on the way from one pose to another. It turns first and comes down last, and goes over whatever is in between. */
export function onTheWay(from: Pose, to: Pose, share: number): Pose {
  const t = eased(MathUtils.clamp(share, 0, 1))
  const ahead = eased(MathUtils.clamp(share * 1.25, 0, 1))
  const position = new Vector3().lerpVectors(from.position, to.position, t)
  position.y += Math.sin(Math.PI * t) * Math.min(3, from.position.distanceTo(to.position) * 0.09)
  return {
    position, target: new Vector3().lerpVectors(from.target, to.target, ahead),
    shiftX: MathUtils.lerp(from.shiftX, to.shiftX, t), shiftY: MathUtils.lerp(from.shiftY, to.shiftY, t),
  }
}

/** Seconds there, home, and home when something at the table calls. */
export const WAY = { there: 1.4, home: 1.3, called: 0.6 }
