import type { PaceName } from './Pacer'

const FULL_MS = 1000 / 60
const LATE_MS = 8
/** One late picture is a hiccup, and enough of those in an evening would look like a slow machine. That is late every time. */
const LATE_IN_A_ROW = 5

/** This picture's frame time, shared by whatever judges how well the machine keeps up. 0 when it says nothing about that. */
export const measured = { ms: 0 }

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
