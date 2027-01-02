import type { DreamId } from '../../net/protocol'

/** What there is to look at. A town, a place and a dinner in the sky are away from the board; a dream and the house stand beside it, and a piece is on it. */
export type Subject =
  | { kind: 'board'; view: 'near' | 'wide' }
  | { kind: 'piece' }
  | { kind: 'house' }
  | { kind: 'dream'; dreamId: DreamId; plot: number }
  | { kind: 'town'; playerId: string; plot?: number }
  | { kind: 'place'; placeId: string }
  | { kind: 'dinner' }

/**
 * Why the camera should go there, in the order of command: the reel; a hand on the picture; a question the table waits on; what this
 * player asked for; what has just happened to them; and what has happened to somebody else.
 */
const ORDER = ['reel', 'hand', 'needed', 'asked', 'mine', 'theirs'] as const
export type Why = (typeof ORDER)[number]

/** `finished`: it was ended, or its time was up. `overruled`: something else took the camera, or its turn never came. */
export type Ending = 'finished' | 'overruled'

export interface Visit {
  readonly subject: Subject
  readonly why: Why
  /** Gives the camera back. Harmless when it has already gone, and a visit still waiting then never begins. */
  end(): void
  readonly ended: Promise<Ending>
}

interface Booking extends Visit {
  seconds?: number
  timer?: ReturnType<typeof setTimeout>
  finish(how: Ending): void
}

const rank = (why: Why) => ORDER.indexOf(why)
const isAway = ({ kind }: Subject) => kind === 'town' || kind === 'place' || kind === 'dinner'

/**
 * Decides who has the camera. A visit takes it from one that ranks no higher, and otherwise waits; only one can wait. The reel, a
 * hand and being needed keep the camera at the board, so they hold back visits away from it. They never hold back a dream: it is
 * beside the board, and often on the very card that has to be answered.
 */
export class Director {
  private current: Booking | null = null
  private waiting: Booking | null = null
  private readonly holds = new Set<Why>()
  private readonly watchers = new Set<(visit: Visit | null) => void>()

  /** What the camera is looking at. Null is the board, as it is played. */
  get visit(): Visit | null { return this.current }
  /** The table waits on this player just now. */
  get needed() { return this.holds.has('needed') }
  /** Whoever asks to be taken away from the board would be off at once: nothing keeps the camera there, and it is not away already. */
  get free() { return !(this.current && isAway(this.current.subject)) && this.holds.size === 0 }

  /** Something has the camera, waits for it or holds it back, so nothing that begins by itself should ask for it now. */
  get busy() { return this.current !== null || this.waiting !== null || this.holds.size > 0 }

  /** Called whenever the visit changes, with the new one. Returns how to stop. */
  watch(watcher: (visit: Visit | null) => void): () => void {
    this.watchers.add(watcher)
    return () => { this.watchers.delete(watcher) }
  }

  /** `seconds` is how long to stay, counted from when the visit begins. Without it the visit stays until it is ended. */
  ask(subject: Subject, why: Why, seconds?: number): Visit {
    const visit = this.book(subject, why, seconds)
    if (this.mayBegin(visit)) this.begin(visit)
    else if (this.waiting && rank(this.waiting.why) < rank(why)) visit.finish('overruled')
    else {
      this.waiting?.finish('overruled')
      this.waiting = visit
    }
    return visit
  }

  /** The table waits on this player. Told yes or no, never why. */
  setNeeded(needed: boolean) { this.hold('needed', needed) }
  /** The introductory reel has the camera. */
  setReel(on: boolean) { this.hold('reel', on) }
  /** A hand is turning the picture. Nothing new begins under it, but what is already in view stays. */
  setHand(on: boolean) { this.hold('hand', on, false) }

  /** Ends visits of these kinds, and any that wait. */
  leave(...kinds: Subject['kind'][]) {
    for (const visit of [this.waiting, this.current]) if (visit && kinds.includes(visit.subject.kind)) visit.end()
  }

  private hold(why: Why, on: boolean, interrupts = true) {
    if (!on) {
      if (this.holds.delete(why)) this.next()
      return
    }
    this.holds.add(why)
    if (interrupts && this.current && this.heldBack(this.current)) this.close(this.current, 'overruled')
  }

  private heldBack({ subject, why }: Visit) {
    return isAway(subject) && [...this.holds].some(hold => rank(hold) < rank(why))
  }

  private mayBegin(visit: Visit) {
    return !this.heldBack(visit) && (!this.current || rank(visit.why) <= rank(this.current.why))
  }

  private book(subject: Subject, why: Why, seconds?: number): Booking {
    let finish!: (how: Ending) => void
    const ended = new Promise<Ending>(resolve => { finish = resolve })
    const visit: Booking = { subject, why, seconds, ended, finish, end: () => this.close(visit, 'finished') }
    return visit
  }

  private begin(visit: Booking) {
    const before = this.current
    this.current = visit
    if (visit.seconds !== undefined) visit.timer = setTimeout(visit.end, visit.seconds * 1000)
    if (before) this.release(before, 'overruled')
    this.tell()
  }

  private close(visit: Booking, how: Ending) {
    if (visit === this.waiting) {
      this.waiting = null
      visit.finish(how)
    } else if (visit === this.current) {
      this.current = null
      this.release(visit, how)
      if (!this.next()) this.tell()
    }
  }

  private release(visit: Booking, how: Ending) {
    clearTimeout(visit.timer)
    visit.finish(how)
  }

  /** Whoever waits goes, if nothing is in the way. */
  private next(): boolean {
    const visit = this.waiting
    if (!visit || !this.mayBegin(visit)) return false
    this.waiting = null
    this.begin(visit)
    return true
  }

  private tell() {
    for (const watcher of this.watchers) watcher(this.current)
  }
}

export const director = new Director()
