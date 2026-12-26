/** Calls back when the page returns to view or the network comes back, with how long the page was hidden. */
export function onForeground(callback: (hiddenMs: number) => void) {
  let hiddenAt = 0

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now()
    else callback(hiddenAt ? Date.now() - hiddenAt : 0)
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) callback(Infinity)
  })
  window.addEventListener('online', () => callback(Infinity))
}
