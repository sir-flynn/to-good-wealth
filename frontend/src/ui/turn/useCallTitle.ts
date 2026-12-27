import { useEffect } from 'react'
import type { Call } from '../logic/call'

/** Says so in the browser's tab when a player's move comes while they are looking at another one, until they are back. */
export function useCallTitle(call: Call | null) {
  const key = call?.key
  const title = call?.title
  useEffect(() => {
    if (!key || !document.hidden) return
    const usual = document.title
    const restore = () => { document.title = usual }
    document.title = `${title} | ${usual}`
    document.addEventListener('visibilitychange', restore, { once: true })
    return () => {
      document.removeEventListener('visibilitychange', restore)
      restore()
    }
  }, [key, title])
}
