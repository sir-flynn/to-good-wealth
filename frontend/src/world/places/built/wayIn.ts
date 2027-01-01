import { PerspectiveCamera, Vector3 } from 'three'
import { Looker } from '../../journey/hand'
import { turnBack } from '../../journey/leaving'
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
/** Degrees between the ways somebody is turned who goes home again. */
const EVERY = 15

/** How many metres of the way in to a place, and to its own door, lead through a hill and through what is built there, and at how many degrees it comes down at the steepest, on whichever screen that is more; and how many `home` from there, however somebody has turned the view before they go. On the ground it really stands on. Without a level it has been built already. */
export function wayIn(id: string, shown: Shown, making: Making, site: Site, detail?: PlaceDetail): { hill: number; built: number; steep: number; home: number } {
  if (detail) making.build(site, detail) // which also says how high a camera is carried over it
  const about = aboutBuilt(id, shown, making.stood!)
  const [land, over] = [groundOf(making.stood!.survey), about.groundOf(site)]
  const ways = SCREENS.map((aspect) => {
    const view = (aspect < 1 ? about.upright?.door : undefined) ?? about.door
    const looker = new Looker(view, about.hand, over)
    looker.aspect = aspect
    const wayFrom = (sight: ReturnType<Looker['sight']>) => plotPath(BOARD, sightOf(SEAT), sight, aspect, looker.clearAt)
    const path = wayFrom(looker.sight())
    const [hill, built] = [path.through((x, z) => land(x, z) + OVER), path.through((x, z) => (over(x, z) > land(x, z) + OVER ? over(x, z) : -Infinity))]
    let home = 0
    for (let turned = -180; turned < 180; turned += EVERY) {
      const turner = new Looker(view, about.hand, over)
      turner.aspect = aspect
      turner.turn(turned, 0)
      turner.step(1e9)
      home = Math.max(home, wayFrom(turner.sight(turnBack(turner, wayFrom))).through((x, z) => Math.max(land(x, z) + OVER, over(x, z))) - hill - built)
    }
    return { hill, built, home, steep: Math.max(...STEPS.map((step) => path.at(Math.max(0, path.before(step))).elevation)) }
  })
  const most = (what: 'hill' | 'built' | 'steep' | 'home') => Math.max(...ways.map((way) => way[what]))
  return { hill: most('hill'), built: most('built'), steep: most('steep'), home: most('home') }
}
