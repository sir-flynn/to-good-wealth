const DELAYS_MS = [1_000, 3_000, 9_000]
const THEN_EVERY_MS = 30_000
/** After so many failures it is worth asking whether the files have been replaced by a new release. */
export const SUSPICIOUS = 3

/** Makes an attempt until one succeeds, waiting longer after each failure, or until the line comes back. Returns a way to stop. */
export function persist(attempt: () => Promise<unknown>, onFailure: (failures: number) => void): () => void {
  let failures = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let trying = false
  let over = false

  async function go() {
    if (trying || over) return
    clearTimeout(timer)
    trying = true
    try {
      await attempt()
      stop()
    } catch {
      if (over) return
      trying = false
      timer = setTimeout(go, DELAYS_MS[failures] ?? THEN_EVERY_MS)
      onFailure(++failures)
    }
  }

  function stop() {
    over = true
    clearTimeout(timer)
    window.removeEventListener('online', go)
  }

  window.addEventListener('online', go)
  void go()
  return stop
}
