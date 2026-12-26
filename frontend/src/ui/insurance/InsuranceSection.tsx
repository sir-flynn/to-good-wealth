import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { coverHindsight, coverOf, policyLine, toDate } from '../logic/insurance'
import { bankOpen } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import { CoverQuote } from './CoverQuote'
import styles from './Insurance.module.css'

interface Props extends ActionSender { state: GameState; me: Player }

/** Everything about a player's cover: a quote if there is one, what they pay for now, and how earlier decisions turned out. */
export function InsuranceSection({ state, me, act, busy }: Props) {
  const { quote, policies, past } = coverOf(me)
  if (me.ring === 'outer' && past.length === 0) return null
  const canPay = bankOpen(state, me)
  return (
    <Section title="Insurance">
      {me.ring === 'inner' && !quote && policies.length === 0 && (
        <p className={text.quiet}>You have no cover. An insurer brings you a quote about once a lap. Until then, your cash is your cover.</p>
      )}
      {quote && <CoverQuote quote={quote} me={me} open={state.phase === 'roll' && state.turnId === me.id} act={act} busy={busy} />}
      {policies.map((policy) => {
        const due = policy.premium * policy.left
        return (
          <div key={policy.id} className={styles.cover}>
            <p className={styles.name}><strong>{policy.name}</strong><span className={text.quiet}>{policyLine(policy)}</span></p>
            <p className={text.quiet}>{policy.print}</p>
            {policy.paid > 0 && <p>{toDate(policy)}</p>}
            {canPay && due > 0 && me.cash >= due && (
              <Button disabled={busy} onClick={() => act({ type: 'settle', policyId: policy.id })}>
                Pay the last {money(due)} now, save {money(policy.premium)} a month
              </Button>
            )}
          </div>
        )
      })}
      {past.length > 0 && (
        <div className={styles.cover}>
          <p className={text.quiet}>How it turned out</p>
          {[...past].reverse().map((cover) => <p key={cover.id}>{coverHindsight(cover)}</p>)}
        </div>
      )}
    </Section>
  )
}
