import type { ReactNode } from 'react'
import type { Card, Holding } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { offerValue } from '../logic/offers'
import type { ActionSender } from '../turn/useAction'
import styles from './AssetSale.module.css'

interface Props extends ActionSender { card: Card; holdings: Holding[]; children: ReactNode }

function consequence({ mortgage, cashflow }: Holding): string {
  const monthly = cashflow < 0 ? `save ${money(-cashflow)}` : `lose ${money(cashflow)}`
  return `${mortgage > 0 ? `After clearing the ${money(mortgage)} mortgage. ` : ''}You would ${monthly} a month.`
}

/** What this buyer would take. With one thing to sell, yes and no sit side by side. */
export function AssetSale({ card, holdings, act, busy, children }: Props) {
  const only = holdings.length === 1
  const sell = (holding: Holding) => (
    <Button primary={only} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'sell', holdingId: holding.id })}>
      Sell for {money(offerValue(card, holding))}
    </Button>
  )
  return (
    <>
      <ul className={styles.list} aria-label="What you could sell">
        {holdings.map((holding) => (
          <li key={holding.id}>
            <strong>{holding.name}</strong>
            <p className={text.quiet}>{consequence(holding)}</p>
            {!only && sell(holding)}
          </li>
        ))}
      </ul>
      <ButtonRow>
        {only && sell(holdings[0])}
        {children}
      </ButtonRow>
    </>
  )
}
