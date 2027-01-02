import { money } from '../../net/money'
import type { Pension, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { canAfford, contribution, forecast, isFull, PENSION_RATES, PENSION_SCALE } from '../logic/pension'
import type { ActionSender } from '../turn/useAction'
import styles from './PensionPlan.module.css'

interface Props extends ActionSender { me: Player; pension: Pension; /** Why it cannot be changed now. */ shut: string | null }

/** The pot so far, what it may come to, and how much of each payday goes into it. */
export function PensionPlan({ me, pension, shut, act, busy }: Props) {
  const { rate, pot, own, employer, growth, news } = pension
  const guess = forecast(pension, me.salary)
  const waiting = rate > 0 && !me.finances.pension && !isFull(pension)
  return (
    <>
      <p className={text.quiet}>Locked until you leave The Grind. Your employer adds to it.</p>
      {pot > 0 && (
        <FactList
          facts={[
            { label: 'You put in', value: money(own) },
            { label: 'Employer', value: money(employer), explain: 'They add £3 for every £1 of yours, up to 2% of your salary. Above that, you are on your own.' },
            { label: 'Growth', value: money(pot - own - employer), explain: 'Every payday counts as a year for the pot. Growth earns growth of its own, which is called compound growth, so the early years matter most. About one year in four goes the wrong way.' },
            { label: 'Latest year', value: `${growth < 0 ? 'Down' : 'Up'} ${Math.abs(growth)}%`, explain: news },
            { label: 'In the pot', value: money(pot), strong: true, explain: `Once you leave The Grind, each pound here pays you ${money(PENSION_SCALE)} on every payday, for the rest of the game. If you need a fresh start before then, the pot is safe but you stop paying in.` },
          ]}
        />
      )}
      {guess && <p className={text.quiet}>{guess}</p>}
      {waiting && <p className={text.note}>There is not enough left over each month, so nothing is going in for now.</p>}
      {!shut ? (
        <div className={styles.rates} role="group" aria-label="How much to pay in each month">
          {PENSION_RATES.map((option) => {
            const share = contribution(me.salary, option)
            return (
              <Button
                key={option}
                className={option === rate ? styles.chosen : undefined}
                aria-pressed={option === rate}
                disabled={busy || (option !== rate && !canAfford(me, option))}
                onClick={() => { if (option !== rate) act({ type: 'pension', amount: option }) }}
              >
                {option === 0 ? 'Pay in nothing' : <span>{option}%, {money(share.own)} <span className={styles.added}>Employer adds {money(share.employer)}</span></span>}
              </Button>
            )
          })}
        </div>
      ) : (
        <p className={text.quiet}>
          {rate > 0 ? `You are putting in ${rate}% of your salary.` : 'You are not paying in.'} {shut}
        </p>
      )}
    </>
  )
}
