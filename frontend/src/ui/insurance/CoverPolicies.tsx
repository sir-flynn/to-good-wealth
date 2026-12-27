import type { Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { coverOf, policyLine, toDate } from '../logic/insurance'
import type { ActionSender } from '../turn/useAction'
import styles from './Insurance.module.css'

/** The cover a player is paying for now. */
export function CoverPolicies({ me, canPay, act, busy }: ActionSender & { me: Player; canPay: boolean }) {
  const { quote, policies } = coverOf(me)
  if (policies.length === 0) {
    return <p className={text.quiet}>{quote ? 'You have no cover yet. For now, your cash is your cover.' : 'You have no cover. An insurer brings a quote about once a lap. Until then, your cash is your cover.'}</p>
  }
  return policies.map((policy) => {
    const due = policy.premium * policy.left
    return (
      <div key={policy.id} className={styles.cover}>
        <p><strong>{policy.name}</strong><Explain about={policy.name}>{policy.print}</Explain></p>
        <p className={text.quiet}>{policyLine(policy)}{policy.paid > 0 && ` ${toDate(policy)}`}</p>
        {canPay && due > 0 && me.cash >= due && (
          <Button disabled={busy} onClick={() => act({ type: 'settle', policyId: policy.id })}>
            Pay the last {money(due)} now, save {money(policy.premium)} a month
          </Button>
        )}
      </div>
    )
  })
}
