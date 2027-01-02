import { CardTime, cardTime } from './CardTime'
import { keepMoving } from './leases'

/** A picture every 33 ms leaves the card this long, as the page and the browser want some of it too. */
const CARD_MS = 27
/** Where the browser does not say what the card took, by the time between pictures instead, which are 33 ms apart at the least while nothing moves. */
const [APART_MS, WINDOW_MS] = [37, 1500]
const STALL_MS = 1000
/** Milliseconds between two looks: often until it is known how things stand, and then only now and then, as a laptop grows warm. */
const [SOON_MS, LATER_MS, KNOWN_AFTER] = [700, 8000, 4]
/** A card that has not said how long it took after so many pictures never will. */
const GIVEN_UP_AFTER = 300

/**
 * Finds out again and again whether the graphics card keeps up with thirty pictures a second. One that has little to do takes its time, so what was slow
 * is looked at once more at full pace, and only that counts.
 */
export class Load {
  private mine: CardTime | null = null
  private nextAt = 0
  private well = 0
  private spent = 0
  private pictures = 0
  private asked = 0
  private atFullPace: (() => void) | null = null

  constructor(private readonly gl: WebGL2RenderingContext) {}

  /** Call it with every picture, and with the time since the last if that says anything. Returns whether they were too slow, once that is known, and otherwise null. */
  look(now: number, apartMs: number): boolean | null {
    if (now < this.nextAt) return null
    if (this.mine && (cardTime.now !== this.mine || ++this.asked > GIVEN_UP_AFTER)) this.stop() // whoever tries out a level goes first
    if (!this.mine) {
      if (cardTime.now) return null // somebody else is asking
      this.mine = cardTime.now = new CardTime(this.gl)
    }
    const took = this.mine.read()
    if (took !== null) return this.known(took > CARD_MS, now)
    return this.mine.over ? this.byThePage(now, apartMs) : null
  }

  private byThePage(now: number, apartMs: number): boolean | null {
    if (apartMs <= 0 || apartMs > STALL_MS) return null
    this.spent += apartMs
    this.pictures++
    return this.spent < WINDOW_MS ? null : this.known(this.spent / this.pictures > APART_MS, now)
  }

  private known(slow: boolean, now: number): boolean | null {
    const sure = !slow || this.atFullPace !== null
    this.well = slow ? 0 : this.well + 1
    this.stop()
    if (!sure) {
      this.atFullPace = keepMoving('a second look')
      return null
    }
    this.nextAt = now + (this.well < KNOWN_AFTER ? SOON_MS : LATER_MS)
    return slow
  }

  /** Knows nothing any more of how things stand, and looks again soon. */
  forget() {
    this.stop()
    this.nextAt = this.well = 0
  }

  /** Forgets what is half measured, as when something else is drawn. */
  stop() {
    this.spent = this.pictures = this.asked = 0
    this.atFullPace?.()
    this.atFullPace = null
    this.mine?.stop()
    if (cardTime.now === this.mine) cardTime.now = null
    this.mine = null
  }
}
