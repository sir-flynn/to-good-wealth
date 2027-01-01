/** Work that is done a piece at a time, so that pictures can be drawn in between. */
export type Pieces<T> = Generator<void, T, void>

/** All of it, for whoever can wait. */
export function atOnce<T>(work: Pieces<T>): T {
  for (;;) {
    const { done, value } = work.next()
    if (done) return value
  }
}

/** As much of it as can be begun within so many milliseconds. Returns what comes of it once it is done, and until then nothing. */
export function within<T extends object>(work: Pieces<T>, ms: number): T | null {
  const until = performance.now() + ms
  do {
    const { done, value } = work.next()
    if (done) return value
  } while (performance.now() < until)
  return null
}
