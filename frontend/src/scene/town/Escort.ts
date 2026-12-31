import type { CameraCoach } from './Coach'
import { type Booked, type Circumstances, isCalled, termsOf, type Visits } from './visits'

type Flight = Pick<CameraCoach, 'stage' | 'isOut' | 'go' | 'goHome'>

/**
 * Sends the camera off, and home, as the visits come and go. A visit that had all its time comes home at leisure. Whatever cuts one short, or
 * comes up while the camera is still on its way, brings the board back at once.
 */
export class Escort {
  /** What the camera was last sent to. */
  private trip: Booked | null = null
  /** The turn on which it set off home. That turn does not call them, but the next of their own does. */
  private left: number | null = null

  constructor(private readonly visits: Visits, private readonly flight: Flight) {}

  /** Before every picture. `jump` is for somebody who has asked for less motion. */
  follow(circumstances: Circumstances, jump: boolean) {
    const { visits, flight } = this
    visits.look(circumstances)
    const [last, now] = [this.trip, visits.trip]
    this.trip = now
    if (now) {
      if (now !== last && !flight.go(now, jump)) visits.end()
    } else if (last) {
      this.left = circumstances.state?.turnNo ?? null
      flight.goHome({ hurry: !visits.hadItsTime || isCalled(circumstances, termsOf(last)), jump, pauses: last.why === 'mine' })
    } else if (flight.isOut && isCalled(circumstances, { asked: false, since: this.left })) this.hurry(jump)
  }

  /** A hand on the picture, or a key. Somebody who asked to be there is only looking round. */
  touched(jump: boolean) {
    this.visits.touched()
    if (!this.visits.trip) this.hurry(jump)
  }

  /** Home, now, from anywhere. */
  end(jump: boolean) {
    this.visits.end()
    this.hurry(jump)
  }

  private hurry(jump: boolean) { this.flight.goHome({ hurry: true, jump, pauses: false }) }
}
