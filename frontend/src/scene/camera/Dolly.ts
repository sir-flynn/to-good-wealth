import { type PerspectiveCamera, Spherical, Vector3 } from 'three'
import type { Framing, Insets, View } from './framing'
import { at, spring } from './spring'
import { turnTowards } from '../pieces/travel'

/** Where the introductory reel stands the camera, in place of the usual framing. */
export interface Shot {
  view: View
  /** What is in front of the picture. */
  insets: Insets
  /** How long it takes to get there. */
  seconds: number
  /** Goes along with a piece on the move. */
  follow?: boolean
  /** The share of the distance to close each second, once there. */
  creep?: number
}

export interface Lens { x: number; y: number }

const KEEP_UP_SECONDS = 0.8
const MOST_CREEP = 0.16

const offset = new Vector3()
const spherical = new Spherical()

/** Carries the camera from one shot to the next in a single eased movement. */
export class Dolly {
  private readonly turn = at(0)
  private readonly tilt = at(0)
  private readonly reach = at(0)
  private readonly aim = [at(0), at(0), at(0)]
  private readonly lens = { x: at(0), y: at(0) }
  private readonly goal = new Vector3()
  private shot: Shot | null = null
  private crept = 0
  private chasing = false

  /** Takes over from wherever the camera is. */
  begin({ position }: PerspectiveCamera, target: Vector3, lens: Lens) {
    spherical.setFromVector3(offset.subVectors(position, target))
    Object.assign(this.turn, at(spherical.theta))
    Object.assign(this.tilt, at(spherical.phi))
    Object.assign(this.reach, at(Math.log(spherical.radius)))
    this.aim.forEach((axis, i) => Object.assign(axis, at(target.getComponent(i))))
    Object.assign(this.lens.x, at(lens.x))
    Object.assign(this.lens.y, at(lens.y))
    this.shot = null
  }

  private arriveAnew() {
    this.crept = 0
    this.chasing = false
  }

  /** `piece` is where the piece on the move is, or null; `waiting` is while it has yet to set off. */
  move(
    camera: PerspectiveCamera, target: Vector3, lens: Lens, shot: Shot, framing: Framing,
    { piece, waiting }: { piece: Vector3 | null; waiting: boolean }, delta: number,
  ) {
    if (shot !== this.shot) {
      if (shot.view.centre.join() !== this.shot?.view.centre.join()) this.arriveAnew()
      this.shot = shot
    }
    this.crept = Math.min(MOST_CREEP, this.crept + (shot.creep ?? 0) * delta)

    const { seconds, view } = shot
    if (!shot.follow || (!piece && !waiting)) this.goal.set(...view.centre)
    else if (piece) this.goal.copy(piece).setY(view.centre[1])
    this.chasing ||= Boolean(shot.follow && piece)
    const catchUp = this.chasing ? Math.min(seconds, KEEP_UP_SECONDS) : seconds
    this.aim.forEach((axis, i) => target.setComponent(i, spring(axis, this.goal.getComponent(i), catchUp, delta)))

    spherical.set(
      Math.exp(spring(this.reach, Math.log(framing.distance * (1 - this.crept)), seconds, delta)),
      spring(this.tilt, Math.PI / 2 - view.elevation, seconds, delta),
      spring(this.turn, turnTowards(this.turn.value, view.azimuth, 1), seconds, delta),
    )
    camera.position.copy(target).add(offset.setFromSpherical(spherical))
    lens.x = spring(this.lens.x, framing.shiftX, seconds, delta)
    lens.y = spring(this.lens.y, framing.shiftY, seconds, delta)
  }
}
