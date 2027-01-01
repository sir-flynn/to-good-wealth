import { useGame } from './net/store'

const DELAYS_MS = [1_000, 3_000, 9_000]
const THEN_EVERY_MS = 30_000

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

  function isBack() {
    failures = 0 // what could not be had without a line says nothing of what can be had with one
    void go()
  }

  function stop() {
    over = true
    clearTimeout(timer)
    window.removeEventListener('online', isBack)
    unhear()
  }

  window.addEventListener('online', isBack)
  const unhear = useGame.subscribe(({ status }, before) => { if (status === 'open' && before.status === 'reconnecting') isBack() })
  void go()
  return stop
}
