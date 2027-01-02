import { Suspense } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { spare } from '../../spare'
import { useEvening } from './evening'

const Dinner = spare('dinner', () => import('./Dinner'), 'Dinner')

/** The table in the sky. Most games never have one, so it is fetched only for somebody who is invited. */
export function SkyDinner() {
  const wanted = useEvening((s) => s.wanted)
  return wanted && <PartBoundary><Suspense fallback={null}><Dinner /></Suspense></PartBoundary>
}
