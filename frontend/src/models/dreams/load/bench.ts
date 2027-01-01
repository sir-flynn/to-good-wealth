/** Lets the messages that have come in meanwhile be read. */
const readPost = () => new Promise((resolve) => setTimeout(resolve))

/** How long to go on with something that comes in pieces before looking who else is waiting. To look takes a few milliseconds itself. */
const SLICE_MS = 50

/** Something to make: all at once, or in pieces, between which whatever else is wanted has its turn. */
export type Work = () => void | Iterator<unknown>

interface Job { id: number; work: Work; pieces?: Iterator<unknown>; settle: (made: boolean) => void; fail: (reason: unknown) => void }

/**
 * One piece of work at a time, in the order in which its materials arrive, but what comes in pieces waits for everything that does not. Between
 * two of them it looks whether anybody has changed their mind, and leaves out what is no longer wanted.
 */
export function createBench(slice = SLICE_MS) {
  const dropped = new Set<number>()
  const inHand = new Set<number>()
  const waiting: Job[] = []
  let busy = false

  /** Says whether it is finished. */
  const goOn = (pieces: Iterator<unknown>) => {
    const until = performance.now() + slice
    do if (pieces.next().done) return true
    while (performance.now() < until)
    return false
  }
  const leave = (job: Job) => { waiting.splice(waiting.indexOf(job), 1) }
  const workOn = async () => {
    if (busy) return
    busy = true
    while (waiting.length) {
      await readPost()
      const job = waiting.find(({ pieces }) => !pieces) ?? waiting[0]
      try {
        if (dropped.has(job.id)) {
          leave(job)
          job.settle(false)
          continue
        }
        if (job.pieces) {
          if (!goOn(job.pieces)) continue
        } else if ((job.pieces = job.work() ?? undefined)) continue // only now is it known to come in pieces
        leave(job)
        job.settle(true)
      } catch (error) {
        leave(job)
        job.fail(error)
      }
    }
    busy = false
  }

  return {
    drop(id: number) { if (inHand.has(id)) dropped.add(id) },
    /** Resolves to false if it was dropped before it was made. */
    async take(id: number, materials: Promise<Work>): Promise<boolean> {
      inHand.add(id)
      try {
        const work = await materials
        return await new Promise<boolean>((settle, fail) => {
          waiting.push({ id, work, settle, fail })
          void workOn()
        })
      } finally {
        inHand.delete(id)
        dropped.delete(id)
      }
    },
  }
}
