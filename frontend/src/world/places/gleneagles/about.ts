import type { About } from '../about'
import { readSurvey } from '../kit/land/survey'
import { toMap, TURN } from './axes'
import { hotelGround, letDown } from './ground'
import { GARDENS, GOLF } from './grounds'
import { DOOR, HAND, VIEWS } from './views'

const on = (u: number, v: number, y: number): [number, number, number] => {
  const [x, z] = toMap(u, v)
  return [x, y, z]
}

export const about: About = {
  name: 'Gleneagles', where: 'Perthshire, Scotland',
  told: 'Modelled from photographs, maps and surveys. Not connected with or approved by the hotel.',
  front: [62, 16, 6],
  door: DOOR, views: VIEWS, hand: HAND, turn: TURN, near: GARDENS, far: GOLF, paintingMiddle: [40, 90],
  middle: toMap(30, 70), shadowReach: 185,
  // under the canopy, and before the round room
  pools: [{ at: on(-1, 68, 4), power: 52, reach: 34 }, { at: on(41.85, 108, 3), power: 11, reach: 30 }],
  groundOf: (site) => hotelGround(letDown(readSurvey(site))),
}
