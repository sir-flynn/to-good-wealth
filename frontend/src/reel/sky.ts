import { environmentAt, timeOfDay } from '../environment/clock'

const CLOSE = 0.01
const FINE_FOR_MS = [0, 12_000, 24_000, 36_000]
const MOST_TRIES = 5000

const fine = (now: number, code: string) =>
  FINE_FOR_MS.every((later) => ['clear', 'breeze'].includes(environmentAt(now + later, code).weather))

/** The sky follows the clock and the room code, so a code can be found for any time of day, with fair weather to come. */
export function codeFor(time: number, now: number): string {
  for (let i = 0; i < MOST_TRIES; i++) {
    const code = `reel-${i}`
    if (Math.abs(timeOfDay(now, code) - time) < CLOSE && fine(now, code)) return code
  }
  return 'reel'
}
