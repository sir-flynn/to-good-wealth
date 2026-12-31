import { useId, type ReactNode } from 'react'
import type { Card, GameAction, GameState, Holding, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { useUnfold } from '../common/useUnfold'
import { lendersOpen } from '../logic/loans'
import { offerValue } from '../logic/offers'
import type { ActionSender } from '../turn/useAction'
import { SaleNote } from '../tax/SaleNote'
import styles from './AssetSale.module.css'
import { SaleItem } from './SaleItem'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; holdings: Holding[]; children: ReactNode }

/** What this buyer would take, or what the bank would lend instead. With one thing to sell, the choices sit side by side. */
export function AssetSale({ card, state, me, holdings, act, busy, children }: Props) {
  const { open, toggle, whenSettled, goTo } = useUnfold<string>()
  const ids = useId()
  const only = holdings.length === 1
  const remortgages = lendersOpen(state, me) ? me.remortgages ?? [] : []
  const nameId = ({ id }: Holding) => `${ids}-${id}`
  const settledAct = (action: GameAction) => whenSettled(() => act(action))
  const choices = (holding: Holding) => (
    <>
      <Button primary={only} cue="ui-confirm" aria-describedby={nameId(holding)} disabled={busy} onClick={() => settledAct({ type: 'sell', holdingId: holding.id })}>
        Sell for {money(offerValue(card, holding))}
      </Button>
      {remortgages.some(({ id, quotes }) => id === holding.id && quotes.length > 0) && (
        <Button aria-expanded={open === holding.id} aria-describedby={nameId(holding)} disabled={busy} onClick={() => toggle(holding.id)}>
          {open === holding.id ? 'Close offer' : only ? 'Keep it and borrow' : 'Borrow'}
        </Button>
      )}
    </>
  )
  return (
    <>
      {card.sale && <SaleNote sale={card.sale} abroad={me.taxes?.abroad} />}
      <ul className={`${styles.list} ${open === null ? '' : styles.opened}`} aria-label="What you could sell">
        {holdings.map((holding) => (
          <SaleItem
            key={holding.id}
            holding={holding}
            me={me}
            remortgage={remortgages.find(({ id }) => id === holding.id)}
            open={open === holding.id}
            goTo={goTo}
            nameId={nameId(holding)}
            act={settledAct}
            busy={busy}
          >
            {!only && <div className={styles.choices}>{choices(holding)}</div>}
          </SaleItem>
        ))}
      </ul>
      <ButtonRow>
        {only && choices(holdings[0])}
        {children}
      </ButtonRow>
    </>
  )
}
