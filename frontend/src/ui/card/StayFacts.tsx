import type { ReactNode } from 'react'
import type { Residency } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { residencyFacts } from '../logic/residency'

/** What a stay costs, with how that compares with the player's cash straight after it, and what it might bring. */
export function StayFacts({ residency, children }: { residency: Residency; children: ReactNode }) {
  const [cost, ...brings] = residencyFacts(residency)
  return (
    <div>
      <FactList facts={[cost]} />
      {children}
      <FactList facts={brings} />
    </div>
  )
}
