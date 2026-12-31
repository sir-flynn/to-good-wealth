import { Vector3 } from 'three'
import type { About } from '../about'
import { groundOf } from '../kit/land/survey'
import type { View } from '../kit/view'
import { AFLOAT } from './ours'
import { FAR, NEAR } from './paint'
import { TOLD, toldOf } from './told'
import { skylineOf, type Stood } from './view'

/** What a player is told of it before going there. */
export function introduce(id: string): Pick<About, 'name' | 'where' | 'told'> | undefined {
  const told = Object.hasOwn(TOLD, id) ? TOLD[id] : undefined
  return told && { name: told.name, where: told.where, told: toldOf(told) }
}

const RAD = Math.PI / 180

/** What the page needs of a place that has nothing but its pack, from what its worker found out. */
export function aboutOf(id: string, { eye, at, fov, way, turn, front, tall, width, survey, roofs }: Stood): About {
  const words = introduce(id)!
  const told = TOLD[id]
  const door: View = { eye: new Vector3(...eye), at: new Vector3(...at), fov }
  const skyline = skylineOf(groundOf(survey), roofs)
  const round = Math.atan2(way[0], way[1]) / RAD
  const away = door.eye.distanceTo(door.at)
  const from = (turned: number, up: number, far: number): View => {
    const a = (round + turned) * RAD
    return { eye: new Vector3(Math.sin(a) * Math.cos(up * RAD), Math.sin(up * RAD), Math.cos(a) * Math.cos(up * RAD)).multiplyScalar(far).add(door.at), at: door.at.clone(), fov: door.fov }
  }
  const reach = Math.max(110, width)
  const afloat = told.ours !== undefined && AFLOAT.includes(told.ours)
  const lit = (out: number, aside: number, power: number) => ({
    at: [way[0] * out + way[1] * aside, door.at.y - tall * 0.42 + Math.min(9, 3 + tall * 0.18), way[1] * out - way[0] * aside] as const, power, reach: 24 + Math.min(60, width * 0.4),
  })
  return {
    ...words, front: [width / 2, 0, 0, turn], door, turn, near: NEAR, far: FAR, paintingMiddle: [0, 0],
    views: { door, side: from(62, 24, away * 1.15), other: from(-58, 20, away * 1.15), above: from(20, 48, away * 3.2), hills: from(8, 17, away * 5) },
    hand: { round: [round - 165, round + 165], up: [afloat ? 3 : 4, 72], away: [Math.max(12, away * 0.45), 900], within: [[-reach, door.at.y - 8, -reach], [reach, door.at.y + 25, reach]], above: 2.2 },
    middle: [0, 0], shadowReach: 185,
    pools: [lit(front + 6, -width * 0.12, 24 + width * 0.3), lit(front + 6, width * 0.14, 20 + width * 0.25)],
    groundOf: () => skyline,
  }
}
