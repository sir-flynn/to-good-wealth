/** Lets the messages that have come in meanwhile be read. */
const readPost = () => new Promise((resolve) => setTimeout(resolve))

/**
 * One piece of work at a time, in the order in which its materials arrive. Between two of them it looks whether anybody has changed their
 * mind, and leaves out what is no longer wanted.
 */
export function createBench() {
  const dropped = new Set<number>()
  const inHand = new Set<number>()
  let last: Promise<unknown> = Promise.resolve()

  return {
    drop(id: number) { if (inHand.has(id)) dropped.add(id) },
    /** Resolves to false if it was dropped before it was begun. */
    async take(id: number, materials: Promise<() => void>): Promise<boolean> {
      inHand.add(id)
      try {
        const work = await materials
        const turn = last.then(readPost).then(() => {
          if (dropped.has(id)) return false
          work()
          return true
        })
        last = turn.catch(() => {})
        return await turn
      } finally {
        inHand.delete(id)
        dropped.delete(id)
      }
    },
  }
}
