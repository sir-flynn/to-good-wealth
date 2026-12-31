import { lazy, Suspense, useEffect, useState } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { boardTowns } from './handle'

const TownLife = lazy(() => import('./TownLife').then((module) => ({ default: module.TownLife })))

/** What happens in the towns and the way there, fetched once the first of them stands. Without it they are simply there. */
export function LifeInTowns() {
  const [stands, setStands] = useState(false)
  useEffect(() => boardTowns.watch(() => setStands(true)), [])
  return stands && <PartBoundary><Suspense fallback={null}><TownLife /></Suspense></PartBoundary>
}
