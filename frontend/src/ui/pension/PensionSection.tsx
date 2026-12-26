import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { FactList } from '../common/FactList'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { canAfford, forecast, isFull, PENSION_RATES, PENSION_SCALE, rateLabel } from '../logic/pension'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { me: Player; open: boolean }

/** The pot so far, what it may come to, and how much of each payday goes into it. */
export function PensionSection({ me, open, act, busy }: Props) {
  const { pension } = me
  if (!pension) return null
  const { rate, pot, own, employer, growth, news } = pension
  const guess = forecast(pension, me.salary)
  const waiting = rate > 0 && !me.finances.pension && !isFull(pension)
  return (
    <Section title="Your pension">
      <p className={text.body}>
        Money for later. Choose once, and a share of your salary goes in every payday. It is locked away until you leave The Grind,
        so it cannot buy the things that get you out.
      </p>
      {pot > 0 && (
        <>
          <FactList
            facts={[
              { label: 'You have put in', value: money(own) },
              { label: 'Your employer has added', value: money(employer), explain: 'They add £3 for every £1 of yours, up to 2% of your salary. Above that, you are on your own.' },
              { label: 'Growth', value: money(pot - own - employer), explain: 'Every payday counts as a year for the pot. Growth earns growth of its own, which is called compound growth, so the early years matter most. About one year in four goes the wrong way.' },
              { label: 'In the pot', value: money(pot), strong: true, explain: `When you leave The Grind, each pound here pays you ${PENSION_SCALE}, because money comes in bigger sizes out there. If you need a fresh start before then, the pot is safe but you stop paying in.` },
            ]}
          />
          <p className={text.quiet}>Latest year: {growth < 0 ? 'down' : 'up'} {Math.abs(growth)}%. {news}</p>
        </>
      )}
      {guess && <p className={text.quiet}>{guess}</p>}
      {waiting && <p className={text.note}>There is not enough left over each month, so nothing is going in for now.</p>}
      {open ? (
        PENSION_RATES.map((option) => (
          <Button
            key={option}
            primary={option === rate}
            aria-pressed={option === rate}
            disabled={busy || (option !== rate && !canAfford(me, option))}
            onClick={() => { if (option !== rate) act({ type: 'pension', amount: option }) }}
          >
            {rateLabel(me.salary, option)}
          </Button>
        ))
      ) : (
        <p className={text.quiet}>
          {rate > 0 ? `You are putting in ${rate}% of your salary.` : 'You are not paying in.'} You can change this on your own turn.
        </p>
      )}
    </Section>
  )
}
