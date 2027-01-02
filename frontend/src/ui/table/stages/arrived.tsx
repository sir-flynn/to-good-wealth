import { Suspense } from 'react'
import { PartBoundary } from '../../../PartBoundary'
import { Welcome } from '../../turn/First'
import { WELCOME } from '../../turn/Read'
import { PaperCard } from '../PaperCard'
import type { StageProps } from './props'

/** The welcome to The Good Life on a phone, where it has the place of the dice. On a laptop it lies beside them: see `First`. */
export const ArrivedMoment = ({ me, onCarryOn }: StageProps) => (
  <PartBoundary problem="This card did not load. Reload to see it. Your place is safe.">
    <Suspense fallback={<PaperCard form="report" title={WELCOME} />}><Welcome as={PaperCard} me={me} onRead={onCarryOn} onClose={onCarryOn} only /></Suspense>
  </PartBoundary>
)
