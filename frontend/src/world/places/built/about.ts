import { MathUtils, Vector3 } from 'three'
import type { About } from '../about'
import { groundOf } from '../kit/land/survey'
import type { View } from '../kit/view'
import { introduce } from '../plain/about'
import { FAR, NEAR, skylineOf, type Stood } from '../plain/skyline'
import { axesOf } from './ground'
import type { Eye, Shown, Three } from './kind'

const RAD = Math.PI / 180
/** Metres round the spot of a view in which no roof lifts the camera. */
const FREE = 6
/** Metres from what is looked at to where roofs begin to be in the way, how high one has to be for that, and how far over it a camera sees. */
const [OWN, LOW, ABOVE] = [58, 2.5, 5]

/** What the page needs of a place built by hand, from its own words and from what its worker found of the land. */
export function aboutBuilt(id: string, { views, upright = {}, hand = {}, turn = 0, pools = [], shadows = { middle: [0, 0], reach: 150 }, air, mirror }: Shown, { survey, roofs, width, near = NEAR }: Stood): About {
  const ground = groundOf(survey)
  const { toMap } = axesOf(turn)
  const stand = ([u, y, v]: Three): readonly [number, number, number] => {
    const [x, z] = toMap(u, v)
    return [x, ground(x, z) + y, z]
  }
  const seen = ({ from, to, lens }: Eye): View => ({ eye: new Vector3(...stand(from)), at: new Vector3(...stand(to)), fov: lens })
  const { door, ...others } = views
  const arrival = seen(door)
  const from = arrival.eye.clone().sub(arrival.at)
  const [away, bearing] = [from.length(), Math.atan2(from.x, from.z) / RAD]
  const { round = 150, up = [2, 70], away: range = [Math.max(12, away * 0.3), Math.max(700, away * 3)], above = 1.7, reach = Math.max(110, width) } = hand
  const { sides } = hand
  /** The nearest that any side asks for, let go little by little so that a turn never jumps. */
  const most = sides && ((at: number) => Math.min(...sides.map((side) => {
    const off = Math.abs(MathUtils.euclideanModulo(at - bearing - side.round + 180, 360) - 180)
    return side.away / Math.max(0.01, 1 - MathUtils.clamp((off / side.wide - 0.25) / 0.75, 0, 1))
  })))
  const { y } = arrival.at
  const words = introduce(id)!
  const [mx, mz] = toMap(...shadows.middle)
  const named = (eyes: Record<string, Eye>) => Object.fromEntries(Object.entries(eyes).map(([name, eye]) => [name, seen(eye)]))
  const [wide, tall] = [{ door: arrival, ...named(others) }, named(upright)]
  const over = skylineOf(ground, roofs)
  const stands = [...Object.values(wide), ...Object.values(tall)].map(({ eye }) => eye)
  /** Over whatever is built, but where a view was put under a roof or beside a wall it stays there. */
  const carried = (x: number, z: number) => {
    const near = Math.min(...stands.map((eye) => Math.hypot(eye.x - x, eye.z - z)))
    return near > FREE * 2 ? over(x, z) : MathUtils.lerp(ground(x, z), over(x, z), MathUtils.smoothstep(near, FREE, FREE * 2))
  }
  return {
    ...words, air, ...(mirror && { mirror: stand(mirror)[1] }), front: [width / 2, 0, 0, turn * RAD], door: arrival, turn: turn * RAD, near, far: FAR, paintingMiddle: [0, 0],
    views: wide, upright: tall,
    hand: { round: [bearing - round, bearing + round], up, away: range, within: [[-reach, y - 12, -reach], [reach, y + 30, reach]], above, ...(most && { most }), over: { beyond: OWN, roofAt: (x, z) => (over(x, z) > ground(x, z) + LOW ? over(x, z) + ABOVE : null) }, solid: (x, z) => Math.max(ground(x, z), carried(x, z)) },
    middle: [mx, mz], shadowReach: shadows.reach, pools: pools.map(({ at, power, reach: far }) => ({ at: stand(at), power, reach: far })),
    groundOf: () => carried,
  }
}
