import type { PaceName } from './Pacer'

const FULL_MS = 1000 / 60
const LATE_MS = 8
/** One late picture is a hiccup, and enough of those in an evening would look like a slow machine. That is late every time. */
const LATE_IN_A_ROW = 5

/** This picture's frame time, shared by whatever judges how well the machine keeps up. 0 when it says nothing about that. */
export const measured = { ms: 0 }

let holds = 0
const judges = new Set<() => void>()

/**
 * Stops the machine being judged until the returned function is called, for work that is heavy for a while and then over, such as a
 * journey or what is prepared for it. Whoever judges begins afresh once the last hold has gone.
 */
export function holdJudgement(): () => void {
  let held = true
  holds++
  measured.ms = 0
  return () => {
    if (!held) return
    held = false
    if (--holds === 0) for (const beginAfresh of judges) beginAfresh()
  }
}

/** Whether the machine may be judged just now. */
export const judging = () => holds === 0

/** Sets this picture's frame time, unless judgement is held. */
export const tellJudges = (ms: number) => { measured.ms = holds ? 0 : ms }

/** Has a judge forget what it had half measured whenever a hold ends. Returns how to stop. */
export function whenJudgedAgain(beginAfresh: () => void): () => void {
  judges.add(beginAfresh)
  return () => { judges.delete(beginAfresh) }
}

/** Tells a machine that is slow from one that was asked to go slowly. */
export class FrameTimes {
  private before: PaceName | null = null
  private late = 0

  /** Given milliseconds since the last picture and how many there should have been, returns what the machine is answerable for. */
  judge(pace: PaceName, ms: number, due: number): number {
    const steady = this.before === pace
    this.before = pace
    this.late = steady && pace === 'rest' && ms > due + LATE_MS ? this.late + 1 : 0
    // some screens, such as one of 90 Hz, have no refresh to draw on at sixty a second, and that wait is not the machine's doing
    if (steady && pace === 'full') return Math.max(0, ms - Math.max(0, due - FULL_MS))
    return this.late >= LATE_IN_A_ROW ? ms : 0
  }

  forget() {
    this.before = null
    this.late = 0
  }
}
