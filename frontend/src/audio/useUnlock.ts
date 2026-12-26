import { useEffect } from 'react'
import { audio } from '.'

const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'] as const

/** Turns sound on at the first tap or key press, and off again whenever the tab is out of sight. */
export function useUnlock() {
  useEffect(() => {
    const unlock = () => audio.unlock()
    const onVisibility = () => (document.hidden ? audio.sleep() : audio.wake())
    for (const gesture of GESTURES) window.addEventListener(gesture, unlock, { capture: true, passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      for (const gesture of GESTURES) window.removeEventListener(gesture, unlock, { capture: true })
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
}
