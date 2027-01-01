import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { Approach, Card, GameState, Player } from '../../net/protocol'
import { Alike } from '../affairs/Choice'
import { BuyButton } from '../afford/BuyButton'
import { Offer } from '../card/Offer'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { card: Card; approach: Approach; state: GameState; me: Player; children: ReactNode }

/** Pays a little to find out more, before yes or no. */
export function CheckFirst({ approach: { fee, check, reveal }, survey, me, act, busy }: ActionSender & { approach: Approach; me: Player; /** Of something for sale, not of a stranger. */ survey?: boolean }) {
  if (check || reveal) return null
  return <BuyButton lacking={fee > me.cash ? `${money(fee - me.cash)} short` : null} disabled={busy} onClick={() => act({ type: 'check' })}>{survey ? 'Have it surveyed' : 'Check first'}, {fee > 0 ? money(fee) : 'free'}</BuyButton>
}

/** Say yes or no to a stranger, or have somebody look first. All of them look alike. */
export const ApproachChoice = ({ approach, children, ...offer }: Props) => (
  <Alike>
    <Offer {...offer} even>
      <CheckFirst approach={approach} me={offer.me} act={offer.act} busy={offer.busy} />
      {children}
    </Offer>
  </Alike>
)
