import { useEffect, useRef } from 'react'

interface Actions { next: () => void; back: () => void; pause: () => void; close: () => void }

/** What a key asks of the reel, or null where it belongs to whatever has the focus. */
export function meaningOf(key: string, onControl: boolean): keyof Actions | null {
  switch (key) {
    case 'ArrowRight': return 'next'
    case 'ArrowLeft': return 'back'
    case 'Escape': return 'close'
    case ' ': return onControl ? null : 'pause'
    default: return null
  }
}

export function useKeys(actions: Actions) {
  const latest = useRef(actions)
  useEffect(() => { latest.current = actions })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
      const meaning = meaningOf(event.key, event.target instanceof Element && event.target.closest('button, a, summary') !== null)
      if (!meaning) return
      event.preventDefault()
      latest.current[meaning]()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
