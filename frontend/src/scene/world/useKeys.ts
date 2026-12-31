import { type RefObject, useEffect } from 'react'
import { goHome } from './setOff'
import type { Trip } from './World'

/** Escape goes home at once from wherever they are, and one more press hurries whichever way it is going. */
export function useKeys(trip: RefObject<Trip | null>) {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || !trip.current || document.querySelector('dialog[open]')) return
      event.preventDefault()
      const { journey } = trip.current
      if (journey?.stage === 'home') journey.arrive()
      else goHome(true)
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [trip])
}
