import type { Player } from '../../net/protocol'
import type { Shortfall } from '../logic/borrowing'
import { Ceiling } from './Ceiling'
import { LoanTerms } from './LoanTerms'

interface Props { gap: Shortfall; me: Player; price: number; monthly?: number; stay?: boolean; /** A deal, whose sum is left to the player. */ deal?: boolean }

/** What to know about borrowing the rest of a price: the terms of the loan or, where nobody lends that much, why not. */
export const GapNote = ({ gap, me, price, monthly = 0, stay = false, deal }: Props) => (
  gap.inReach ? <LoanTerms me={me} amount={gap.borrow} price={price} monthly={monthly} stay={stay} deal={deal} /> : <Ceiling me={me} short={gap.short} />
)
