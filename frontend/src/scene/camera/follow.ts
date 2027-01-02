import { useCeremony } from '../honours/room'
import { live } from '../pieces/live'
import { useBoard } from '../store'
import { director, type Visit } from './director'
import type { View } from './framing'

/** How much of the board stays in view to each side of a piece on its way, and how high up it is seen from. */
const REACH = 3.6
const UP = (27 * Math.PI) / 180
/** Radians that the camera goes round towards the side the piece is on, and how far off that side is. */
const ROUND = 0.3
const SIDE = 5.4
/** Seconds that it stays with a piece that has arrived. */
const STAYS = 0.6
/** Seconds to come closer, and to ease back. */
export const [CLOSER, BACK] = [1.4, 1.5]

/** A piece on its way, seen from nearer than the board is. `whole` is the usual view. */
export const pieceView = (whole: View): View => ({
  ...whole, elevation: UP, nearest: 6, sink: 0, points: [[-REACH, 0, REACH], [REACH, 0, REACH], [-REACH, 0, -REACH], [REACH, 0, -REACH]],
})

/** Goes round the board with the piece. */
export function turnWithPiece(view: View, whole: View) {
  view.azimuth = whole.azimuth + Math.min(1, Math.max(-1, live.position.x / SIDE)) * ROUND
}

/** Goes along with whichever piece is on its way and then back, by leave of the director. It says when, and the rig moves the camera. */
export class Follower {
  private visit: Visit | null = null
  /** Seconds since the piece arrived. */
  private stood = 0
  private returning = 0
  /** A hand has sent it away, so this piece finishes its way alone. */
  private dismissed = false

  /** Before every picture. `may`: nothing about the view stands in the way. */
  step(may: boolean, delta: number): 'along' | 'back' | null {
    if (!live.travelling) this.dismissed = false
    if (!may || director.visit !== this.visit) this.leave()
    if (!may) return null
    if (live.travelling) {
      if (!this.visit && (this.dismissed || director.visit || useCeremony.getState().playerId)) return null // a ceremony is seen to its end from the usual place
      this.visit ??= director.ask({ kind: 'piece' }, 'theirs') // the lowest rank, so whatever else wants the camera has it
      this.stood = this.returning = 0
      return 'along'
    }
    if (!this.visit) return null
    this.stood += delta
    // dice that have been thrown meanwhile are seen from the usual place
    if (!this.returning && this.stood <= STAYS && !useBoard.getState().moving.length) return 'along'
    this.returning += delta
    if (this.returning < BACK) return 'back'
    this.leave()
    return null
  }

  /** A hand has taken hold of the picture. Says whether it was with a piece. */
  dismiss() {
    const was = this.visit !== null
    this.dismissed = live.travelling
    this.leave()
    return was
  }

  leave() {
    this.visit?.end()
    this.visit = null
  }
}
