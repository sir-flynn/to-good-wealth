import type { Taxes } from '../../net/protocol'
import { Column } from '../common/Column'
import { Lines } from '../money/Lines'
import { GAINS_EXPLAINED } from '../logic/gains'
import text from '../common/text.module.css'

/** What there is to know about tax before selling anything in The Good Life. */
export function GainsFacts({ taxes: { free, losses, rate, lower, lowerRate } }: { taxes: Taxes }) {
  return (
    <Column title="Tax when you sell" explain={GAINS_EXPLAINED}>
      <Lines
        lines={[
          { id: 'free', label: 'Free this year', value: free },
          ...(losses ? [{ id: 'losses', label: 'Losses to set against gains', value: losses }] : []),
          ...(lower ? [{ id: 'lower', label: `At ${lowerRate}%, on a business you have had for two years`, value: lower }] : []),
        ]}
      />
      <p className={text.quiet}>The rest of what you gain is taxed at {rate}%. Until you sell, nothing is due.{!lower && ` Somebody who knows how to claim it pays ${lowerRate}% on a business.`}</p>
    </Column>
  )
}
