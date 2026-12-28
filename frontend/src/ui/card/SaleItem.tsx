import type { ReactNode } from 'react'
import type { Holding, Player, Remortgage } from '../../net/protocol'
import { money } from '../../net/money'
import text from '../common/text.module.css'
import { shortReason } from '../logic/remortgage'
import { RemortgageOffer } from '../remortgage/RemortgageOffer'
import type { ActionSender } from '../turn/useAction'
import styles from './AssetSale.module.css'

interface Props extends ActionSender {
  holding: Holding
  me: Player
  /** What the bank says about it, when there is a bank to ask. */
  remortgage?: Remortgage
  /** Whether the bank's offer is showing. */
  open: boolean
  /** Takes the player to the offer as it opens. */
  goTo: (opened: HTMLElement | null) => void
  /** Labels the name, so that buttons can point to it. */
  nameId: string
  children: ReactNode
}

function consequence({ mortgage, cashflow }: Holding): string {
  const monthly = cashflow === 0 ? 'It pays you nothing each month.' : `You would ${cashflow < 0 ? 'save' : 'lose'} ${money(Math.abs(cashflow))} a month.`
  return `${mortgage > 0 ? `After clearing the ${money(mortgage)} mortgage. ` : ''}${monthly}`
}

/** One thing this buyer wants: what selling it does or, once asked for, what the bank would lend against it. */
export function SaleItem({ holding, me, remortgage, open, goTo, nameId, act, busy, children }: Props) {
  const offered = open ? remortgage : undefined
  const unfolded = offered && { ref: goTo, tabIndex: -1, role: 'group', 'aria-label': `Borrow against ${holding.name}` }
  return (
    <li>
      <div className={styles.about} {...unfolded}>
        <p><strong id={nameId}>{holding.name}</strong>{offered && <span className={text.quiet}> <span className={styles.owed}>Mortgage now {money(offered.owed)}.</span></span>}</p>
        {offered ? (
          <RemortgageOffer remortgage={offered} me={me} act={act} busy={busy}><p className={text.quiet}>{shortReason(offered)}</p></RemortgageOffer>
        ) : (
          <p className={text.quiet}>{consequence(holding)}</p>
        )}
      </div>
      {children}
      {!offered && remortgage?.quotes.length === 0 && <p className={text.quiet}>Borrow against it instead? {shortReason(remortgage)}</p>}
    </li>
  )
}
