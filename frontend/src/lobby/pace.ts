/** The server takes a burst of six choices and then one a second. Staying one short leaves room for a late message. */
const BURST = 5
const QUICK_MS = 250
const STEADY_MS = 1_000

/** Says how long to wait after each choice sent: hardly at all for the first few, then as long as the server asks. */
export function createPace() {
  let spare = BURST
  let last = 0
  return (now: number): number => {
    spare = Math.min(BURST, spare + (now - last) / STEADY_MS) - 1
    last = now
    return spare >= 1 ? QUICK_MS : STEADY_MS
  }
}
