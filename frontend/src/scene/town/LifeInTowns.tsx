import { useEffect, useState } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { boardTowns } from './handle'
import { useFetched } from './useFetched'

const fetchLife = () => import('./TownLife').then(({ TownLife }) => TownLife)

/** What happens in the towns and the way there, fetched once the first of them stands. Without it they are simply there. */
export function LifeInTowns() {
  const [stands, setStands] = useState(false)
  useEffect(() => boardTowns.watch(() => setStands(true)), [])
  const TownLife = useFetched(fetchLife, stands)
  return stands && TownLife && <PartBoundary><TownLife /></PartBoundary>
}
