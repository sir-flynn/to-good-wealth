import { type RefObject, useEffect } from 'react'
import { director } from '../camera/director'
import type { Trip } from './World'

/** Escape goes home from a place, and one more press hurries whichever way it is going. */
export function useKeys(trip: RefObject<Trip | null>) {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || !trip.current) return
      event.preventDefault()
      const { journey } = trip.current
      if (journey?.stage === 'home') journey.arrive()
      else director.leave('place')
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [trip])
}
