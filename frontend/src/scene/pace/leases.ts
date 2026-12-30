/** So that a lease somebody forgot to end cannot heat a laptop all evening. */
const LONGEST_MS = 10_000
/** What is still moving after this long takes a new one. */
const RENEW_MS = LONGEST_MS / 2
/** Full speed goes on a little longer, so that the pace does not change in the last of a movement. */
const LINGER_MS = 500

const leases = new Set<{ what: string; until: number }>()
let movedAt = -Infinity

/** Asks for the picture to be drawn at full speed until the returned function is called, or for ten seconds at most. */
export function keepMoving(what: string): () => void {
  const lease = { what, until: performance.now() + LONGEST_MS }
  leases.add(lease)
  return () => { if (leases.delete(lease)) movedAt = Math.max(movedAt, performance.now()) }
}

/** For something that knows, each time it is drawn, whether it is moving. It may go on for longer than one lease lasts. */
export function whileMoving(what: string): (moving: boolean) => void {
  let end: (() => void) | null = null
  let renewAt = 0
  return moving => {
    if (!moving) {
      end?.()
      end = null
    } else if (!end || performance.now() >= renewAt) {
      const last = end
      end = keepMoving(what)
      last?.()
      renewAt = performance.now() + RENEW_MS
    }
  }
}

/** Whether anything is moving, or was a moment ago. */
export function isMoving(): boolean {
  const now = performance.now()
  for (const lease of leases) if (lease.until <= now) leases.delete(lease)
  if (leases.size) movedAt = now
  return now - movedAt < LINGER_MS
}
