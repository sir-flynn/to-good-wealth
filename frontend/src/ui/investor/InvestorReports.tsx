import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { endingHeadline, hindsight, marketOpen } from '../logic/investing'
import { useAction } from '../turn/useAction'
import { CompanyReport } from './CompanyReport'
import styles from './InvestorReports.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

/** The companies anyone may back, what they last said, and how earlier ones turned out. */
export function InvestorReports({ state, me, onClose }: Props) {
  const { act, busy } = useAction()
  const open = marketOpen(state, me)
  const { companies = [], endings = [] } = state
  return (
    <Dialog title="Investor reports" onClose={onClose}>
      <p className={text.body}>
        A headline moves the price. The figures below it hint at how the company is really doing. Sooner or later each one is bought or
        goes bust, and nobody can be sure which.
      </p>
      {!open && (
        <p className={`${text.quiet} ${styles.closed}`}>
          {me.ring === 'outer' ? 'You left the stock market behind in The Grind.' : 'You can buy and sell on your own turn, before you roll.'}
        </p>
      )}
      {companies.map((company) => <CompanyReport key={company.id} company={company} state={state} me={me} open={open} act={act} busy={busy} />)}
      {endings.length > 0 && (
        <Section title="How others turned out">
          <ul className={styles.endings}>
            {[...endings].reverse().map((ending) => (
              <li key={ending.id}>
                <strong>{endingHeadline(ending)}</strong>
                <span className={text.quiet}>{ending.title}. {ending.body}</span>
                {hindsight(ending, me.id).map((line) => <span key={line}>{line}</span>)}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Dialog>
  )
}
