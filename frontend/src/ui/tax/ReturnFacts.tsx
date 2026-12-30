import { money } from '../../net/money'
import type { TaxReturn } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { TAX_EXPLAINED } from '../logic/tax'

/** How a tax return adds up. */
export function ReturnFacts({ figures: { untaxed, free, rate, tax, pot } }: { figures: TaxReturn }) {
  return (
    <FactList
      facts={[
        { label: 'Paid to you untaxed', value: money(untaxed), explain: TAX_EXPLAINED },
        { label: 'Free of tax', value: money(free) },
        { label: `Tax, ${rate}% of the rest`, value: money(tax), strong: true },
        ...(pot > 0 ? [{ label: 'Set aside', value: money(pot) }] : []),
      ]}
    />
  )
}
