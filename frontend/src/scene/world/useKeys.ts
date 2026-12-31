import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect } from 'react'
import { useAway } from './away'
import { goHome } from './setOff'
import type { Trip } from './World'

/** Letters, figures and the like. Volume, F5 and other keys that are meant for something else leave a flight alone. */
const PLAIN = /^(.|Enter|Backspace|Arrow\w+|Page\w+|Home|End)$/
/** What these do to a button or a link is what was meant by them. */
const PRESSES = ['Enter', ' ']

/**
 * Escape goes home at once from wherever they are, and once more skips the rest. A press on the picture or any plain key skips the rest of a
 * flight, except on the way to a place that nobody asked for, where it goes home.
 */
export function useKeys(trip: RefObject<Trip | null>) {
  const canvas = useThree(s => s.gl.domElement)
  useEffect(() => {
    const skip = () => {
      const journey = trip.current?.journey
      if (journey?.stage === 'out' && useAway.getState().itself) goHome(true)
      else if (journey?.stage === 'out' || journey?.stage === 'home') journey.arrive()
    }
    const key = (event: KeyboardEvent) => {
      if (event.repeat || !trip.current || document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') {
        event.preventDefault()
        const { journey } = trip.current
        return journey?.stage === 'home' ? journey.arrive() : goHome(true)
      }
      if (!PLAIN.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return
      const on = event.target as Element | null
      if (on?.closest?.('[role=region]') || (PRESSES.includes(event.key) && on?.closest?.('button, a, summary'))) return // the credits are read by the arrow keys
      skip()
    }
    addEventListener('keydown', key)
    canvas.addEventListener('pointerdown', skip)
    return () => {
      removeEventListener('keydown', key)
      canvas.removeEventListener('pointerdown', skip)
    }
  }, [trip, canvas])
}
