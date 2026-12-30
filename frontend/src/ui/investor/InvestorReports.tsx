import { useEffect } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { endingHeadline, hindsight, marketShut, otherShares, reportsKey } from '../logic/investing'
import { useSettled } from '../turn/settled'
import { useAction } from '../turn/useAction'
import { CompanyReport } from './CompanyReport'
import styles from './InvestorReports.module.css'
import { OtherShares } from './OtherShares'

interface Props { state: GameState; me: Player; onClose: () => void }

/** The companies anyone may back, what they last said, and how earlier ones turned out. */
export function InvestorReports({ state, me, onClose }: Props) {
  const { act, busy } = useAction()
  const shut = marketShut(state, me)
  const others = otherShares(state, me)
  const { companies = [], endings = [] } = state
  const reports = reportsKey(state)
  useEffect(() => useSettled.setState({ market: reports }), [reports])
  return (
    <Dialog title="Stock market" onClose={onClose}>
      <p className={text.body}>
        Buy and sell shares in three companies on your turn, before you roll, and at any time while others play. The headline of a report moves the price.
        The figures below it hint at how the company is really doing. In the end each one is bought or goes bust.
      </p>
      <p className={text.body}>A lower price does not make a company safer. Its figures tell you that. At best, a share ends at two or three times its last price. At worst, it ends at nothing.</p>
      {shut && <p className={`${text.note} ${styles.closed}`}>{shut}</p>}
      {companies.map((company) => <CompanyReport key={company.id} company={company} state={state} me={me} open={!shut} act={act} busy={busy} />)}
      {others.length > 0 && <OtherShares state={state} holdings={others} ring={me.ring} />}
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
