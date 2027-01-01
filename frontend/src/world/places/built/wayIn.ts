import { PerspectiveCamera, Vector3 } from 'three'
import { Looker } from '../../journey/hand'
import { type Ball, plotPath, shown as turnedTo, sightOf } from '../../journey/path'
import type { Site } from '../../maps/site'
import type { Making } from '../about'
import type { PlaceDetail } from '../detail'
import { groundOf } from '../kit/land/survey'
import { aboutBuilt } from './about'
import type { Shown } from './kind'

/** A board to fly from. Only the last of the way is looked at, which is the same from every seat. */
export const SEAT = new PerspectiveCamera(35, 1.6)
SEAT.position.set(-8, 8, 20)
SEAT.lookAt(0, 0, -1.5)
const CENTRE = new Vector3(0, 0.8, 1.1)
export const BOARD: Ball = { centre: CENTRE, radius: 0.65, site: turnedTo(SEAT.position, CENTRE) }
/** A laptop, and a phone held upright, which may have a door of its own. */
const SCREENS = [1366 / 768, 390 / 844]
/** Of the way, in which what is left grows by e with each whole one: some fourteen kilometres. */
const STEPS = Array.from({ length: 120 }, (_, i) => i / 20)
/** Metres that it stays over the ground at the least. */
const OVER = 1

/** How many metres of the way in to a place, and to its own door, lead through a hill and through what is built there, and at how many degrees it comes down at the steepest, on whichever screen that is more. On the ground it really stands on. Without a level it has been built already. */
export function wayIn(id: string, shown: Shown, making: Making, site: Site, detail?: PlaceDetail): { hill: number; built: number; steep: number } {
  if (detail) making.build(site, detail) // which also says how high a camera is carried over it
  const about = aboutBuilt(id, shown, making.stood!)
  const [land, over] = [groundOf(making.stood!.survey), about.groundOf(site)]
  const ways = SCREENS.map((aspect) => {
    const looker = new Looker((aspect < 1 ? about.upright?.door : undefined) ?? about.door, about.hand, over)
    looker.aspect = aspect
    const path = plotPath(BOARD, sightOf(SEAT), looker.sight(), aspect, looker.clearAt)
    return { hill: path.through((x, z) => land(x, z) + OVER), built: path.through((x, z) => (over(x, z) > land(x, z) + OVER ? over(x, z) : -Infinity)), steep: Math.max(...STEPS.map((step) => path.at(Math.max(0, 1 - step / path.span)).elevation)) }
  })
  const most = (what: 'hill' | 'built' | 'steep') => Math.max(...ways.map((way) => way[what]))
  return { hill: most('hill'), built: most('built'), steep: most('steep') }
}
