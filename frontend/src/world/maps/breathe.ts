const HIDDEN_MS = 250

/** Waits until the page is about to draw again, or a moment longer in a tab that is not drawing at all. */
export const breathe = () => new Promise<void>((resolve) => {
  const go = () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    resolve()
  }
  const frame = requestAnimationFrame(go)
  const timer = setTimeout(go, HIDDEN_MS)
})
