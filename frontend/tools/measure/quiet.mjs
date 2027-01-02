import { cpus, freemem } from 'node:os'
import { sleep } from '../serve.mjs'

const LOOK = 3000
const ROOM = 2 ** 30 // a browser with the board in it, and a little over
const PATIENCE = 180_000

const idle = (times) => times.idle
const all = (times) => Object.values(times).reduce((a, b) => a + b)

/** How busy the processor has been since the last call, from 0 to 1. */
export function busyness(read = cpus) {
  let before = read()
  return () => {
    const now = read()
    const spent = (which) => now.reduce((sum, { times }, i) => sum + which(times) - which(before[i].times), 0)
    const share = 1 - spent(idle) / Math.max(1, spent(all))
    before = now
    return share
  }
}

/** Waits until the processor is less busy than this and a browser has room, or until it has waited long enough. Kills nothing. */
export async function quieter(most) {
  const load = busyness()
  for (const end = Date.now() + PATIENCE; Date.now() < end;) {
    await sleep(LOOK)
    if (load() < most && freemem() > ROOM) return
  }
}
