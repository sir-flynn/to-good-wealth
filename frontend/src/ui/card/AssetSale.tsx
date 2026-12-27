import type { ReactNode } from 'react'
import type { Card, GameState, Holding, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { useUnfold } from '../common/useUnfold'
import { bankOpen } from '../logic/loans'
import { offerValue } from '../logic/offers'
import { RemortgageOffer } from '../remortgage/RemortgageOffer'
import type { ActionSender } from '../turn/useAction'
import styles from './AssetSale.module.css'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; holdings: Holding[]; children: ReactNode }

function consequence({ mortgage, cashflow }: Holding): string {
  const monthly = cashflow < 0 ? `save ${money(-cashflow)}` : `lose ${money(cashflow)}`
  return `${mortgage > 0 ? `After clearing the ${money(mortgage)} mortgage. ` : ''}You would ${monthly} a month.`
}

/** What this buyer would take, or what the bank would lend instead. With one thing to sell, the choices sit side by side. */
export function AssetSale({ card, state, me, holdings, act, busy, children }: Props) {
  const { open, toggle, whenSettled, goTo } = useUnfold<string>()
  const only = holdings.length === 1
  const remortgages = bankOpen(state, me) ? me.remortgages ?? [] : []
  const choices = (holding: Holding) => (
    <>
      <Button primary={only} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'sell', holdingId: holding.id })}>
        Sell for {money(offerValue(card, holding))}
      </Button>
      {remortgages.some(({ id, quotes }) => id === holding.id && quotes.length > 0) && (
        <Button aria-expanded={open === holding.id} disabled={busy} onClick={() => toggle(holding.id)}>
          {open === holding.id ? 'Do not borrow' : 'Keep it and borrow'}
        </Button>
      )}
    </>
  )
  return (
    <>
      <ul className={styles.list} aria-label="What you could sell">
        {holdings.map((holding) => {
          const remortgage = remortgages.find(({ id }) => id === holding.id)
          return (
            <li key={holding.id}>
              <strong>{holding.name}</strong>
              <p className={text.quiet}>{consequence(holding)}</p>
              {!only && <div className={styles.choices}>{choices(holding)}</div>}
              {remortgage && (open === holding.id || remortgage.quotes.length === 0) && (
                <div ref={open === holding.id ? goTo : undefined} tabIndex={-1} className={styles.borrowing} role="group" aria-label={`Borrow against ${holding.name}`}>
                  <RemortgageOffer remortgage={remortgage} me={me} act={(action) => whenSettled(() => act(action))} busy={busy}>
                    <p className={text.quiet}>{remortgage.why}</p>
                  </RemortgageOffer>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <ButtonRow>
        {only && choices(holdings[0])}
        {children}
      </ButtonRow>
    </>
  )
}
