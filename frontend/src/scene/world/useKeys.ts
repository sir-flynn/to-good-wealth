import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect } from 'react'
import { director } from '../camera/director'
import type { Trip } from './World'

/** Letters, figures and the like. Volume, F5 and other keys that are meant for something else leave a flight alone. */
const PLAIN = /^(.|Enter|Backspace|Arrow\w+|Page\w+|Home|End)$/
/** What these do to a button or a link is what was meant by them. */
const PRESSES = ['Enter', ' ']

/** Escape goes home, from a place or on the way there. A press on the picture or any plain key skips the rest of a flight, and so does Escape on the way home. */
export function useKeys(trip: RefObject<Trip | null>) {
  const canvas = useThree(s => s.gl.domElement)
  useEffect(() => {
    const flight = () => {
      const journey = trip.current?.journey
      return journey?.stage === 'out' || journey?.stage === 'home' ? journey : null
    }
    const key = (event: KeyboardEvent) => {
      if (event.repeat || !trip.current) return
      const flying = flight()
      if (event.key === 'Escape') {
        event.preventDefault()
        return flying?.stage === 'home' ? flying.arrive() : director.leave('place')
      }
      if (!PLAIN.test(event.key) || event.ctrlKey || event.metaKey || event.altKey) return
      if (PRESSES.includes(event.key) && (event.target as Element | null)?.closest?.('button, a, summary')) return
      flying?.arrive()
    }
    const press = () => flight()?.arrive()
    addEventListener('keydown', key)
    canvas.addEventListener('pointerdown', press)
    return () => {
      removeEventListener('keydown', key)
      canvas.removeEventListener('pointerdown', press)
    }
  }, [trip, canvas])
}
